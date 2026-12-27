"""Regression checks for incomplete model submissions."""

import unittest

from collect import has_incomplete_script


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
