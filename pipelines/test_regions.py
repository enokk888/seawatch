import unittest

from pipelines.seawatch.regions import grid, ice_value, polar, reconcile

STATION = dict(
    site="A", method="PISCO", campus="UCSC", survey_year="2001", latitude="36", longitude="-122"
)
ROW = dict(
    STATION,
    classcode="MACPYRAD",
    year="2001",
    month="8",
    day="16",
    zone="MID",
    transect="2",
    count="2",
    size="4",
    depth="NA",
)
INDEX = dict(
    eventID="A_20010816_MID_2_swath",
    locality="A",
    samplingProtocol="PISCO",
    scientificName="Macrocystis pyrifera",
    decimalLatitude=36,
    decimalLongitude=-122,
    eventDate="2023-11-30",
    occurrenceID="occ",
    id="id",
)
CLASS = dict(campus="UCSC", sample_type="SWATH", classcode="MACPYRAD", taxonomic_id="232231")


class RegionalEvidence(unittest.TestCase):
    def test_bins_keep_original_field_columns_and_do_not_sum_index(self):
        rows = [ROW, dict(ROW, size="5", count="1"), dict(ROW, transect="3")]
        (event,), n = reconcile([dict(INDEX, individualCount=55)], rows, [STATION], [CLASS])
        self.assertEqual((n, event["bins"]), (3, [[4, 2], [5, 1]]))
        self.assertEqual((event["field"], event["indexed"]), ("2001-08-16", "2023-11-30"))
        self.assertIsNone(event["depth"])

    def test_ambiguous_or_conflicting_surveys_fail_closed(self):
        for index, rows, sites, taxa in [
            ([INDEX] * 2, [ROW], [STATION], [CLASS]),
            ([INDEX], [dict(ROW, day="17")], [STATION], [CLASS]),
            ([INDEX], [dict(ROW, depth="0")], [STATION], [CLASS]),
            ([INDEX], [ROW], [STATION] * 2, [CLASS]),
            ([INDEX], [ROW], [STATION], [CLASS] * 2),
        ]:
            with self.assertRaises(ValueError):
                reconcile(index, rows, sites, taxa)

    def test_mask_is_not_zero(self):
        self.assertEqual(ice_value(0, 0, 64), (0, 0))
        self.assertEqual(ice_value(0, 0.1, 16), (None, None))
        self.assertEqual(ice_value(None, None, 0), (None, None))
        self.assertEqual(ice_value(0.77, 0.3532, 143), (77, 35.32))
        with self.assertRaises(ValueError):
            ice_value(2, None, 0)

    def test_projection(self):
        x, y = polar(73, -65)
        self.assertAlmostEqual(x, -634340.51, places=2)
        self.assertAlmostEqual(y, -1742836.24, places=2)

    def test_north_south_reversal_is_rejected(self):
        axis = [str(12.9 + (i + 0.5) / 240) for i in [0, 1]]
        lon = [str(-141.1 + (i + 0.5) / 240) for i in [0, 1]]

        def raster(lat):
            return (
                "tid.lat[2]\n"
                + ",".join(lat)
                + "\ntid.lon[2]\n"
                + ",".join(lon)
                + "\n[0],40,44\n[1],40,40"
            )

        self.assertEqual(grid(raster(axis), "tid", 2), [40, 44, 40, 40])
        with self.assertRaises(ValueError):
            grid(raster(axis[::-1]), "tid", 2)
