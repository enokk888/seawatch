import unittest
from pipelines.seawatch.world import registered


class RegistrationTest(unittest.TestCase):
    def test_signed_order_and_axes(self):
        data = ("[0], -35, 18\nz.lat[1]\n-89.87291666666667\nz.lon[2]\n"
                "-179.87291666666667,-179.62291666666667")
        self.assertEqual(registered(data, "z", 2, 1), [-35, 18])
        for bad in [data.replace("[0]", "[1]"), data.replace("-89.", "89."),
                    data.replace(", 18", "")]:
            with self.assertRaises(ValueError):
                registered(bad, "z", 2, 1)
