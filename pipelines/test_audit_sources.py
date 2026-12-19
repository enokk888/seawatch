import gzip
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from subprocess import CompletedProcess

from pipelines.seawatch import dive, life
from tools.audit_sources import asset, check_catalog, differences, digest, region_signature


class AuditTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.file = self.folder / "input"

    def test_clean_dive_import(self):
        def download(command, check):
            Path(command[-1]).write_bytes(b"fixture")

        with patch.object(dive, "CACHE", self.folder / "fresh"), patch.object(
            dive.subprocess, "run", side_effect=download
        ) as curl:
            for _ in range(2):
                self.assertEqual(dive.fetch("cast", "https://example.org"), b"fixture")
            self.assertEqual(curl.call_count, 1)

    def test_error_page_cannot_enter_life_cache(self):
        def error(command, **kwargs):
            Path(command[-1]).write_bytes(b'{"error":"unavailable"}')
            return CompletedProcess(command, 0, stdout=b"500")

        with patch.object(life, "CACHE", self.folder), patch.object(
            life.subprocess, "run", side_effect=error
        ):
            with self.assertRaisesRegex(ValueError, "500"):
                life.get("index.json", "https://example.org")
            self.assertFalse((self.folder / "index.json").exists())

    def test_changed_bytes_and_invalid_paths(self):
        data = gzip.compress(b"tiny")
        name = digest(data) + ".bin"
        path = self.folder / name
        path.write_bytes(data)
        self.assertEqual(asset(self.folder, name, True), b"tiny")
        path.write_bytes(b"replacement")
        for bad in (name, "../" + name):
            with self.assertRaises(ValueError):
                asset(self.folder, bad)

    def test_reconcile_and_compare_credits(self):
        data = dict(rows=[dict(source="a")], excluded=dict(rights=2),
                    sources={"a": {"credit": "Synthetic"}},
                    taxa=[dict(citation="Example on 2026-01-03")])
        original = region_signature(data, 3)
        data["taxa"][0]["citation"] = "Example on 2026-02-01"
        self.assertEqual(original, region_signature(data, 3))
        data["taxa"][0]["citation"] = "Different on 2026-02-01"
        self.assertNotEqual(original, region_signature(data, 3))
        with self.assertRaisesRegex(ValueError, "Unreconciled"):
            region_signature(data, 4)
        data["sources"]["a"]["credit"] = " "
        with self.assertRaisesRegex(ValueError, "credit"):
            region_signature(data, 3)

    def test_pdf_pages_depend_on_exact_document(self):
        self.file.write_bytes(b"%PDF-fixture")
        report = {"sha256": digest(self.file.read_bytes())}
        check_catalog("ifremer", self.file, report)
        self.file.write_bytes(b"%PDF-revised")
        with self.assertRaisesRegex(ValueError, "Report changed"):
            check_catalog("ifremer", self.file, report)

    def test_both_model_layers_required(self):
        with patch.object(life, "HABITAT", "h"), patch.object(life, "CONFIDENCE", "c"):
            for key in ["c", "wrong"]:
                self.file.write_text('<WMT_MS_Capabilities version="1.1.1">'
                                     '<Layer><Name>h</Name></Layer>'
                                     f'<Layer><Name>{key}</Name></Layer></WMT_MS_Capabilities>')
                if key == "c":
                    check_catalog("emodnet", self.file, {})
                else:
                    with self.assertRaisesRegex(ValueError, "layer"):
                        check_catalog("emodnet", self.file, {})

    def test_variable_change_blocks_model(self):
        variable = dict(unit="degrees_C", standardName="sea_water_potential_temperature")
        data = {"properties": {"cube:variables": {"thetao": variable}},
                "assets": {"timeChunked": {"href": dive.MODEL}}}
        self.file.write_text(json.dumps(data))
        check_catalog("copernicus", self.file, {})
        variable["unit"] = "K"
        self.file.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError, "variable"):
            check_catalog("copernicus", self.file, {})


    def test_isolate_drift_without_promoting_a_new_baseline(self):
        old = {"images": {"habitat": "a", "confidence": "b"}, "grid": "v1"}
        new = {"images": {"habitat": "c", "confidence": "b"}, "grid": "v1"}
        self.assertEqual(differences(old, new, "life"), ["life.images.habitat"])
        self.assertEqual(differences(old, old, "life"), [])
        del new["grid"]
        self.assertEqual(differences(old, new, "life"), ["life.grid", "life.images.habitat"])

    def test_render_review_keeps_sources_separate_and_pixels_north_first(self):
        from tools.review_habitat import compare
        groups = {"a": [{"lon": 3, "lat": 42.8}, {"lon": 3.9, "lat": 42.25}],
                  "b": [{"lon": 4, "lat": 42.8}, {"lon": 3.1, "lat": 42.3}]}
        original = bytes(16)
        result = compare(original, bytes([0, 0, 0, 255]) + bytes(12), groups, (2, 2))
        self.assertEqual(result["changedPixels"], 1)
        self.assertEqual(result["alphaChanges"], 1)
        self.assertEqual(result["a"], {"rowsInside": 2, "changedAtPoint": 1})
        self.assertEqual(result["b"], {"rowsInside": 1, "changedAtPoint": 0})
        with self.assertRaises(ValueError):
            compare(original, bytes(4), groups, (2, 2))
