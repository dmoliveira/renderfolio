"""Experiment notes should follow the prompt and the exact run number."""

import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

import catalog


class FileTimes(unittest.TestCase):
    def setUp(self):
        start = datetime(2026, 12, 29, tzinfo=timezone.utc)
        self.start = start.timestamp()
        self.run_data = {
            "started": start.isoformat(),
            "seconds": 600.06,
            "wallSeconds": 600.06,
            "interruption": "Ten-minute limit",
        }

    def test_timestamp_within_run_is_saved_once(self):
        catalog.record_file_time(self.run_data, self.start + 530.127)
        catalog.record_file_time(self.run_data, self.start + 600.57)
        self.assertEqual(self.run_data["savedSeconds"], 530.13)
        self.assertNotIn("timingNote", self.run_data)

    def test_timestamp_after_limit_keeps_load_note_and_no_invented_time(self):
        self.run_data["timingNote"] = "Busy host."
        for _ in range(2):
            catalog.record_file_time(self.run_data, self.start + 600.574)
        self.assertNotIn("savedSeconds", self.run_data)
        self.assertFalse(self.run_data["timingComparable"])
        note = self.run_data["timingNote"]
        self.assertTrue(note.startswith("Busy host."))
        self.assertEqual(note.count("0.51 s"), 1)

    def test_older_record_without_wall_clock(self):
        self.run_data.pop("wallSeconds")
        self.run_data.update(seconds=300, interruption="Five-minute limit")
        catalog.record_file_time(self.run_data, self.start + 300.124)
        self.assertNotIn("savedSeconds", self.run_data)
        self.assertIn("0.12 s", self.run_data["timingNote"])

    def test_ambiguous_clocks_and_non_limit_stops(self):
        for delta, changes in [
            (-3, {}),
            (600.061, {}),
            (1000, {"interruption": None}),
            (610.3, {"wallSeconds": 610}),
            (600.31, {"wallClockAdjusted": True}),
            (600.31, {"interruption": "Low disk space"}),
        ]:
            data = {**self.run_data, **changes}
            catalog.record_file_time(data, self.start + delta)
            self.assertNotIn("savedSeconds", data)
            self.assertNotIn("timingNote", data)


class ReportLinks(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        root = Path(directory.name)
        self.docs = root / "docs"
        self.docs.mkdir()
        override = patch.object(catalog, "ROOT", root)
        override.start()
        self.addCleanup(override.stop)
        self.url = "https://dmoliveira.github.io/renderfolio/?prompt=270&iteration=Run%20"
        self.runs = [{"prompt": "270", "iteration": n} for n in (1, 1, 2)]

    def test_index_is_per_iteration_and_ignores_unavailable_runs(self):
        first = self.docs / "village-2026-12-29.md"
        second = self.docs / "extended-2026-12-29.md"
        first.write_text(f"{self.url}1&grid=2%C3%972\n{self.url}1\n{self.url}3")
        second.write_text(f"[Compare]({self.url}2)\n{self.url}10")
        (self.docs / "overview.md").write_text(self.url + "1")
        self.assertEqual(
            catalog.experiment_reports(self.runs),
            {"270/1": first.name, "270/2": second.name},
        )

    def test_conflicting_notes_do_not_silently_change_the_link(self):
        for prefix in ("trial", "copy"):
            (self.docs / f"{prefix}-2026-12-29.md").write_text(self.url + "1")
        with self.assertRaisesRegex(ValueError, "270/1"):
            catalog.experiment_reports(self.runs)


class PublishedFollowupLinks(unittest.TestCase):
    def test_followup_links_do_not_conflict_with_primary_batch_report(self):
        runs = [{"prompt": n, "iteration": 1} for n in ("350", "353", "359")]
        reports = catalog.experiment_reports(runs)
        self.assertEqual(reports["350/1"], "benchmark-batch-348-353-2026-12-30.md")
        self.assertEqual(reports["353/1"], "benchmark-batch-348-353-2026-12-30.md")
        self.assertEqual(reports["359/1"], "benchmark-batch-354-359-2026-12-31.md")
