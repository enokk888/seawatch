import json
from pathlib import Path
from subprocess import CompletedProcess
import tempfile
import unittest
from unittest.mock import patch

from pipelines.seawatch import life
from pipelines.seawatch.release import digest
from tools import audit_sources
from tools.backup_life import backup
from tools.review_life import grid_changes


class ReliabilityTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.pin = digest(b"synthetic")

    def test_bad_200_never_poisons_the_cache(self):
        def download(cmd, **kwargs):
            Path(cmd[-1]).write_bytes(b"changed")
            return CompletedProcess(cmd, 0, stdout=b"200")

        with patch.object(life, "CACHE", self.folder), patch.object(
            life.subprocess, "run", side_effect=download
        ):
            with self.assertRaisesRegex(ValueError, "checksum"):
                life.get("monterey.csv", "https://example.org")
        self.assertEqual(list(self.folder.iterdir()), [])

    def test_explicit_monterey_file_has_priority_and_requires_pinned_bytes(self):
        chosen = self.folder / "saved.csv"
        (self.folder / "monterey.csv").write_bytes(b"untrusted")
        with patch.object(life, "CACHE", self.folder), patch.object(
            life, "MONTEREY_CSV", chosen
        ), patch.object(life, "MONTEREY_SHA", self.pin), patch.object(
            life.subprocess, "run"
        ) as curl:
            chosen.write_bytes(b"synthetic")
            self.assertEqual(life.get("monterey.csv", "unused"), chosen)
            chosen.write_bytes(b"wrong")
            with self.assertRaisesRegex(ValueError, "checksum"):
                life.get("monterey.csv", "unused")
            curl.assert_not_called()

    def test_offline_snapshot_is_bounded_and_never_falls_back_to_network(self):
        saved = self.folder / "backup"
        (self.folder / "anything").write_bytes(b"other")
        source = self.folder / "a"
        with patch.object(life, "LOCK", {"a": self.pin}), patch.object(
            life, "OFFLINE", saved
        ), patch.object(life.subprocess, "run") as curl:
            source.write_bytes(b"wrong")
            with self.assertRaises(ValueError):
                backup(self.folder, saved)
            self.assertFalse(saved.exists())
            source.write_bytes(b"synthetic")
            backup(self.folder, saved)
            self.assertEqual(list(saved.iterdir()), [saved/"a"])
            self.assertEqual(life.get("a", "unused").read_bytes(), b"synthetic")
            with self.assertRaises(FileExistsError):
                backup(self.folder, saved)
            (saved/"a").write_bytes(b"changed")
            for name in ("a", "anything", "../a"):
                with self.assertRaises(ValueError):
                    life.get(name, "unused")
            (saved/"a").unlink()
            with self.assertRaises(ValueError):
                life.get("a", "unused")
            curl.assert_not_called()

    def test_first_build_and_grid_only_review_guards(self):
        pointer = self.folder / "latest.json"
        old = {"images": {}, "grids": "a"}
        new = {"images": {}, "grids": "b"}
        with patch.object(life, "life_signature", return_value={"observations": {"1": "b"}}):
            with self.assertRaisesRegex(ValueError, "observations"):
                life.promote(self.folder, new, baseline={"observations": {"1": "a"}})
        self.assertFalse(pointer.exists())
        life.promote(self.folder, old)
        before = pointer.read_bytes()
        life.promote(self.folder, new, stage_only=True)
        candidate = json.loads((self.folder/"staged.json").read_bytes())["file"]
        self.assertEqual(pointer.read_bytes(), before)
        with self.assertRaisesRegex(ValueError, "grids"):
            life.promote(self.folder, new)
        self.assertEqual(pointer.read_bytes(), before)
        life.promote(self.folder, new, candidate)
        self.assertEqual(json.loads(pointer.read_bytes())["file"], candidate)

    def test_saved_audit_cannot_mark_reused_input_fresh(self):
        result = {"evidence": {}, "retained": {"monterey.csv": self.pin}}
        with patch("builtins.print"):
            audit_sources.assess({"life": result}, {"life": {}})
        self.assertEqual(result["status"], "review")

    def test_grid_review_catches_redistribution_even_when_totals_agree(self):
        a = {"7": {"cells": [[0, 0, 1], [1, 0, 3]]}}
        b = {"7": {"cells": [[2, 0, 2], [1, 0, 2]]}}
        self.assertEqual(grid_changes(a, b)["7"], dict(
            beforeRecords=4, afterRecords=4, beforeCells=2, afterCells=2,
            added=1, removed=1, changed=1))
        self.assertEqual(grid_changes(a, {}), {"7": {"series": "removed"}})
        b["7"]["cells"].append([2, 0, 2])
        with self.assertRaises(ValueError):
            grid_changes(a, b)
