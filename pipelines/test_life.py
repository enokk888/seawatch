import unittest
from unittest.mock import patch

from pipelines.seawatch import life


class LifeTest(unittest.TestCase):
    def test_exact_synonyms_resolve_without_rewriting(self):
        target = {"valid_AphiaID": 7, "status": "accepted", "rank": "Species"}
        records = {1: {"valid_AphiaID": 7}, 2: {"valid_AphiaID": 7}, 7: target}
        for key in [1, 2]:
            self.assertIs(life.exact_taxon(records, key), target)
        self.assertIsNone(life.exact_taxon(records, 3))
        self.assertIsNone(life.exact_taxon({1: {"valid_AphiaID": 8}}, 1))

    def test_rights_are_opt_in(self):
        self.assertTrue(
            life.reusable(
                "This work is licensed under a Creative Commons Attribution (CC-BY) 4.0 License"
            )
        )
        for value in [
            None,
            "unknown",
            "This work is licensed under a Creative Commons Attribution Non Commercial (CC-BY) 4.0 License",
        ]:
            self.assertFalse(life.reusable(value))

    @patch.object(life, "api")
    def test_pages(self, api):
        api.side_effect = [{"total": 2, "results": [{"id": i}]} for i in ("a", "b")]
        self.assertEqual(len(life.occurrences()), 2)
        self.assertIn("after=a", api.call_args.args[1])
        for page in [
            {"total": 2, "results": []},
            {"total": 2, "results": [{"id": "a"}]},
            {"total": 3, "results": []},
        ]:
            api.side_effect = [{"total": 2, "results": [{"id": "a"}]}, page]
            with self.assertRaises(ValueError):
                life.occurrences()

    def test_depth(self):
        self.assertEqual(life.depth("0"), 0)
        for v in [None, "NaN", "-999", ""]:
            self.assertIsNone(life.depth(v))
