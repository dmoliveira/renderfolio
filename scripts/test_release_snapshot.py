from datetime import date
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from release_snapshot import add_note, coverage


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.progress = {
            "models": {"luna": "alpha", "sol": "beta"},
            "states": {"001": {"luna": "verified", "sol": "verified"},
                       "003": {"luna": "held", "sol": "verified"}},
            "attempts": {"luna": {"firstPass": 0}, "sol": {"firstPass": 2}},
        }
        self.catalog = {
            "prompts": [{"id": str(n).zfill(3)} for n in (1, 2, 3)],
            "runs": [
                {"id": "001/luna/01", "iteration": 1, "model": "alpha"},
                {"id": "001/sol/01", "iteration": 1, "model": "beta"},
                {"id": "001/sol/02", "iteration": 2, "model": "beta"},
                {"id": "003/sol/01", "iteration": 1, "model": "beta"},
                {"id": "003/guest/01", "iteration": 1, "model": "guest"},
            ],
        }

    def test_retries_repeats_and_other_models_do_not_add_extra_slots(self):
        self.assertEqual(coverage(self.progress, self.catalog), {
            "prompts": 3, "complete": 1, "verified": 3, "entries": 5,
            "models": {"alpha": (1, 0, 1, 1), "beta": (2, 2, 0, 1)},
        })

    def test_preview_and_failed_link_leave_file_untouched(self):
        # Exercise the actual CLI and the gallery parser in a disposable checkout.
        root = Path(__file__).resolve().parent
        with TemporaryDirectory() as directory:
            work = Path(directory)
            (work / "scripts").symlink_to(root, target_is_directory=True)
            (work / "public").mkdir()
            (work / "public/progress.json").write_text(json.dumps(self.progress))
            (work / "public/catalog.json").write_text(json.dumps(self.catalog))
            docs = work / "docs/releases"
            docs.mkdir(parents=True)
            (docs / "v1.2.3.md").write_text("# Launch\n")
            index = docs / "README.md"
            base = ("| [v1.2.3](v1.2.3.md) | 1 Jan 2020 | 0 | 0 | Launch |\n"
                    "\n## Between releases\n")
            index.write_text(base)

            def run(*args):
                return subprocess.run(
                    [sys.executable, "-B", "scripts/release_snapshot.py", *args],
                    cwd=work, capture_output=True, text=True, timeout=15,
                )

            note = "Read [launch notes](v1.2.3.md#launch)."
            preview = run("--dry-run", "--note", note)
            self.assertEqual(preview.returncode, 0, preview.stderr)
            self.assertIn(" | 1 | 3 | 1 | " + note, preview.stdout)
            invalid = run("--note", "Read [missing notes](v1.2.3.md#missing).")
            self.assertNotEqual(invalid.returncode, 0)
            self.assertIn("Missing heading", invalid.stderr)
            self.assertEqual(index.read_text(), base)
            saved = run("--note", note)
            self.assertEqual(saved.returncode, 0, saved.stderr)
            self.assertIn(saved.stdout, index.read_text())
            self.assertEqual(index.read_text().count(note), 1)

    def test_missing_or_broken_result(self):
        self.catalog["runs"][0]["test"] = {"errors": 1}
        with self.assertRaisesRegex(ValueError, "disagree"):
            coverage(self.progress, self.catalog)

    def test_duplicate_first_iteration(self):
        self.catalog["runs"].append(self.catalog["runs"][1])
        with self.assertRaisesRegex(ValueError, "repeated"):
            coverage(self.progress, self.catalog)

    def test_model_drift(self):
        self.catalog["runs"][0]["model"] = "different"
        with self.assertRaisesRegex(ValueError, "Unexpected"):
            coverage(self.progress, self.catalog)

    def test_wrong_first_attempt_count(self):
        self.progress["attempts"]["luna"]["firstPass"] = 3
        with self.assertRaisesRegex(ValueError, "first-attempt"):
            coverage(self.progress, self.catalog)


class UpdateTests(unittest.TestCase):
    index = (
        "| [v1.2.3](v1.2.3.md) | 30 Dec 2026 | 499 | 1,999 | Previous release |\n"
        "\n## Between releases\n\n- An earlier correction\n"
    )
    counts = {"complete": 500, "verified": 2003,
              "models": {"alpha": (501, 500, 1, 0), "beta": (502, 479, 2, 1)}}
    day = date(2026, 12, 31)

    def test_first_update_and_same_day_followup(self):
        first, row = add_note(self.index, self.counts, "First change.", self.day)
        self.assertEqual(row, "| 31 Dec 2026 | 500 | 2,003 | 3 | First change. |\n")
        self.assertEqual(first.count("## Since v1.2.3"), 1)
        text, next_row = add_note(first, self.counts, "See [results](../report.md).", self.day)
        self.assertEqual(text, first.replace(row, next_row + row))
        self.assertTrue(text.startswith(self.index.split("\n")[0]))
        self.assertTrue(text.endswith("## Between releases\n\n- An earlier correction\n"))

    def test_retrying_the_same_command_does_not_duplicate_the_row(self):
        text, row = add_note(self.index, self.counts, "Fix.", self.day)
        self.assertEqual(add_note(text, self.counts, "Fix.", self.day), (text, row))
        with self.assertRaisesRegex(ValueError, "already"):
            add_note(text, self.counts, "Fix.", date(2027, 1, 1))

    def test_new_year_and_tag_rollover(self):
        new = "| [v1.3.0](v1.3.0.md) | 31 Dec 2026 | 500 | 2,003 | Ready |\n"
        text, row = add_note(new + self.index, self.counts, "New.", date(2027, 1, 1))
        self.assertTrue(row.startswith("| 1 Jan 2027 |"))
        self.assertIn("## Since v1.3.0", text)
        old, _ = add_note(self.index, self.counts, "Old.", self.day)
        with self.assertRaisesRegex(ValueError, "v1.3.0"):
            add_note(new + old, self.counts, "New.", date(2027, 1, 1))

    def test_rejects_multiline_and_broken_tables(self):
        for note in ["", "  ", "one | two", "entry\n## Heading"]:
            with self.subTest(note=note), self.assertRaises(ValueError):
                add_note(self.index, self.counts, note, self.day)
        with self.assertRaisesRegex(ValueError, "Between releases"):
            add_note(self.index + "## Between releases\n", self.counts, "New.", self.day)


if __name__ == "__main__":
    unittest.main()
