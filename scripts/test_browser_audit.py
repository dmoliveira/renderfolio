import contextlib
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import browser_audit as audit


class BrowserAuditTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()

    def finished(self, folder):
        cwd = self.root / folder / "work"
        cwd.mkdir(parents=True)
        (cwd.parent / "record.json").write_text("{}")
        return cwd

    def test_only_completed_current_and_archived_slots(self):
        for folder, expected in [
            ("v1/280/sol", "v1/280/sol"),
            ("v2/attempts/281/astra/02", "v2/281/astra archived attempt 02"),
            ("v1/001/unspecified", None),
            ("v2/999/luna", None),
            ("v2/attempts/281/astra/stage", None),
            ("other/v2/281/astra", None),
        ]:
            cwd = self.finished(folder)
            self.assertEqual(audit.finished_slot(cwd, self.root), expected)
            (cwd.parent / "record.json").unlink()
            self.assertIsNone(audit.finished_slot(cwd, self.root))

    def test_foreign_folder_or_symlink(self):
        cwd = self.finished("outside")
        link = self.root / "v1/281/sol"
        link.parent.mkdir(parents=True)
        link.symlink_to(cwd.parent)
        self.assertIsNone(audit.finished_slot(cwd, self.root / "v1"))
        self.assertIsNone(audit.finished_slot(link / "work", self.root))

    def test_only_our_reparented_headless_shells(self):
        rows = [
            "10 1 501 /a path/to/chrome-headless-shell",
            "11 12 501 chrome-headless-shell",
            "12 1 502 headless_shell",
            "13 1 501 /usr/bin/chrome",
            "14 1 501 /bin/headless_shell",
            "15 1 501 not-chrome-headless-shell",
            "malformed",
        ]
        self.assertEqual(list(audit.headless_pids(rows, 501)), [10, 14])

    @patch("browser_audit.os.getuid", return_value=501, create=True)
    @patch("browser_audit.subprocess.check_output", return_value="80 1 501 headless_shell")
    @patch("browser_audit.current_dir")
    def test_no_private_path_and_incomplete_query_is_not_clean(self, cwd, ps, uid):
        stream = io.StringIO()
        with contextlib.redirect_stdout(stream), contextlib.redirect_stderr(stream):
            cwd.return_value = self.finished("v1/280/sol")
            self.assertEqual(audit.audit(self.root), 1)
            cwd.side_effect = FileNotFoundError
            self.assertEqual(audit.audit(self.root), 2)
        self.assertIn("PID 80", stream.getvalue())
        self.assertNotIn(str(self.root), stream.getvalue())
        self.assertIn("comm=", ps.call_args.args[0][-1])
