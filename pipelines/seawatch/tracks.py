"""Review historical Argos fixes without filling the intervals between them."""

import argparse
import csv
from datetime import datetime
import hashlib
import json
import math
from pathlib import Path
import subprocess

BASE = "https://zenodo.org/api/records/7045906"
CSV = "Herr_etal_2022_FinEphant_all_locations.csv"
FILES = {
    CSV: "5caac6923f1e9c513ae83adf6dd51872421345e4f9c2f53026887cd86f38d7b4",
    "README_Herr_etal_2022_FinEphant_locations.txt": "52e8dfe371dc16829f1a4842fa075a3f4cff35832580a5fb45a088b62e2a44ae",
}
TAGS = ["198905", "198915", "198909", "198904"]


def fetch(cache, offline):
    cache.mkdir(parents=True, exist_ok=True)

    def get(url):
        return subprocess.check_output(["curl", "-fsSL", "--max-time", "90", url])

    meta = cache / "fin"
    record = json.loads(meta.read_bytes() if offline else get(BASE))
    d = record["metadata"]
    if (
        d["license"]["id"] != "cc-zero"
        or d["access_right"] != "open"
        or d["doi"] != "10.5061/dryad.4qrfj6qcg"
        or set(f["key"] for f in record["files"]) != set(FILES)
    ):
        raise ValueError("Check archive access and rights")
    for name, pin in FILES.items():
        path = cache / name
        raw = path.read_bytes() if offline else get(f"{BASE}/files/{name}/content")
        if hashlib.sha256(raw).hexdigest() != pin:
            raise ValueError("Review changed input " + name)
        if not offline:
            path.write_bytes(raw)
    if not offline:
        meta.write_text(json.dumps(record))


def distance(a, b):
    _, _, y, x = a
    _, _, v, u = b
    p, q = math.radians(y), math.radians(v)
    h = (
        math.sin((p - q) / 2) ** 2
        + math.cos(p) * math.cos(q) * math.sin(math.radians(x - u) / 2) ** 2
    )
    return 12742 * math.asin(math.sqrt(h))


def select(rows, tags):
    groups = {k: {} for k in tags}
    total = low = 0
    for total, row in enumerate(rows, 1):
        tag = row["Ptt"]
        t = datetime.strptime(row["Date"], "%d.%m.%y %H:%M")
        y, x = float(row["Latitude"]), float(row["Longitude"])
        c = row["Quality"]
        if (
            tag not in groups
            or row["Type"] != "Argos"
            or row["Instr"] != "Mk10"
            or not -90 <= y <= 90
            or not -180 <= x <= 180
            or c not in list("AB0123")
            or not datetime(2021, 3, 28) <= t < datetime(2021, 5, 2)
        ):
            raise ValueError("Unreviewed deployment or fix")
        if c in ("A", "B", "0"):
            low += 1
            continue
        if not -64 <= y <= -45 or not -86 <= x <= -50:
            raise ValueError("Check study bounds")
        key = t.date(), t.hour // 6
        bucket = groups[tag]
        fix = (int(c), t, y, x)
        if key not in bucket or (-fix[0], t) < (-bucket[key][0], bucket[key][1]):
            bucket[key] = fix
    result = []
    for tag, bins in groups.items():
        points = []
        previous = None
        for key in sorted(bins):
            current = bins[key]
            c, t, y, x = current
            if previous:
                hours = (t - previous[1]).total_seconds() / 3600
                if hours <= 0 or distance(previous, current) > 25 * hours:
                    raise ValueError("Review implausible displacement")
            points.append(
                dict(
                    date=t.isoformat(timespec="minutes"),
                    quality=c,
                    lat=round(y, 1),
                    lon=round(x, 1),
                )
            )
            previous = current
        if not points:
            raise ValueError("Missing tag")
        result.append(dict(tag=tag, points=points))
    n = sum(len(g["points"]) for g in result)
    return result, (total, low, total - low - n, n)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--fixture", action="store_true")
    args = parser.parse_args()
    if args.fixture:
        tracks = [
            dict(
                tag="Practice",
                points=[
                    dict(date="2021-04-" + day, quality=2, lat=y, lon=x)
                    for day, y, x in [
                        ("01T02:00", -61, -55),
                        ("01T08:00", -60.7, -55.4),
                        ("02T10:00", -59, -57),
                    ]
                ],
            )
        ]
    else:
        cache = Path("data/tag")
        fetch(cache, args.offline)
        with (cache / CSV).open(encoding="utf-8-sig", newline="") as stream:
            tracks, counts = select(csv.DictReader(stream, delimiter=";"), TAGS)
        print("Rows / excluded classes / same window / selected", counts)
        if counts != (1324, 934, 294, 96):
            raise ValueError("Review totals")
    raw = json.dumps(
        dict(tracks=tracks, synthetic=args.fixture), sort_keys=True, separators=(",", ":")
    ).encode()
    file = hashlib.sha256(raw).hexdigest() + ".json"
    out = Path("data") / ("test" if args.fixture else "public") / "tracks"
    out.mkdir(exist_ok=True, parents=True)
    (out / file).write_bytes(raw)
    temp = out / "latest.tmp"
    temp.write_text(json.dumps(file))
    temp.replace(out / "latest.json")
    print(file)


if __name__ == "__main__":
    main()
