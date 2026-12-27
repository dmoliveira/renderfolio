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


class BatchStopTests(unittest.TestCase):
    def test_timeout_with_429_stops_before_next_prompt(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)

            def simulate(key, number, live_usage):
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
                patch.object(record, "TASKS", {"001": {}, "002": {}}),
                patch.object(record, "models", {"luna": "model"}),
                patch.object(record, "run", simulate),
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as stopped,
            ):
                record.batch(["luna"], ["001", "002"], 1, True)
            self.assertEqual(stopped.exception.code, 2)
            self.assertFalse((root / "002").exists())

    def test_repeated_missing_files_stop_the_queue(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)

            def simulate(key, number, live_usage):
                run = root / number / key
                run.mkdir(parents=True)
                (run / "record.json").write_text(json.dumps({"exit": 0}))
                (run / "events").write_text("")

            with (
                patch.object(record, "PRIVATE", root),
                patch.object(record, "FREE_RESERVE", 0),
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
