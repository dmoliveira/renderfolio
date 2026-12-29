import json
import unittest
from unittest.mock import patch

from matched import documented_windows, matches, models, overlaps
from progress import FAMILIES


class OverlapTests(unittest.TestCase):
    start = "2026-12-29T00:00:00+00:00"
    reports = [
        {"source": "280/sol/01", "started": start, "closed": "2026-12-29T00:10:00Z"},
    ]

    def setUp(self):
        self.source = {"id": "280/sol/01", "started": self.start, "seconds": 300}
        self.by_id = {self.source["id"]: self.source}

    def test_touching_boundaries_and_forked_recording(self):
        windows = documented_windows(self.by_id, self.reports)
        self.assertEqual(len(windows), 1)
        self.assertFalse(overlaps(self.by_id, windows))
        other = {"started": "2026-12-29T00:10:00Z", "seconds": 3}
        self.assertFalse(overlaps({"other": other}, windows))
        self.source["wallSeconds"] = 300.1
        self.assertTrue(overlaps(self.by_id, windows))
        self.source["started"] = "2026-12-29T00:00:01Z"
        self.assertFalse(documented_windows(self.by_id, self.reports))
        self.assertFalse(documented_windows({}, self.reports))

    def test_one_run_excludes_a_whole_prompt_only_on_request(self):
        tasks = [{"id": n, "hash": "p"} for n in ("111", "222")]
        runs = [self.source]
        for task in tasks:
            for f in FAMILIES:
                runs.append({
                    "id": f"{task['id']}/{f}/01", "prompt": task["id"],
                    "model": models[f], "effort": "xhigh", "exit": 0,
                    "test": {"errors": 0}, "promptHash": "p", "input": 9,
                    "output": 10, "cached": 0, "total": 19, "cost": 0.01,
                    "capture": "Codex CLI stream", "usageReports": 2,
                    "started": self.start, "seconds": 300,
                })
        runs[1]["started"] = "2026-12-29T00:04:59Z"
        data = {"prompts": tasks, "runs": runs}
        self.assertEqual(len(list(matches(data))), 2)
        with patch("pathlib.Path.read_text", return_value=json.dumps(self.reports)):
            result = list(matches(data, exclude_browser_overlap=True))
        self.assertEqual(len(result), 1)
        self.assertEqual(set(result[0]), set(FAMILIES))
        self.assertEqual(result[0]["luna"]["prompt"], "222")
        self.assertEqual(len(list(matches(data))), 2)
