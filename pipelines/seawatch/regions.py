"""Small independent context records for three illustrated dives."""

import argparse
import csv
from datetime import date
import hashlib
import json
import math
from pathlib import Path
import subprocess
from urllib.parse import quote_plus

from .__main__ import BASE, SOURCES

DOI = "https://opc.dataone.org/metacat/d1/mn/v2/object/doi%3A10.25494%2FP6%2FMLPA_kelpforest"
ICE = "https://noaadata.apps.nsidc.org/NOAA/G02202_V6/north/monthly/"
MONTHS = [f"sic_psn25_2025{i:02}_am2_v06r00.nc" for i in range(1, 13)]
HASHES = Path(__file__).with_name("region-hashes.json")


def obis(x, y, taxon=""):
    corners = [
        (x - 0.1, y - 0.1),
        (x + 0.1, y - 0.1),
        (x + 0.1, y + 0.1),
        (x - 0.1, y + 0.1),
        (x - 0.1, y - 0.1),
    ]
    polygon = "POLYGON ((" + ",".join(f"{a:.2f} {b:.2f}" for a, b in corners) + "))"
    return (
        "https://api.obis.org/v3/occurrence?geometry="
        + quote_plus(polygon)
        + "&size=5"
        + ("&scientificname=" + quote_plus(taxon) if taxon else "")
    )


URLS = {
    "eml": DOI + ".9",
    **{part + ".csv": DOI + "_" + part for part in ("swath.7", "site_table.6", "taxon_table.7")},
    "sample": obis(-121.91, 36.64, "Macrocystis pyrifera"),
    "beluga": obis(-65, 73, "Delphinapterus leucas"),
    "obis": obis(-141, 13),
    "tracks": (
        "https://gis.ngdc.noaa.gov/arcgis/rest/services/multibeam_footprints/MapServer/0/query?"
        "where=1%3D1&geometry=-141.1%2C12.9%2C-140.9%2C13.1&geometryType=esriGeometryEnvelope"
        "&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json"
    ),
    **{
        key: f"{BASE}{SOURCES[key][0]}.ascii?{key}[24696:1:24743][9336:1:9383]"
        for key in ("elevation", "tid")
    },
    **{name: ICE + name for name in MONTHS},
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def verify(folder, offline):
    hashes = json.loads(HASHES.read_text())
    folder.mkdir(exist_ok=True, parents=True)
    for name, url in URLS.items():
        path = folder / name
        if not path.exists():
            require(not offline, f"Missing {name}")
            raw = subprocess.check_output(["curl", "-fgsSL", "--max-time", "150", url])
        else:
            raw = path.read_bytes()
        require(hashlib.sha256(raw).hexdigest() == hashes[name], f"Review changed input {name}")
        if not path.exists():
            path.write_bytes(raw)


def rows(path):
    with path.open(encoding="latin1", newline="") as file:
        yield from csv.DictReader(file)


def reconcile(index, swaths, sites, taxa):
    # Reconstruct the join key from field columns. Never recover a date by slicing an ID.
    targets = {r["eventID"]: r for r in index}
    require(len(targets) == len(index), "Duplicate event in index sample")
    valid = [
        r
        for r in taxa
        if r["campus"] == "UCSC"
        and r["sample_type"] == "SWATH"
        and r["classcode"] == "MACPYRAD"
        and r["taxonomic_id"] == "232231"
    ]
    require(len(valid) == 1, "Ambiguous kelp class")
    grouped = {}
    seen = 0
    for seen, r in enumerate(swaths, 1):
        if r["campus"] != "UCSC" or r["classcode"] != "MACPYRAD":
            continue
        day = date(int(r["year"]), int(r["month"]), int(r["day"]))
        key = f"{r['site']}_{day:%Y%m%d}_{r['zone']}_{r['transect']}_swath"
        if key not in targets:
            continue
        ob = targets[key]
        require(
            ob["locality"] == r["site"]
            and r["method"] == ob["samplingProtocol"]
            and ob["scientificName"] == "Macrocystis pyrifera",
            "Survey identity mismatch",
        )
        depth = None if r["depth"] == "NA" else float(r["depth"])
        require(depth == ob.get("depth"), "Depth disagreement")
        if key not in grouped:
            station = [
                s
                for s in sites
                if all(s[k] == r[k] for k in ("campus", "method", "survey_year", "site"))
            ]
            require(
                len(station) == 1
                and float(station[0]["latitude"]) == ob["decimalLatitude"]
                and float(station[0]["longitude"]) == ob["decimalLongitude"],
                "Unmatched station",
            )
            grouped[key] = dict(
                event=key,
                field=day.isoformat(),
                indexed=ob["eventDate"],
                site=r["site"],
                zone=r["zone"],
                transect=r["transect"],
                depth=depth,
                error=ob.get("coordinateUncertaintyInMeters"),
                occurrence=ob["occurrenceID"],
                obis=ob["id"],
                method=r["method"],
                bins=[],
            )
        count, size = int(r["count"]), int(r["size"])
        require(count >= 0 and size >= 0, "Negative count")
        grouped[key]["bins"].append([size, count])
    require(grouped.keys() == targets.keys(), "Unmatched event")
    return sorted(grouped.values(), key=lambda x: x["field"]), seen


def polar(lat, lon):
    # NSIDC north grid, Hughes 1980 ellipsoid, true scale at 70 degrees.
    a = 6378273
    e = math.sqrt(1 - (1 - 1 / 298.279411123064) ** 2)

    def t(phi):
        s = e * math.sin(phi)
        return math.tan(math.pi / 4 - phi / 2) / ((1 - s) / (1 + s)) ** (e / 2)

    phi, lam = math.radians(70), math.radians(lon + 45)
    rho = (
        a * math.cos(phi) / math.sqrt(1 - (e * math.sin(phi)) ** 2) * t(math.radians(lat)) / t(phi)
    )
    return rho * math.sin(lam), -rho * math.cos(lam)


def ice_value(value, deviation, flags):
    require(0 <= flags <= 255, "Invalid QA byte")
    if flags & 16 or value is None:
        return None, None
    require(0 <= value <= 1 and (deviation is None or 0 <= deviation <= 1), "Invalid ice fraction")
    return round(100 * value), None if deviation is None else round(100 * deviation, 2)


def season(folder):
    from netCDF4 import Dataset
    import numpy as np

    x, y = polar(73, -65)
    months = []
    for i, name in enumerate(MONTHS, 1):
        with Dataset(folder / name) as d:
            crs = d["crs"]
            require(
                d.product_version == "v06r00"
                and crs.standard_parallel == 70
                and crs.straight_vertical_longitude_from_pole == -45
                and crs.semi_major_axis == 6378273
                and d.time_coverage_start.startswith(f"2025-{i:02}-01"),
                "Unexpected month or projection",
            )
            u, v = int(np.argmin(abs(d["x"][:] - x))), int(np.argmin(abs(d["y"][:] - y)))
            require(
                (u, v) == (128, 303)
                and abs(x - d["x"][u]) <= 12500
                and abs(y - d["y"][v]) <= 12500,
                "Outside registered cell",
            )
            key = "cdr_seaice_conc_monthly"
            require(
                d[key].units == "1"
                and list(d[key + "_qa_flag"].flag_masks) == [1, 2, 4, 8, 16, 32, 64, 128],
                "Unexpected units or flags",
            )
            flag = int(d[key + "_qa_flag"][0, v, u])

            def read(k):
                value = d[k][0, v, u]
                return None if np.ma.is_masked(value) else float(value)

            percent, sd = ice_value(read(key), read(key + "_stdev"), flag)
            months.append(dict(date=d.time_coverage_start[:7], percent=percent, sd=sd, flags=flag))
    return months


def grid(text, key, n=48):
    lines = text.splitlines()
    for axis, start in (("lon", -141.1), ("lat", 12.9)):
        i = lines.index(f"{key}.{axis}[{n}]")
        coords = list(map(float, lines[i + 1].split(",")))
        require(
            len(coords) == n
            and all(abs(v - start - (j + 0.5) / 240) < 1e-8 for j, v in enumerate(coords)),
            "Unregistered GEBCO axis",
        )
    result = []
    for line in lines:
        if line.startswith("["):
            index, *values = line.split(",")
            require(index == f"[{len(result)//n}]" and len(values) == n, "GEBCO order")
            result.extend(map(int, values))
    require(len(result) == n * n, "Incomplete grid")
    return result


def build(folder):
    def read(name):
        return json.loads((folder / name).read_bytes())

    kelp, total = reconcile(
        read("sample")["results"],
        rows(folder / "swath.7.csv"),
        list(rows(folder / "site_table.6.csv")),
        rows(folder / "taxon_table.7.csv"),
    )
    size = sum(len(r["bins"]) for r in kelp)
    require((total, size, len(kelp)) == (329195, 54, 5), "Survey totals changed")
    for q in ["obis", "beluga"]:
        require(read(q) == {"total": 0, "results": []}, "Recheck biological coverage")
    tracks = read("tracks")
    require(
        tracks["features"] == [] and not tracks.get("exceededTransferLimit"), "Recheck footprints"
    )
    elevation, tid = [grid((folder / k).read_text(), k) for k in ("elevation", "tid")]
    require(max(elevation) < 0 and set(tid) == {40, 44}, "Unexpected terrain")
    print("Swath input", total, "selected", size, "outside", total - size, "events", len(kelp))
    print("GEBCO paired cells", len(tid), "TID 40", tid.count(40), "TID 44", tid.count(44))
    return dict(
        synthetic=False,
        kelp=kelp,
        arctic=season(folder),
        abyss=dict(elevation=elevation, tid=tid, n=48),
        checked="2026-12-20",
        queries={k: URLS[k] for k in ("sample", "beluga", "obis", "tracks")},
    )


def fixture():
    item = dict(
        site="Practice",
        zone="MID",
        transect="1",
        indexed="2023-11-30",
        method="Exercise",
        occurrence="test",
        obis="test",
        error=250,
    )
    return dict(
        synthetic=True,
        checked="2026-01-01",
        queries={},
        kelp=[
            dict(item, event="mock-1", field="2001-08-16", depth=None, bins=[[4, 2], [5, 1]]),
            dict(item, event="mock-2", field="2019-06-28", depth=8.2, bins=[[8, 4]]),
        ],
        arctic=[
            dict(date="2025-01", percent=80, sd=4, flags=15),
            dict(date="2025-02", percent=0, sd=0, flags=64),
            dict(date="2025-03", percent=None, sd=None, flags=16),
        ],
        abyss=dict(elevation=[-5100, -4800, -4700, -4911], tid=[40, 44, 40, 40], n=2),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--fixture", action="store_true")
    parser.add_argument("--cache", type=Path, default=Path("data/regions"))
    args = parser.parse_args()
    if not args.fixture:
        verify(args.cache, args.offline)
    data = fixture() if args.fixture else build(args.cache)
    raw = json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    name = hashlib.sha256(raw).hexdigest() + ".json"
    out = Path("data") / ("test" if args.fixture else "public") / "regions"
    out.mkdir(exist_ok=True, parents=True)
    (out / name).write_bytes(raw)
    tmp = out / "latest.tmp"
    tmp.write_text(json.dumps(name))
    tmp.replace(out / "latest.json")
    print(name, len(raw), "bytes")
