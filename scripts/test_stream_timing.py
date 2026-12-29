"""Observed time offsets must not imply a first-token latency."""

import contextlib
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import catalog
import codex_stream


class EventClock(unittest.TestCase):
    def test_old_and_unconfirmed_streams(self):
        self.assertEqual(catalog.stream_timing([{"type": "turn.started"}], 300), {})
        for t in (-1, True, float("nan"), 300.01, None):
            events = [{"type": "turn.started", "elapsedSeconds": t}]
            self.assertEqual(catalog.stream_timing(events, 300), {})

    def test_only_in_window_output_bearing_reports_count(self):
        def usage(t, n=1):
            return {
                "type": "turn.usage",
                "elapsedSeconds": t,
                "usage": {"output_tokens": n},
            }

        accepted = {"type": "turn.started", "elapsedSeconds": 0.12}
        self.assertEqual(
            catalog.stream_timing([accepted, usage(1, 0)], 5),
            {"turnAcceptedSeconds": 0.12},
        )
        self.assertEqual(
            catalog.stream_timing(
                [
                    usage(0),
                    accepted,
                    usage(0.1),
                    usage(1, 0),
                    usage(2.7),
                    usage(4.8),
                    usage(4.4),
                    usage(5.1),
                ],
                5,
            ),
            {
                "turnAcceptedSeconds": 0.12,
                "firstUsageSeconds": 2.7,
                "lastUsageSeconds": 4.8,
            },
        )

    def test_cli_emits_only_relative_times_and_partial_stream_round_trips(self):
        model = "example"
        total = {
            "inputTokens": 40,
            "cachedInputTokens": 5,
            "outputTokens": 7,
            "reasoningOutputTokens": 2,
            "totalTokens": 47,
        }
        stream = [
            {"id": 1, "result": {"userAgent": "mock/1.2.3"}},
            {
                "id": 2,
                "result": {
                    "thread": {"id": "test"},
                    "model": model,
                    "reasoningEffort": "xhigh",
                },
            },
            {"id": 3, "result": {}},
            {
                "method": "thread/tokenUsage/updated",
                "params": {"threadId": "test", "tokenUsage": {"total": total}},
            },
            {
                "method": "turn/completed",
                "params": {"threadId": "test", "turn": {"status": "completed"}},
            },
        ]
        output = io.StringIO()
        origin = "RENDERFOLIO_MONOTONIC_START"
        with (
            patch.dict(os.environ, {origin: "2345.1"}),
            patch.object(Path, "read_text", return_value="fixture"),
            patch.object(codex_stream.subprocess, "Popen") as popen,
            patch.object(
                codex_stream.time, "monotonic", side_effect=[2345.78, 2350.71]
            ),
            contextlib.redirect_stdout(output),
        ):
            popen.return_value.stdout = iter(json.dumps(x) for x in stream)
            self.assertEqual(codex_stream.main(model), 0)
            self.assertNotIn(origin, os.environ)
        self.assertNotIn("2345", output.getvalue())
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d)
            (folder / "record.json").write_text(
                json.dumps({"capture": "Codex CLI stream", "seconds": 10})
            )
            # Leave off the final completion event, as at the cutoff.
            (folder / "events").write_text(
                "\n".join(output.getvalue().splitlines()[:-1])
            )
            data = catalog.extract(folder, "luna")
        self.assertEqual(data["turnAcceptedSeconds"], 0.68)
        self.assertEqual(data["firstUsageSeconds"], 5.61)
        self.assertEqual(data["lastUsageSeconds"], 5.61)
        self.assertEqual((data["output"], data["input"]), (7, 40))
        self.assertTrue(data["partialUsage"])
