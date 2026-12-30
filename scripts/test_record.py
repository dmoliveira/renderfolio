"""Check how the recorder identifies rate-limit failures."""

import argparse
import hashlib
import io
import json
import os
import signal
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import matched
import progress
import record
import retry
from record import account_limit


class EarlierAttemptTests(unittest.TestCase):
    @staticmethod
    def row(attempt, status="held", **fields):
        return {
            "attempt": attempt,
            "status": status,
            "model": record.models["luna"],
            "prompt": "255",
            "reason": "browser errors",
            "seconds": 60.5,
            "input": 110,
            "output": 23,
            "cost": 0.001,
            "partialUsage": True,
            **fields,
        }

    def test_held_totals_keep_retry_costs_without_private_data(self):
        result = progress.held_breakdown([
            self.row(1, reason="interrupted: low disk space"),
            self.row(2, reason="interrupted: disk pressure", seconds=None, output=None, cost=None),
            self.row(3, "verified"),
            self.row(1, reason="private error", model=record.models["sol"], output=0, cost=0),
            self.row(1, "running"),
        ])
        self.assertEqual(set(result), {"Low disk space", "Validation failed"})
        self.assertEqual(result["Low disk space"], {"luna": {
            "count": 2, "timed": 1, "seconds": 60.5,
            "reported": 1, "input": 110, "output": 23, "partial": 1,
            "priced": 1, "partialPrices": 1, "cost": 0.001,
        }})
        sol = result["Validation failed"]["sol"]
        self.assertEqual((sol["reported"], sol["output"], sol["priced"], sol["cost"]), (1, 0, 1, 0))
        self.assertNotIn("private", json.dumps(result))
        self.assertNotIn("255", json.dumps(result))

    def test_publish_prior_usage_in_order_without_private_fields(self):
        rows = [
            self.row(2, reason="sensitive error", cost=None, private="hidden"),
            self.row(1, output=0),
            self.row(3, "verified"),
        ]
        history = progress.earlier_attempts(rows)
        self.assertEqual(list(history), ["255/luna/01"])
        prior = history["255/luna/01"]
        self.assertEqual(prior[0]["outcome"], "Browser error")
        self.assertEqual(prior[0]["output"], 0)
        self.assertTrue(prior[0]["partialUsage"])
        self.assertEqual(prior[1]["outcome"], "Validation failed")
        self.assertIsNone(prior[1]["cost"])
        self.assertNotIn("sensitive", json.dumps(history))
        self.assertNotIn("hidden", json.dumps(history))

    def test_unchanged_animation_needs_a_verified_retry_before_it_is_listed(self):
        held = self.row(1, reason="unchanged source throughout playback")
        self.assertEqual(progress.earlier_attempts([held]), {})
        history = progress.earlier_attempts([held, self.row(2, "verified")])
        self.assertEqual(
            history["255/luna/01"][0]["outcome"], "No change during playback"
        )

    def test_skip_unpublished_or_incomplete_history(self):
        for rows in (
            [self.row(1), self.row(2, "running")],
            [self.row(1), self.row(2, "saved")],
            [self.row(1), self.row(3, "verified")],
            [self.row(1), self.row(2, "verified", prompt="256")],
            [self.row(1), self.row(2, "verified", model=record.models["terra"])],
            [self.row(1, "verified")],
        ):
            with self.subTest(rows=rows):
                self.assertEqual(progress.earlier_attempts(rows), {})


class AccountLimitTests(unittest.TestCase):
    def test_limit_errors_stop_an_unfinished_stream(self):
        for event in (
            {"type": "error", "message": "HTTP status 429"},
            {"type": "error", "message": "Too Many Requests"},
            {"type": "turn.failed", "message": "Usage limit reached"},
        ):
            with self.subTest(event=event), tempfile.TemporaryDirectory() as folder:
                path = Path(folder)
                (path / "events").write_text(json.dumps(event) + "\n")
                self.assertTrue(account_limit(path))

    def test_token_counts_and_other_errors_are_not_rate_limits(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)
            events = [
                {"type": "turn.usage", "usage": {"total_tokens": 429}},
                {"type": "error", "message": "connection temporarily unavailable"},
            ]
            (path / "events").write_text("\n".join(map(json.dumps, events)))
            self.assertFalse(account_limit(path))

    def test_legacy_unstructured_limit_message(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)
            (path / "events").write_text("429 Too Many Requests\n")
            self.assertTrue(account_limit(path))


class HostLoadTests(unittest.TestCase):
    def test_threshold_scales_with_logical_cores(self):
        with patch.object(record.os, "cpu_count", return_value=4):
            with patch.object(record.os, "getloadavg", return_value=(12.0, 0, 0)):
                self.assertFalse(record.host_overloaded())
            with patch.object(record.os, "getloadavg", return_value=(12.1, 0, 0)):
                self.assertTrue(record.host_overloaded())

    def test_host_context_records_worker_limit_and_override(self):
        with (
            patch.object(record.os, "cpu_count", return_value=18),
            patch.object(record.os, "getloadavg", return_value=(123.456, 0, 0)),
        ):
            self.assertEqual(
                record.host_context(2, True),
                {
                    "workerLimit": 2,
                    "hostCores": 18,
                    "hostLoad1": 123.46,
                    "hostLoadOverride": True,
                },
            )

    def test_contention_during_a_run_survives_later_recovery(self):
        data = {"hostCores": 4, "hostLoad1": 5.1}
        samples = [(12, 0, 0), (16.257, 0, 0), OSError(), (3, 0, 0)]
        with patch.object(record.os, "getloadavg", side_effect=samples):
            record.sample_host_load(data)
            self.assertTrue(record.comparable_timing(data))
            for _ in range(3):
                record.sample_host_load(data)
        self.assertEqual(data["hostLoad1Max"], 16.26)
        self.assertIn("16.26", data["timingNote"])
        self.assertFalse(record.comparable_timing(data))
        self.assertEqual(data["hostLoad1"], 5.1)

    def test_unavailable_load_sample_does_not_crash(self):
        with patch.object(record.os, "getloadavg", side_effect=OSError):
            self.assertFalse(record.host_overloaded())


class ExtendedWindowTests(unittest.TestCase):
    def test_extended_prompt_changes_only_the_time_instruction(self):
        standard = record.instructions("181")
        extended = record.instructions("181", True)
        self.assertIn("ten minutes", extended)
        self.assertEqual(extended.replace("ten minutes", "five minutes"), standard)

    def test_extended_window_requires_a_repeat_iteration(self):
        with patch.object(record, "ITERATION", 1), self.assertRaises(ValueError):
            record.batch(["luna"], ["181"], 1, extended_window=True)

    def test_extended_window_is_shared_by_all_models(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            started = []

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                started.append((key, number, workers, allow_busy_host, extended_window))
                run = root / number / key
                (run / "work").mkdir(parents=True)
                (run / "work" / "index.html").write_text("<p>done</p>")
                (run / "record.json").write_text(json.dumps({"exit": 0}))

            keys = ["luna", "terra", "sol", "astra"]
            with (
                patch.object(record, "ITERATION", 2),
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "TASKS", {"181": {"rules": "benchmark"}}),
                patch.object(record, "models", {key: key for key in keys}),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
            ):
                record.batch(
                    keys, ["181"], 2, True, allow_busy_host=True, extended_window=True
                )
            self.assertEqual(
                set(started), {(key, "181", 2, True, True) for key in keys}
            )


class TimingTests(unittest.TestCase):
    def test_wall_elapsed_preserves_a_sleep_gap(self):
        start = datetime(2026, 12, 28, tzinfo=timezone.utc)
        result = record.timing_fields(start, start + timedelta(seconds=336.36), 300.01)
        self.assertEqual(result, {"seconds": 300.01, "wallSeconds": 336.36})
        self.assertFalse(record.comparable_timing(result))

    def test_backward_wall_clock_is_flagged(self):
        start = datetime(2026, 12, 28, tzinfo=timezone.utc)
        result = record.timing_fields(start, start - timedelta(seconds=1), 12.5)
        self.assertEqual(result, {"seconds": 12.5, "wallClockAdjusted": True})
        self.assertFalse(record.comparable_timing(result))

    def test_matched_group_excludes_observed_clock_gap(self):
        task = {"id": "999", "hash": "prompt"}
        runs = []
        for family in progress.FAMILIES:
            runs.append({
                "id": f"999/{family}/01", "prompt": "999", "model": record.models[family],
                "effort": "xhigh", "exit": 0, "test": {"errors": 0},
                "promptHash": "prompt", "input": 10, "output": 10, "cached": 0,
                "total": 20, "cost": 0.01, "capture": "Codex CLI stream",
                "limitSeconds": 300, "agent": "Codex", "usageReports": 1,
                "seconds": 300.0, "wallSeconds": 300.0,
            })
        archive = {"prompts": [task], "runs": runs}
        self.assertEqual(len(list(matched.matches(archive))), 1)
        runs[2]["wallSeconds"] = 336.0
        self.assertEqual(len(list(matched.matches(archive))), 0)
        del runs[2]["wallSeconds"]
        self.assertEqual(len(list(matched.matches(archive))), 1)
        runs[2]["timingComparable"] = False
        self.assertEqual(len(list(matched.matches(archive))), 0)
        runs[2]["timingComparable"] = True
        self.assertEqual(len(list(matched.matches(archive))), 1)

    def test_explicit_timing_exclusion_reaches_progress_summary(self):
        task = {"id": "999", "rules": "benchmark", "hash": "prompt"}
        rows = [
            {
                "prompt": "999", "model": record.models[family], "attempt": 1,
                "status": "verified", "limitSeconds": 300, "effort": "xhigh",
                "exit": 0, "reason": "", "promptHash": "prompt", "assetHash": None,
                "engineHash": progress.ENGINE_HASH, "capture": "Codex CLI stream",
                "agentVersion": "1.0", "seconds": 300.0, "wallSeconds": 300.0,
            }
            for family in progress.FAMILIES
        ]
        with patch.object(progress, "prompts", [task]):
            self.assertEqual(progress.first_delivery(rows)["prompts"], ["999"])
            for reason in ("interrupted: low disk space", "interrupted: disk pressure"):
                with self.subTest(reason=reason):
                    held = dict(rows[2], status="held", reason=reason, exit=-9)
                    self.assertFalse(record.comparable_timing(held))
                    self.assertEqual(progress.first_delivery([*rows[:2], held, rows[3]])["prompts"], [])
            rows[2]["timingComparable"] = False
            self.assertEqual(progress.first_delivery(rows)["prompts"], [])

    def test_progress_retains_timing_exclusion_and_reason(self):
        with tempfile.TemporaryDirectory() as folder:
            data = {"exit": 0, "timingComparable": False, "timingNote": "Host load"}
            row = progress.inspect("255", "luna", Path(folder), archived=data)
            self.assertIs(row["timingComparable"], False)
            self.assertEqual(row["timingNote"], "Host load")


class DiskLaunchReserveTests(unittest.TestCase):
    def test_launch_buffer_can_exceed_running_stop_reserve(self):
        usage = SimpleNamespace(free=10 * 1024**3)
        with (
            patch.object(record, "FREE_RESERVE", 8),
            patch.object(record.shutil, "disk_usage", return_value=usage),
        ):
            self.assertTrue(record.disk_reserve_available())
            self.assertFalse(record.disk_reserve_available(12))


class ActiveDiskGuardTests(unittest.TestCase):
    def start_sleeping_process(self):
        process = subprocess.Popen(
            [sys.executable, "-c", "import time; time.sleep(20)"],
            start_new_session=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        def cleanup():
            if process.poll() is None:
                try:
                    os.killpg(process.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                process.wait()

        self.addCleanup(cleanup)
        return process

    def test_low_disk_stops_the_running_process_group(self):
        process = self.start_sleeping_process()
        with patch.object(record, "disk_reserve_available", return_value=False):
            reason = record.wait_for_attempt(process, 300)
        self.assertEqual(reason, "Low disk space")
        self.assertIsNotNone(process.returncode)

    def test_completed_attempt_is_not_interrupted_when_space_is_available(self):
        process = subprocess.Popen(
            [sys.executable, "-c", "pass"],
            start_new_session=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        with patch.object(record, "disk_reserve_available", return_value=True):
            reason = record.wait_for_attempt(process, 5)
        self.assertIsNone(reason)
        self.assertEqual(process.returncode, 0)

    def test_time_limit_still_stops_a_running_attempt(self):
        process = self.start_sleeping_process()
        with patch.object(record, "disk_reserve_available", return_value=True):
            reason = record.wait_for_attempt(process, 0.05)
        self.assertEqual(reason, "Five-minute limit")
        self.assertIsNotNone(process.returncode)

    def test_running_attempt_is_saved_and_held_after_disk_drop(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            repo = root / "repo"
            (repo / "public").mkdir(parents=True)
            engine = b"pinned engine"
            (repo / "public/three.js").write_bytes(engine)
            bin_dir = root / "bin"
            bin_dir.mkdir()
            fake_cli = bin_dir / "codex"
            fake_cli.write_text(
                "#!/usr/bin/env python3\n"
                "import time\n"
                "from pathlib import Path\n"
                "Path('index.html').write_text('<html>partial</html>')\n"
                "print('event', flush=True)\n"
                "time.sleep(3)\n"
            )
            fake_cli.chmod(0o755)
            cache = root / "cache/v1"
            source = cache / "239/luna/work/index.html"
            task = {"239": {"rules": "benchmark"}}
            with (
                patch.object(record, "ROOT", repo),
                patch.object(record, "PRIVATE", cache),
                patch.object(record, "ENGINE_HASH", hashlib.sha256(engine).hexdigest()),
                patch.object(record, "TASKS", task),
                patch.object(record, "models", {"luna": "gpt-fake"}),
                patch.object(record, "instructions", return_value="brief"),
                patch.object(
                    record, "disk_reserve_available", side_effect=lambda: not source.exists()
                ),
                patch.dict(
                    os.environ, {"PATH": str(bin_dir) + os.pathsep + os.environ["PATH"]}
                ),
                redirect_stdout(io.StringIO()),
            ):
                record.run("luna", "239", False, 1, False, False)
            folder = cache / "239/luna"
            saved = json.loads((folder / "record.json").read_text())
            held = json.loads((folder / "held.json").read_text())
            self.assertEqual(saved["interruption"], "Low disk space")
            self.assertIs(saved["timingComparable"], False)
            self.assertFalse(record.comparable_timing({"interruption": "Low disk space"}))
            self.assertGreaterEqual(saved["wallSeconds"], 0)
            self.assertNotEqual(saved["exit"], 0)
            self.assertEqual(held["reason"], "interrupted: low disk space")
            self.assertEqual(source.read_text(), "<html>partial</html>")
            self.assertIn("event", (folder / "events").read_text())

    def test_disk_interruption_marks_source_for_retry(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder / "work").mkdir()
            source = folder / "work/index.html"
            content = b"<html>unfinished result</html>"
            source.write_bytes(content)
            record.mark_disk_interrupted(folder)
            held = json.loads((folder / "held.json").read_text())
            self.assertEqual(held["reason"], "interrupted: low disk space")
            self.assertEqual(held["sha256"], hashlib.sha256(content).hexdigest())
            self.assertEqual(source.read_bytes(), content)

    def test_retry_archives_low_disk_record_without_a_hold_marker(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / "cache/239/luna"
            (folder / "work").mkdir(parents=True)
            (folder / "work/index.html").write_text("<html>partial</html>")
            (folder / "record.json").write_text(
                json.dumps({"exit": -15, "interruption": "Low disk space"})
            )
            with (
                patch.object(retry, "ROOT", root),
                patch.object(retry, "PRIVATE", root / "cache"),
                redirect_stdout(io.StringIO()),
            ):
                self.assertEqual(list(retry.archive(["239"], ["luna"])), ["239"])
            archived = root / "cache/attempts/239/luna/01/work/index.html"
            self.assertEqual(archived.read_text(), "<html>partial</html>")
            self.assertFalse(folder.exists())

    def test_progress_holds_low_disk_record_without_a_marker(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder / "work").mkdir()
            (folder / "work/index.html").write_text("<html>partial</html>")
            (folder / "record.json").write_text(
                json.dumps({"exit": -15, "interruption": "Low disk space"})
            )
            row = progress.inspect("239", "luna", folder)
            self.assertEqual(row["status"], "held")
            self.assertEqual(row["reason"], "interrupted: low disk space")


class BatchStopTests(unittest.TestCase):
    def test_timeout_with_429_stops_before_next_prompt(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                run = root / number / key
                run.mkdir(parents=True)
                (run / "record.json").write_text(json.dumps({"exit": -9}))
                (run / "events").write_text(
                    json.dumps(
                        {"type": "error", "message": "HTTP 429 Too Many Requests"}
                    )
                )

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "host_overloaded", return_value=False),
                patch.object(record, "TASKS", {"001": {}, "002": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as stopped,
            ):
                record.batch(["luna"], ["001", "002"], 1, True)
            self.assertEqual(stopped.exception.code, 2)
            self.assertFalse((root / "002").exists())

    def test_high_host_load_stops_before_starting_a_run(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "TASKS", {"001": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "host_overloaded", return_value=True),
                patch.object(record, "run") as run,
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as stopped,
            ):
                record.batch(["luna"], ["001"], 1, True)
            self.assertEqual(stopped.exception.code, 2)
            run.assert_not_called()

    def test_explicit_override_starts_the_requested_attempt(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            started = []

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                started.append((key, number, workers, allow_busy_host))
                run = root / number / key
                (run / "work").mkdir(parents=True)
                (run / "work" / "index.html").write_text("<p>done</p>")
                (run / "record.json").write_text(json.dumps({"exit": 0}))

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "TASKS", {"001": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "host_overloaded", return_value=True),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
            ):
                record.batch(["luna"], ["001"], 2, True, allow_busy_host=True)
            self.assertEqual(started, [("luna", "001", 2, True)])

    def test_load_spike_drains_started_work_without_scheduling_more(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                run = root / number / key
                (run / "work").mkdir(parents=True)
                (run / "work" / "index.html").write_text("<p>done</p>")
                (run / "record.json").write_text(json.dumps({"exit": 0}))

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "TASKS", {"001": {}, "002": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "host_overloaded", side_effect=[False, True]),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as stopped,
            ):
                record.batch(["luna"], ["001", "002"], 1, True)
            self.assertEqual(stopped.exception.code, 2)
            self.assertTrue((root / "001" / "luna" / "record.json").exists())
            self.assertFalse((root / "002").exists())

    def test_low_disk_before_launch_stops_by_default(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "START_RESERVE", None),
                patch.object(record, "disk_reserve_available", return_value=False),
                patch.object(record, "TASKS", {"001": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "run") as run,
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as stopped,
            ):
                record.batch(["luna"], ["001"], 1)
            self.assertEqual(stopped.exception.code, 2)
            run.assert_not_called()

    def test_wait_for_disk_then_load_preserves_the_queued_attempt(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            started = []

            def simulate(key, number, live_usage, workers, allow_busy_host, extended_window):
                started.append((key, number))
                run = root / number / key
                (run / "work").mkdir(parents=True)
                (run / "work/index.html").write_text("<p>done</p>")
                (run / "record.json").write_text(json.dumps({"exit": 0}))

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "START_RESERVE", 12),
                patch.object(record, "disk_reserve_available", side_effect=[False, True, True]) as disk,
                patch.object(record, "host_overloaded", side_effect=[True, False]),
                patch.object(record, "TASKS", {"001": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record.time, "sleep") as sleep,
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
            ):
                record.batch(["luna"], ["001"], 1, True, wait_for_load=True, wait_for_disk=True)
            self.assertEqual(started, [("luna", "001")])
            self.assertEqual(sleep.call_count, 2)
            self.assertEqual([call.args for call in disk.call_args_list], [(12,), (12,), (12,)])

    def test_wait_for_load_keeps_the_same_queued_attempt(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            started = []

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                started.append((key, number))
                run = root / number / key
                (run / "work").mkdir(parents=True)
                (run / "work" / "index.html").write_text("<p>done</p>")
                (run / "record.json").write_text(json.dumps({"exit": 0}))

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "TASKS", {"001": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(
                    record, "host_overloaded", side_effect=[True, True, False]
                ),
                patch.object(record.time, "sleep") as sleep,
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
            ):
                record.batch(["luna"], ["001"], 1, True, wait_for_load=True)
            self.assertEqual(started, [("luna", "001")])
            self.assertEqual(sleep.call_count, 2)

    def test_wait_for_load_drains_started_work_and_keeps_next_pair(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            started = []

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                started.append(number)
                run = root / number / key
                (run / "work").mkdir(parents=True)
                (run / "work" / "index.html").write_text("<p>done</p>")
                (run / "record.json").write_text(json.dumps({"exit": 0}))

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "TASKS", {"001": {}, "002": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(
                    record, "host_overloaded", side_effect=[False, True, False]
                ),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
            ):
                record.batch(["luna"], ["001", "002"], 2, True, wait_for_load=True)
            self.assertEqual(started, ["001", "002"])

    def test_wait_for_load_still_stops_on_account_limit(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                run = root / number / key
                run.mkdir(parents=True)
                (run / "record.json").write_text(json.dumps({"exit": -9}))
                (run / "events").write_text("HTTP 429 Too Many Requests\n")

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "TASKS", {"001": {}, "002": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "host_overloaded", return_value=False),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as stopped,
            ):
                record.batch(["luna"], ["001", "002"], 1, True, wait_for_load=True)
            self.assertEqual(stopped.exception.code, 2)
            self.assertFalse((root / "002").exists())

    def test_low_disk_interruption_stops_before_next_prompt(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                run = root / number / key
                (run / "work").mkdir(parents=True)
                (run / "work/index.html").write_text("<html>partial</html>")
                (run / "record.json").write_text(
                    json.dumps({"exit": -15, "interruption": "Low disk space"})
                )

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "disk_reserve_available", return_value=True),
                patch.object(record, "host_overloaded", return_value=False),
                patch.object(record, "TASKS", {"001": {}, "002": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as stopped,
            ):
                record.batch(["luna"], ["001", "002"], 1, True, wait_for_disk=True)
            self.assertEqual(stopped.exception.code, 2)
            self.assertTrue((root / "001/luna/record.json").exists())
            self.assertFalse((root / "002").exists())

    def test_repeated_missing_files_stop_the_queue(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)

            def simulate(
                key, number, live_usage, workers, allow_busy_host, extended_window
            ):
                run = root / number / key
                run.mkdir(parents=True)
                (run / "record.json").write_text(json.dumps({"exit": 0}))
                (run / "events").write_text("")

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
                patch.object(record, "host_overloaded", return_value=False),
                patch.object(record, "TASKS", {"001": {}, "002": {}, "003": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as stopped,
            ):
                record.batch(["luna"], ["001", "002", "003"], 1, True)
            self.assertEqual(stopped.exception.code, 2)
            self.assertFalse((root / "003").exists())


class StartWindowTests(unittest.TestCase):
    def setUp(self):
        self.now = 0
        self.wall = 0
        self.dips = set()
        self.busy = set()
        self.clock = SimpleNamespace(
            monotonic=lambda: self.now, time=lambda: self.wall, sleep=self.advance
        )
        for name, value in (
            ("time", self.clock),
            ("disk_reserve_available", lambda *_: self.now not in self.dips),
            ("host_overloaded", lambda: self.now in self.busy),
        ):
            override = patch.object(record, name, value)
            override.start()
            self.addCleanup(override.stop)

    def advance(self, seconds):
        self.now += seconds
        self.wall += seconds

    def test_cli_takes_seconds_and_leaves_ordinary_runs_unchanged(self):
        parser = argparse.ArgumentParser(exit_on_error=False)
        record.add_start_window(parser)
        self.assertIsNone(parser.parse_args([]).start_window)
        args = parser.parse_args(["--stable-start-seconds", "90"])
        self.assertEqual(args.start_window.seconds, 90)
        for value in ("0", "-3", "0.5", "wait"):
            with self.assertRaises(argparse.ArgumentError):
                parser.parse_args(["--stable-start-seconds", value])

    def test_validate_window(self):
        for seconds in (0, -1, 0.5):
            with self.assertRaises(ValueError):
                record.StartWindow(seconds)
        with self.assertRaises(ValueError), redirect_stdout(io.StringIO()):
            record.batch(
                ["luna"],
                ["001"],
                1,
                allow_busy_host=True,
                start_window=record.StartWindow(30),
            )

    def test_disk_and_load_dips_restart_the_group_wait(self):
        self.dips = {15}
        self.busy = {45}
        starts = []
        with (
            tempfile.TemporaryDirectory() as temp,
            patch.object(record, "PRIVATE", Path(temp)),
            patch.object(record, "ROOT", Path(temp)),
            patch.object(record, "run", lambda *args: starts.append((args, self.now))),
            redirect_stdout(io.StringIO()),
        ):
            record.batch(
                ["luna", "terra"],
                ["001"],
                2,
                True,
                group_by_prompt=True,
                start_window=record.StartWindow(30),
            )
        # Healthy only from second 60. No preflight work enters run().
        self.assertCountEqual(
            starts, [((m, "001", True, 2, False, False), 90) for m in ("luna", "terra")]
        )

    def test_idle_gap_and_suspended_wall_clock_require_fresh_samples(self):
        window = record.StartWindow(30)
        for _ in range(2):
            self.assertEqual(window.check(), "stable")
            self.advance(15)
        self.assertIsNone(window.check())
        self.wall += 180
        self.assertEqual(window.check(), "stable")
        self.advance(60)
        self.assertEqual(window.check(), "stable")
        self.advance(15)
        self.assertEqual(window.check(), "stable")
        self.advance(15)
        self.assertIsNone(window.check())

    def test_retry_waits_and_preserves_a_changed_or_published_attempt(self):
        for action in ("archive", "publish", "replace", "recover"):
            with self.subTest(action=action):
                self.check_retry(action)

    def check_retry(self, action):
        with (
            tempfile.TemporaryDirectory() as temp,
            patch.object(retry, "PRIVATE", Path(temp) / "cache"),
            patch.object(retry, "ROOT", Path(temp)),
            patch.object(retry, "ITERATION", 1),
            redirect_stdout(io.StringIO()),
        ):
            current = retry.PRIVATE / "001/luna/record.json"
            current.parent.mkdir(parents=True)
            current.write_text('{"exit": -9}')
            archived = retry.PRIVATE / "attempts/001/luna/01/record.json"

            def wait(seconds):
                self.assertTrue(current.is_file())
                self.assertFalse(archived.exists())
                self.advance(seconds)
                if action == "publish":
                    (retry.ROOT / "public/runs/001/luna/01").mkdir(parents=True)
                elif action == "replace":
                    current.write_text('{"exit": -15}')
                elif action == "recover":
                    (current.parent / "work").mkdir()
                    (current.parent / "work/index.html").write_text("recovered")

            self.clock.sleep = wait
            ids = list(retry.archive(["001"], ["luna"], record.StartWindow(15)))
            self.assertEqual(ids, ["001"] if action == "archive" else [])
            self.assertEqual(current.exists(), action != "archive")
            self.assertEqual(archived.exists(), action == "archive")
            if archived.exists():
                self.assertEqual(archived.read_text(), '{"exit": -9}')


class PromptGroupTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.cache = self.root / "cache"
        self.cache.mkdir()
        self.roster = ["luna", "terra", "sol", "astra"]
        for name, value in (
            ("PRIVATE", self.cache),
            ("ROOT", self.root),
            ("ITERATION", 1),
            ("FREE_RESERVE", 0),
            ("START_RESERVE", None),
            ("TASKS", {"001": {}, "002": {}}),
        ):
            swap = patch.object(record, name, value)
            swap.start()
            self.addCleanup(swap.stop)

    def test_group_wait_retains_roster_and_excludes_saved_work(self):
        (self.cache / "001/luna").mkdir(parents=True)
        published = self.root / "public/runs/001/terra/01/metadata.json"
        published.parent.mkdir(parents=True)
        published.write_text("{}")
        with (
            patch.object(record, "host_overloaded", side_effect=[True, False]) as load,
            patch.object(
                record, "disk_reserve_available", side_effect=[False, True, True]
            ),
            patch.object(record.time, "sleep") as sleep,
            patch.object(record, "run") as run,
            redirect_stdout(io.StringIO()),
        ):
            record.batch(
                self.roster,
                ["001"],
                2,
                True,
                wait_for_disk=True,
                wait_for_load=True,
                group_by_prompt=True,
            )
        self.assertEqual(sleep.call_count, 2)
        self.assertEqual(load.call_count, 2)
        self.assertCountEqual(
            [call.args for call in run.call_args_list],
            [(m, "001", True, 2, False, False) for m in ("sol", "astra")],
        )

    def test_group_does_not_start_in_a_partial_set_of_slots(self):
        # With three workers, two pairs must be admitted as two groups. The
        # first wait observes only the first pair, independent of thread speed.
        waits = []
        real_wait = record.concurrent.futures.wait

        def observe(pending, **kwargs):
            waits.append(list(pending.values()))
            return real_wait(pending, **kwargs)

        with (
            patch.object(record, "host_overloaded", return_value=False) as load,
            patch.object(record.concurrent.futures, "wait", observe),
            patch.object(record, "run") as run,
        ):
            record.batch(self.roster[:2], ["001", "002"], 3, group_by_prompt=True)
        self.assertCountEqual(waits[0], [("luna", "001"), ("terra", "001")])
        self.assertEqual(load.call_count, 2)
        self.assertEqual(run.call_count, 4)

    def test_too_few_workers_do_not_launch_half_a_prompt(self):
        with (
            patch.object(record, "run") as run,
            self.assertRaisesRegex(ValueError, "needs 4"),
        ):
            record.batch(self.roster, ["001"], 3, group_by_prompt=True)
        run.assert_not_called()

    def test_new_files_are_skipped_after_wait(self):
        def completed_elsewhere(_):
            (self.cache / "001/luna").mkdir(parents=True)

        with (
            patch.object(record, "host_overloaded", side_effect=[True, False]),
            patch.object(record.time, "sleep", completed_elsewhere),
            patch.object(record, "run") as run,
            redirect_stdout(io.StringIO()),
        ):
            record.batch(
                self.roster[:2], ["001"], 2, wait_for_load=True, group_by_prompt=True
            )
        run.assert_called_once_with("terra", "001", False, 2, False, False)

    def test_group_does_not_advance_after_an_account_limit(self):
        def limited(key, num, *args):
            d = self.cache / num / key
            d.mkdir(parents=True)
            (d / "record.json").write_text('{"exit":1}')
            (d / "events").write_text('{"type":"error","message":"HTTP 429"}\n')

        with (
            patch.object(record, "host_overloaded", return_value=False),
            patch.object(record, "run", limited),
            redirect_stdout(io.StringIO()),
            self.assertRaises(SystemExit),
        ):
            record.batch(self.roster[:2], ["001", "002"], 2, group_by_prompt=True)
        self.assertFalse((self.cache / "002").exists())


if __name__ == "__main__":
    unittest.main()
