import unittest
from pipelines.seawatch.voyages import profile


class Voyages(unittest.TestCase):
    def test_atlantic_trim_and_sign(self):
        def row(second, alt):
            return [
                "06/19/2018",
                f"12:23:{second}.738000",
                str(1529410980.738 + second),
                "-1.8",
                alt,
                "",
                "",
            ]

        self.assertEqual(
            profile([row(43, ""), row(45, ""), row(46, "0")], True),
            dict(start="2018-06-19T12:23:45.738Z", clips=[], samples=[[1.8, None], [1.8, 0]]),
        )

    def test_missing_and_invalid_samples(self):
        row = ["05/01/2016", "20:24:54.000", "1462134294", "17", "145", "147.8", " nan "]
        self.assertEqual(profile([row], False)["samples"], [[147.8, None]])
        for bad in [
            row,
            [row[0], "20:24:56.000", "1462134296", *row[3:]],
            row[:2] + ["0"] + row[3:],
        ]:
            with self.assertRaises(ValueError):
                profile([row, bad], False)
        for bad in [["-1", ""], ["2", "-4"], ["nan", "0"]]:
            with self.assertRaises(ValueError):
                profile([row[:5] + bad], False)
