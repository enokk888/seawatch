import unittest
from pipelines.seawatch.vents import fixture, reviewed, transform


class VentArchive(unittest.TestCase):
    def test_exact_join_and_separate_categories(self):
        pack = transform(*fixture())
        self.assertEqual(pack["totals"], dict(events=3, rows=9, measurements=15,
                         names=2, categories=3, present=5, absent=4, missing=1))
        first, second, third = pack["events"]
        self.assertEqual(first["months"], "Pre")
        self.assertEqual(first["method"], "Block")
        self.assertIsNone(first["temperature"])
        self.assertEqual(third["temperature"], 0)
        self.assertEqual(second["temperature"], 10)
        self.assertEqual((second["deployed"], second["recovered"]), ("2001-01-01", "2001-05-15"))
        self.assertEqual([r["count"] for r in second["rows"]], [2, 0, 4])
        a, b = second["rows"][1:]
        self.assertEqual(a["name"], b["name"])
        self.assertNotEqual(a["id"], b["id"])
        self.assertEqual(a["status"], "absent")

    def test_fail_closed_for_unreviewed_bytes(self):
        with self.assertRaisesRegex(ValueError, "Unreviewed"):
            reviewed(b"different")

    def test_reject_ambiguous_events_occurrences_and_measurements(self):
        for table, field, value in ((0, "id", "other"), (1, "id", "missing"),
                                    (1, "measurementUnit", "days"), (1, "measurementDeterminedDate", "1999-01-01"),
                                    (2, "eventDate", "1999-01-01"), (2, "eventID", "other"),
                                    (2, "individualCount", "0"), (2, "individualCount", "-1")):
            rows = fixture()
            rows[table][0][field] = value
            with self.subTest(field=field), self.assertRaises(ValueError):
                transform(*rows)
        for table in range(3):
            rows = fixture()
            rows[table].append(rows[table][0])
            with self.assertRaises(ValueError):
                transform(*rows)
        for table in (1, 2):
            rows = fixture()
            rows[table].pop()
            with self.assertRaises(ValueError):
                transform(*rows)
