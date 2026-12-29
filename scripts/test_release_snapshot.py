import unittest

from release_snapshot import coverage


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


if __name__ == "__main__":
    unittest.main()
