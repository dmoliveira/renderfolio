"""Check how the recorder identifies rate-limit failures."""

import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

import record
from record import account_limit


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


if __name__ == "__main__":
    unittest.main()
