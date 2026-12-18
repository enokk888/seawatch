import unittest
from pipelines.seawatch.atlas import cells, STEP


class Atlas(unittest.TestCase):
    def test_grid_preserves_counts_and_rejects_duplicate_or_shifted_cells(self):
        ring = [[0, 0], [STEP, 0], [STEP, STEP], [0, STEP], [0, 0]]
        f = {"type": "Feature", "geometry": {"type": "Polygon", "coordinates": [ring]},
             "properties": {"n": 9}}
        g = {"type": "FeatureCollection", "features": [f]}
        self.assertEqual(cells(g), [[128, 64, 9]])
        with self.assertRaises(ValueError):
            cells(dict(g, features=[f, f]))
        ring[1][0] = 2
        with self.assertRaises(ValueError):
            cells(g)
