"""Check how the recorder identifies rate-limit failures."""

import json
import tempfile
import unittest
from pathlib import Path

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


if __name__ == "__main__":
    unittest.main()
