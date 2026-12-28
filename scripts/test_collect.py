"""Regression checks for incomplete model submissions."""

import hashlib
import io
import json
import subprocess
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

import collect
from collect import expected_prompt_hash, has_incomplete_script
from record import instructions


class PromptIdentityTests(unittest.TestCase):
    def test_extended_prompt_is_checked_exactly(self):
        task = next(row for row in collect.prompts if row["id"] == "181")
        prompt = instructions("181", True)
        data = {"protocol": "benchmark-10m-v1", "promptText": prompt}
        with patch.object(collect, "ITERATION", 2):
            self.assertEqual(
                expected_prompt_hash(task, data),
                hashlib.sha256(prompt.encode()).hexdigest(),
            )
            with self.assertRaises(ValueError):
                expected_prompt_hash(task, {**data, "promptText": prompt + "changed"})
        with patch.object(collect, "ITERATION", 1), self.assertRaises(ValueError):
            expected_prompt_hash(task, data)


class DiskReserveTests(unittest.TestCase):
    def test_low_space_preserves_saved_source_without_holding(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / "cache" / "235" / "luna"
            (folder / "work").mkdir(parents=True)
            source = folder / "work" / "index.html"
            source.write_text("<html>saved result</html>")
            with (
                patch.object(collect, "ROOT", root),
                patch.object(collect, "disk_reserve_available", return_value=False),
                patch.object(collect, "extract") as extract,
                redirect_stdout(io.StringIO()),
            ):
                collect.check(folder, {"id": "235"}, "luna", True)
            extract.assert_not_called()
            self.assertEqual(source.read_text(), "<html>saved result</html>")
            self.assertFalse((folder / "held.json").exists())
            self.assertFalse((root / "public/runs/235/luna/01").exists())

    def test_disk_interrupted_attempt_is_held_without_browser_capture(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / "cache/239/luna"
            (folder / "work").mkdir(parents=True)
            source = folder / "work/index.html"
            source.write_text("<html><script>1</script></html>")
            task = {"id": "239", "text": "brief", "rules": "benchmark"}
            data = {
                "model": "fake",
                "promptHash": hashlib.sha256(b"brief").hexdigest(),
                "exit": -15,
                "interruption": "Low disk space",
            }
            with (
                patch.object(collect, "ROOT", root),
                patch.object(collect, "models", {"luna": "fake"}),
                patch.object(collect, "extract", return_value=data),
                patch.object(collect, "disk_reserve_available", return_value=True),
                patch.object(collect.subprocess, "run") as browser,
                redirect_stdout(io.StringIO()),
            ):
                collect.check(folder, task, "luna", True)
            browser.assert_not_called()
            self.assertEqual(
                json.loads((folder / "held.json").read_text())["reason"],
                "interrupted: low disk space",
            )
            self.assertFalse((root / "public/runs/239/luna/01").exists())

    def test_capture_interrupted_by_low_space_is_deferred(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / "cache" / "235" / "luna"
            (folder / "work").mkdir(parents=True)
            task = {"id": "235", "text": "brief", "rules": "benchmark"}
            prompt_hash = hashlib.sha256(task["text"].encode()).hexdigest()
            engine = b"pinned engine"
            engine_hash = hashlib.sha256(engine).hexdigest()
            source = folder / "work" / "index.html"
            source.write_text("<html><script>1</script></html>")
            (folder / "prompt.txt").write_text(task["text"])
            (folder / "work" / "three.js").write_bytes(engine)
            data = {"model": "fake", "promptHash": prompt_hash, "exit": 0}
            with (
                patch.object(collect, "ROOT", root),
                patch.object(collect, "ENGINE_HASH", engine_hash),
                patch.object(collect, "models", {"luna": "fake"}),
                patch.object(collect, "extract", return_value=data),
                patch.object(collect, "disk_reserve_available", side_effect=[True, False]),
                patch.object(
                    collect.subprocess,
                    "run",
                    side_effect=subprocess.CalledProcessError(1, "browser"),
                ),
                redirect_stdout(io.StringIO()),
            ):
                collect.check(folder, task, "luna", True)
            self.assertTrue(source.is_file())
            self.assertFalse((folder / "held.json").exists())
            self.assertFalse((root / "public/runs/235/luna/01").exists())


class ScriptClosureTests(unittest.TestCase):
    def test_detects_unclosed_scripts(self):
        for html in (
            "<script>let x = 1;",
            '<script src="three.js"',
            '<SCRIPT type="module">let x = 1;',
            '<script src="three.js" />',
            "<script></script><script>function run() {",
        ):
            with self.subTest(html=html):
                self.assertTrue(has_incomplete_script(html))

    def test_accepts_closed_scripts_and_comments(self):
        for html in (
            "<script>const less = 1 < 2;</script>",
            '<script src="three.js"></script><script>run()</script>',
            "<!-- <script> --><p>No script</p>",
            '<script type="x-shader/x-fragment">void main() {}</script>',
        ):
            with self.subTest(html=html):
                self.assertFalse(has_incomplete_script(html))

    def test_truncated_game_script(self):
        html = "<!doctype html><main>Game</main><script>function frame() {"
        self.assertTrue(has_incomplete_script(html))


if __name__ == "__main__":
    unittest.main()
