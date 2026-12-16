import unittest
from pipelines.seawatch.sound import validate_frames


class SoundTests(unittest.TestCase):
    def test_require_contiguous_complete_mono(self):
        info = dict(streams=[dict(sample_rate="32000", time_base="1/32000",
                                  channels=1, bits_per_raw_sample="24")],
                    packets=[dict(pts=0, duration=32000), dict(pts=32000, duration=9568000)])
        validate_frames(info, 32000)
        with self.assertRaises(ValueError):
            validate_frames(info, 64000)
        for pts in [31999, 32001]:
            info["packets"][1]["pts"] = pts
            with self.assertRaises(ValueError):
                validate_frames(info, 32000)
        info["packets"].pop()
        with self.assertRaises(ValueError):
            validate_frames(info, 32000)
