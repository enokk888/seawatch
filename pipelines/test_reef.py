import json
import unittest
from pipelines.seawatch.reef import canonical, encode, fixture


class ReefMap(unittest.TestCase):
    def test_only_order_and_transient_ids_can_change(self):
        ring = [[0, 0], [1, 0], [0, 1], [0, 0]]
        reef = {"id": "request-a", "properties": {"class_name": "Sand"},
                "geometry": {"type": "Polygon", "coordinates": [ring]}}
        rock = dict(reef, properties={"class_name": "Rock"})

        def signature(features):
            return canonical(json.dumps({"features": features}).encode())[0]

        reviewed = signature([reef, rock])
        self.assertEqual(reviewed, signature([rock, dict(reef, id="request-b")]))
        self.assertNotEqual(reviewed, signature([reef, reef]))
        self.assertNotEqual(reviewed, signature([reef, rock, rock]))
        reef["geometry"]["coordinates"].append([[0.2, 0.2], [0.3, 0.2], [0.2, 0.3], [0.2, 0.2]])
        self.assertNotEqual(reviewed, signature([reef, rock]))

    def test_runs_preserve_unclassified_cells(self):
        self.assertEqual(encode([0, 0, 2, 2, 1, 0]), [2, 0, 2, 2, 1, 1, 1, 0])
        data = fixture()
        for runs in [data["land"], data["benthic"]["runs"], data["geomorphic"]["runs"]]:
            self.assertEqual(sum(runs[::2]), data["size"] ** 2)
