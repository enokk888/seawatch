"""One-second vehicle profiles. Never publish raw navigation."""

import argparse
import csv
from datetime import datetime, timezone
from hashlib import sha256
import io
import json
from pathlib import Path
import zipfile
from . import footage as film, stetson

CACHE = Path("data/voyages")
BASE = "https://oer.hpc.msstate.edu/okeanos/ex1806/"
FILM = "42baed09559468c1b6221c9d7ff2de25dd141b7718344bba491b93b5996df087"


def profile(rows, atlantic, interval=(1529411024.747950, 1529440558.637497)):
    start = None
    samples = []
    for day, clock, unix, *fields in rows:
        t = datetime.strptime(day + " " + clock, "%m/%d/%Y %H:%M:%S.%f").replace(
            tzinfo=timezone.utc
        )
        film.require(t.timestamp() == float(unix), "Clock mismatch")
        if atlantic:
            # Report's in-water through out-water interval. Negative down in EX1806 and EX1811.
            if not interval[0] <= t.timestamp() <= interval[1]:
                continue
            depth, alt, _, _ = fields
            d = -float(depth)
        else:
            _, _, depth, alt = fields
            d = float(depth)
        a = None if alt.strip() in ("nan", "") else float(alt)
        film.require(0 < d <= 11000 and (a is None or 0 <= a <= 100), "Invalid measurement")
        if start is None:
            start = t
        film.require((t - start).total_seconds() == len(samples), "Discontinuous profile")
        samples.append([d, a])
    film.require(start is not None, "Empty profile")
    return dict(
        clips=[],
        start=start.isoformat(timespec="milliseconds").replace("+00:00", "Z"),
        samples=samples,
    )


def build(offline, out):
    CACHE.mkdir(parents=True, exist_ok=True)
    film.verify_rights(
        film.fetch("meta", film.META.replace("EX1605L1", "EX1806"), offline, cache=CACHE), b"EX1806"
    )
    film.fetch(
        "report.pdf",
        BASE + "EX1806_DIVE05_20180619_ROVDiveSummary_Final.pdf",
        offline,
        "f35d6a85f06949ab6610096ad79b61e20375f0412875641868f9c395b1fdc3dc",
        cache=CACHE,
    )
    anc = film.fetch(
        "anc.zip",
        BASE + "ex1806-DIVE05-ancillary-data.zip",
        offline,
        "31133a90f79997703477eedb58245270fa04c90e3029a228efcaa04cde37ccaf",
        cache=CACHE,
    )
    with zipfile.ZipFile(io.BytesIO(anc)) as z:
        rows = list(
            csv.reader(
                z.read("EX1806_DIVE05_20180619/EX1806_DIVE05_RovTrack1Hz.csv").decode().splitlines()
            )
        )[1:]
        atlantic = profile(rows, True)
        film.require(
            len(rows) == 30241 and len(atlantic["samples"]) == 29533, "Review Atlantic rows"
        )
    raw = (film.CACHE / "anc.zip").read_bytes()
    film.require(
        sha256(raw).hexdigest()
        == "d912e0ac61dfeb7880d71095b29848678d2df5ec164579186cd1f5391ffab715",
        "Run data:footage first",
    )
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        rows = csv.reader(
            z.read(f"{film.DIVE}/EX1605L1_DIVE11_RovTrack1Hz.csv").decode().splitlines()
        )
        next(rows)
        pacific = profile(rows, False)
        film.require(len(pacific["samples"]) == 36262, "Review Mariana rows")
    data = (Path("data/public/footage") / (FILM + ".json")).read_bytes()
    film.require(sha256(data).hexdigest() == FILM, "Unverified archive")
    for clip in json.loads(data)["items"]:
        offset = (
            datetime.fromisoformat(clip["start"].replace("Z", "+00:00"))
            - datetime.fromisoformat(pacific["start"].replace("Z", "+00:00"))
        ).total_seconds()
        i = int(offset)
        pacific["clips"].append(dict(i=i, preview=clip["preview"]))
        film.require(
            i == offset and i >= 0 and pacific["samples"][i : i + 30] == clip["samples"],
            "Clip mismatch",
        )
    atlantic["clips"].extend(stetson.build(BASE, CACHE, out.parent / "footage", offline, atlantic))
    return dict(synthetic=False, dives=[pacific, atlantic])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--fixture", action="store_true")
    args = parser.parse_args()
    out = Path("data") / ("test" if args.fixture else "public") / "voyages"
    out.mkdir(parents=True, exist_ok=True)
    data = (
        dict(
            synthetic=True,
            dives=[
                dict(
                    clips=[],
                    start="2000-01-01T00:00:00.000Z",
                    samples=[[min(i + 1, 1201 - i, n), None] for i in range(1201)],
                )
                for n in (480, 250)
            ],
        )
        if args.fixture
        else build(args.offline, out)
    )

    def serialize(payload):
        return json.dumps(payload, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()

    if not args.fixture:
        # Keep the original one-clip release addressable for pinned journal entries.
        pacific, atlantic = data["dives"]
        legacy = serialize(
            dict(synthetic=False, dives=[pacific, dict(atlantic, clips=atlantic["clips"][-1:])])
        )
        old = sha256(legacy).hexdigest() + ".json"
        film.require(
            old == "18d01eebe971e2e2824f390a2004a3c81181f6d001a9b20d6110a8512deb69ea.json",
            "Changed legacy film",
        )
        (out / old).write_bytes(legacy)
    raw = serialize(data)
    file = sha256(raw).hexdigest() + ".json"
    if not args.fixture:
        film.require(
            file == "fe0ef40860900a46dfd8ad9138a9eac213602fd0dd0c30bc8ffec2e5051a9d24.json",
            "Review profile or film changes before release",
        )
    (out / file).write_bytes(raw)
    tmp = out / "latest.tmp"
    tmp.write_text(json.dumps(file))
    tmp.replace(out / "latest.json")
    print(file)


if __name__ == "__main__":
    main()
