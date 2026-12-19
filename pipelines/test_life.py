import unittest
from unittest.mock import patch

from pipelines.seawatch import life


class LifeTest(unittest.TestCase):
    def test_flight_relief_requests(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from urllib.parse import parse_qs, urlsplit
        with TemporaryDirectory() as folder, patch.object(life, "get") as get:
            cached = Path(folder) / "fixture"
            cached.write_bytes(b"\xff\xd8fixture")
            get.return_value = cached
            images = life.images(Path(folder))
            urls = {call.args[0]: parse_qs(urlsplit(call.args[1]).query)
                    for call in get.call_args_list}
            for key, bbox, width, height in [
                ("basin", "-10,34,18,50", "2800", "1600"),
                ("gulf", "1.5,41.3,5.5,43.7", "1200", "720"),
            ]:
                params = urls[key + ".jpg"]
                self.assertEqual(params["bbox"], [bbox])
                self.assertEqual(params["srs"], ["EPSG:4326"])
                self.assertEqual(params["layers"], ["GEBCO_LATEST"])
                self.assertEqual((params["width"], params["height"]), ([width], [height]))
                self.assertEqual((Path(folder) / images[key]).read_bytes(), cached.read_bytes())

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


class RefreshTest(unittest.TestCase):
    def test_image_changes_require_exact_manifest_before_pointer_moves(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        import hashlib
        import json

        with TemporaryDirectory() as folder:
            out = Path(folder)
            old = {"images": {"habitat": "first"}}
            new = {"images": {"habitat": "second"}}
            pointer = out / "latest.json"
            life.promote(out, old)
            before = pointer.read_bytes()
            candidate = hashlib.sha256(life.encode(new)).hexdigest() + ".json"
            with self.assertRaisesRegex(ValueError, "habitat"):
                life.promote(out, new)
            self.assertEqual(pointer.read_bytes(), before)
            self.assertEqual(json.loads((out / candidate).read_bytes()), new)
            with self.assertRaisesRegex(ValueError, "differs"):
                life.promote(out, new, "different.json")
            self.assertEqual(pointer.read_bytes(), before)
            life.promote(out, new, candidate)
            self.assertEqual(json.loads(pointer.read_bytes())["file"], candidate)
