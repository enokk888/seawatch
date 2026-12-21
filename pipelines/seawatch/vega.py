"""NOAA Vega Baja, EX1811 Dive 11. Keep the release separate from Stetson Mesa."""

import argparse
import csv
from hashlib import sha256
import io
import json
from pathlib import Path
import zipfile

from . import footage as film, stetson
from .voyages import profile

BASE = "https://oer.hpc.msstate.edu/okeanos/ex1811/"
DIVE = "EX1811_DIVE11_20181111"
CACHE = Path("data/cinema")
INTERVAL = (1541938820.662907, 1541968876.206855)
SEQUENCE = [
    (
        "144000",
        220,
        30,
        (
            "v61",
            3555584270,
            3616636910,
            "2cd8c43f406e76402750091a3122a0df2c81b5a6c8b674c6cb8693bbb5770562",
            "3be5021955113f6d9c00acad3c993f8345a8d11c23d0632248ee46ff67a84e50",
        ),
        [
            (
                "144343",
                (
                    "i74",
                    18038516,
                    18509046,
                    "f8f84211025c0d371f4266041a8c78b687f2c6ece01b9cd8d8a503cfd8719c0a",
                    "d2f0299d38e09109f0d07188e5bc120d4cbf108e21c17e3b87c707b5554c1282",
                ),
            ),
            (
                "144407",
                (
                    "i75",
                    18509047,
                    19086154,
                    "0085eb099321de980eb045c99418d8fd3d28e4b9cd0692b61c575e19ee6eca7c",
                    "755f2cb29a5137649b2e1b8d72275dc15a2957e53537b69ca041edc177d14c7c",
                ),
            ),
        ],
    ),
    (
        "164500",
        150,
        30,
        (
            "v112",
            6615831790,
            6677597600,
            "0cb4faa0ff9b7159a863817cb652bb7fe008b962615d6bbaf93754105cc844cc",
            "6fc86339fd660aa9246dffedc7347bb73ce3b537617d34ff59867dc91af5dbcd",
        ),
        [
            (
                "164734",
                (
                    "i188",
                    73626789,
                    74054381,
                    "99334b4e5054bec4ba02ca7ab245df32eed1877e0e41513fe9a951486e23874f",
                    "27600fc734f037d42e1e7cca63c5dc707b12b4ec372d634ee170b700fae503a3",
                ),
            ),
            (
                "164758",
                (
                    "i189",
                    74054382,
                    74898996,
                    "f22f82aa6b426b5055388191455dca4ae2865c948e880e85e4e2448a07c412c4",
                    "ac6c5936086969052ea099f313a1b03675ff5ae0bef40910ad04cee608e00937",
                ),
            ),
        ],
    ),
    (
        "180000",
        40,
        30,
        (
            "v149",
            8587593958,
            8647648434,
            "9b63b4242d28de6314774909624d6e028f799028c9b1d378ae4fb63b614f0ce0",
            "16205395c743f37869022faf5e539f1f4349c64885086b5d9627b8f0635d5d75",
        ),
        [
            (
                "180044",
                (
                    "i261",
                    109134898,
                    109754383,
                    "48a1c33fb9af2f0b6837a6af0ec706c9d74ec8be182ccc92dc71e32fd9f0c414",
                    "b05921a9b2406897ee9c9277d81bceb6744820fca793e8479e0f5f77a3140413",
                ),
            ),
            (
                "180109",
                (
                    "i262",
                    109754384,
                    110622979,
                    "2225368ae6bbe265e135c0ae5f663fe19e17cbf9788da619ad87f65798cf0723",
                    "15aa594ce2a7f2ea9707eeb20c4a4e9f6eaa9ffff99b1bf0608ee25c5e9f92bd",
                ),
            ),
        ],
    ),
]


def build(offline):
    CACHE.mkdir(exist_ok=True, parents=True)
    film.verify_rights(
        film.fetch("meta", film.META.replace("EX1605L1", "EX1811"), offline, cache=CACHE), b"EX1811"
    )
    film.fetch(
        "report.pdf",
        BASE + DIVE + "_ROVDiveSummary_Final.pdf",
        offline,
        "8bfc26774bf6b577d2d175f872b0bd65c77019530e1a946fde275d56ce2b3aa6",
        cache=CACHE,
    )
    archive = film.fetch(
        "anc.zip",
        BASE + "ex1811-DIVE11-ancillary-data.zip",
        offline,
        "ba4920baa539139f77af8bbf5e6280795d9e964b5a59feb1fae86dc3bbe5564a",
        cache=CACHE,
    )
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        rows = list(
            csv.reader(z.read(f"{DIVE}/EX1811_DIVE11_RovTrack1Hz.csv").decode().splitlines())
        )[1:]
    data = profile(rows, True, INTERVAL)
    film.require(len(rows) == 30576 and len(data["samples"]) == 29983, "Review Vega Baja rows")
    out = Path("data/public/footage")
    out.mkdir(parents=True, exist_ok=True)
    data["clips"] = [
        stetson.excerpt(BASE, CACHE, out, offline, data, *spec, dive=DIVE, phase=292000)
        for spec in SEQUENCE
    ]
    return data


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true")
    data = build(parser.parse_args().offline)
    raw = json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    digest = sha256(raw).hexdigest()
    print(digest, flush=True)
    film.require(
        digest == "1d30935c9395346e88ddad0501cd1906eeba8e834d92cbd4d8e6f8b24c97e147",
        "Review Vega Baja inputs and encode",
    )
    out = Path("data/public/voyages")
    out.mkdir(parents=True, exist_ok=True)
    (out / (digest + ".json")).write_bytes(raw)


if __name__ == "__main__":
    main()
