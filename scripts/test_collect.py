"""Regression checks for incomplete model submissions."""

import hashlib
import unittest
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
