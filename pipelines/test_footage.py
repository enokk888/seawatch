import unittest
from datetime import datetime, timezone
from pipelines.seawatch.footage import clock_check, track_rows, verify_rights, window

START = datetime(2016, 5, 2, 1, 45, 49, tzinfo=timezone.utc)
ROW = ["05/02/2016", "01:45:49.000", str(START.timestamp()), "16.96", "144.87", "3284", "nan"]


class DiveFootage(unittest.TestCase):
    def test_exact_sample_no_gap_filling(self):
        track = track_rows([ROW])
        self.assertEqual(window(track, START, 1), [[3284, None]])
        with self.assertRaisesRegex(ValueError, "Missing vehicle fix"):
            window(track, START, 2)
        with self.assertRaisesRegex(ValueError, "Off site"):
            window({START: (0, 0, 3284, 5)}, START, 1)

    def test_multiple_or_mismatched_clocks(self):
        for rows in [[ROW, ROW], [["05/01/2016", *ROW[1:]]]]:
            with self.assertRaisesRegex(ValueError, "Invalid vehicle time"):
                track_rows(rows)
        clock_check("01:45:49;12", START)
        clock_check("01:45:48;26", START)
        with self.assertRaisesRegex(ValueError, "clock mismatch"):
            clock_check("01:45:50;12", START)

    def test_require_rights_specific_to_the_cruise(self):
        ok = b"EX1605L1 NOAA Office of Ocean Exploration and Research CC0-1.0 creativecommons.org/publicdomain/zero/1.0"
        verify_rights(ok)
        for missing in [b"CC0-1.0", b"EX1605L1", b"NOAA"]:
            with self.assertRaisesRegex(ValueError, "rights"):
                verify_rights(ok.replace(missing, b""))

    def test_reference_frames_require_unique_timing(self):
        from pipelines.seawatch.stetson import match

        photo = bytes([123]) * (64 * 36)
        other = bytes(len(photo))
        frames = other * 150 + photo + other * 749
        self.assertAlmostEqual(match(frames, photo, 5), 5.005)
        for invalid, second in [(frames, 10), (photo * 900, 5), (frames[:-1], 5)]:
            with self.assertRaises(ValueError):
                match(invalid, photo, second)
