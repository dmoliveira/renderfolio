"""Experiment notes should follow the prompt and the exact run number."""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import catalog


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
