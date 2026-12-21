import unittest
from pipelines.seawatch.tracks import select


def row(t, c="2", longitude="-55.16"):
    return dict(
        Ptt="test",
        Instr="Mk10",
        Type="Argos",
        Date="04.04.21 " + t,
        Quality=c,
        Latitude="-61.12",
        Longitude=longitude,
    )


class TagRelease(unittest.TestCase):
    def test_best_per_tag_and_window(self):
        rows = [
            row("00:31", "1"),
            row("05:10"),
            row("03:45"),
            row("06:00", "3"),
            row("12:00", "A"),
            dict(row("00:31"), Ptt="second"),
        ]
        tracks, totals = select(rows, ["test", "second"])
        self.assertEqual(totals, (6, 1, 2, 3))
        self.assertEqual([p["date"][-5:] for p in tracks[0]["points"]], ["03:45", "06:00"])
        self.assertEqual(tracks[0]["points"][0]["lon"], -55.2)
        self.assertEqual(len(tracks[1]["points"]), 1)

    def test_impossible_jump(self):
        with self.assertRaisesRegex(ValueError, "displacement"):
            select([row("05:59"), row("06:00", longitude="-78")], ["test"])

    def test_unreviewed_records(self):
        for changed in [
            dict(Date="04.04.22 10:45"),
            dict(Type="GPS"),
            dict(Ptt="other"),
            dict(Longitude="nan"),
            dict(Quality="Z"),
        ]:
            with self.assertRaises(ValueError):
                select([dict(row("10:45"), **changed)], ["test"])
