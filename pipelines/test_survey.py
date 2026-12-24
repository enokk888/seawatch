import unittest
from pipelines.seawatch.__main__ import survey, fixture


class TestSurvey(unittest.TestCase):
    def setUp(self):
        self.row = dict(CRUISE="C", DIVE="D", ROV="Demo", DATE="06/11/2008",
                        LONGITUDE="3.42", LATITUDE="42.5", ELLIPSOIDE="wgs84",
                        DEPTH="", CWC="0", LOPH="0", MADREP="0", CORAL_FISH="absence")

    def test_duplicates_and_review(self):
        a,b = survey([self.row, self.row, dict(self.row, CORAL_FISH="Rubble")])
        self.assertEqual(a["members"], [1,2])
        self.assertIsNone(a["depth"])
        self.assertEqual(a["date"], "2008-11-06")
        self.assertEqual(b["status"], "review")

    def test_positive(self):
        r = survey([dict(self.row, CWC="1", LOPH="1", DEPTH="-303", CORAL_FISH="Colony")])[0]
        self.assertEqual((r["depth"], r["status"]), (303, "positive"))

    def test_invalid(self):
        for changes in [dict(CWC="1"),dict(LATITUDE="-45"),dict(DEPTH="50")]:
            with self.assertRaises(ValueError):
                survey([dict(self.row, **changes)])

    def test_fixture(self):
        self.assertEqual(len(fixture()["elevation"]), 34560)
