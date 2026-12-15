"""Build the small, offline Lacaze-Duthiers release with the Python standard library."""
import argparse
import csv
import gzip
import hashlib
import json
import math
import subprocess
from collections import Counter
from datetime import datetime
from pathlib import Path

from tools.audit_canyon import audit

BASE = "https://dap.ceda.ac.uk/thredds/dodsC/bodc/gebco/global/gebco_2026/"
SOURCES = {
    "elevation": ("ice_surface_elevation/netcdf/GEBCO_2026.nc",
                  "009b12cd735e7882793f7ff9e8b4933429edc441d166d54c82df37c41c3700c1"),
    "tid": ("type_identifier_grid/netcdf/gebco_2026_tid.nc",
            "7edcda8472917e319dcbe7ebf9aa459e05d3ef5820b9987ba618b7b3ffb034f6"),
}
CANYON = "https://www.seanoe.org/data/00943/105454/data/118191.csv"
CACHE = Path("data")


def fetch(name, url, sha):
    path = CACHE / name
    tmp = path.with_suffix(".part")
    if not path.exists():
        subprocess.run(["curl", "-gfSL", "--retry", "2", "--max-time", "90",
                        url, "-o", str(tmp)], check=True)
        if hashlib.sha256(tmp.read_bytes()).hexdigest() != sha:
            raise ValueError(f"{name} changed upstream. Check {tmp} before updating.")
        tmp.replace(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha:
        raise ValueError(f"Unexpected checksum for {name}")
    return path


def terrain():
    result = {}
    for key, (location, sha) in SOURCES.items():
        url = f"{BASE}{location}.ascii?{key}[31728:31871][43920:44159]"
        lines = fetch(key + ".txt", url, sha).read_text().splitlines()
        for axis, n, start in [("lat", 144, 42.2), ("lon", 240, 3)]:
            k = lines.index(f"{key}.{axis}[{n}]")
            coords = list(map(float, lines[k + 1].split(",")))
            if len(coords) != n or any(abs(v - start - (i + .5)/240) > 1e-8
                                       for i, v in enumerate(coords)):
                raise ValueError("Unexpected grid registration")
        rows = [list(map(int, line.split(",")[1:])) for line in lines if line.startswith("[")]
        if len(rows) != 144 or any(len(row) != 240 for row in rows):
            raise ValueError("Grid shape mismatch")
        result[key] = [v for row in reversed(rows) for v in row]
    return result


def survey(records):
    unique = {}
    for i, r in enumerate(records, 1):
        key = tuple(r.values())
        if key in unique:
            unique[key]["members"].append(i)
            continue
        a, b, c = (r[name] for name in ("MADREP", "LOPH", "CWC"))
        lon, lat = float(r["LONGITUDE"]), float(r["LATITUDE"])
        if (r["ELLIPSOIDE"].lower() != "wgs84" or not 3 <= lon < 4
                or not 42.2 <= lat < 42.8 or {a,b,c} - {"0","1"} or max(a,b) != c):
            raise ValueError(f"Unexpected source values in data row {i}")
        d = float(r["DEPTH"]) if r["DEPTH"] else None
        if d is not None and not -11000 <= d <= 0:
            raise ValueError(f"Check signed depth in row {i}")
        status = "positive" if c == "1" else "absence" if r["CORAL_FISH"] == "absence" else "review"
        unique[key] = dict(id=i, members=[i], lon=lon, lat=lat, cruise=r["CRUISE"],
                           dive=r["DIVE"], date=datetime.strptime(r["DATE"], "%d/%m/%Y").date().isoformat(),
                           depth=None if d is None else -d, method=r["ROV"], status=status,
                           flags=a+b, description=r["CORAL_FISH"])
    return list(unique.values())


def fixture():
    # Deliberately artificial wave surface for CI and disconnected development.
    rows = [dict(id=i, members=[i], lon=3.41+i*.003, lat=42.56-i*.004,
                 date="2021-07-17", cruise="Demo", dive=f"Fixture {i}", method="Demo",
                 flags="10" if i == 1 else "00", description="Synthetic",
                 status=status, depth=310 if i == 1 else None)
            for i, status in enumerate(["positive", "absence", "review"], 1)]
    return dict(rows=rows, tid=[17]*34560,
                elevation=[int(-300-100*math.sin(i/240)) for i in range(34560)])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--fixture", action="store_true")
    parser.add_argument("--csv", type=Path)
    parser.add_argument("--source", choices=["gebco", "seanoe"])
    args = parser.parse_args()
    CACHE.mkdir(exist_ok=True)
    pack = fixture() if args.fixture else {}
    if not args.fixture and args.source != "seanoe":
        pack.update(terrain())
    if not args.fixture and args.source != "gebco":
        baseline = json.loads(Path("docs/canyon-baseline.json").read_text())
        path = args.csv or fetch("canyon.csv", CANYON, baseline["sha256"])
        if audit(path) != baseline:
            raise ValueError("SEANOE baseline mismatch")
        with path.open(encoding="utf-8", newline="") as f:
            pack["rows"] = survey(csv.DictReader(f, delimiter=";"))
        counts = Counter(r["status"] for r in pack["rows"])
        print("Representatives", counts, "raw", sum(len(r["members"]) for r in pack["rows"]))
    if args.source:
        print("Validated", args.source)
        return
    out = CACHE / ("test" if args.fixture else "public")
    out.mkdir(exist_ok=True)
    raw = json.dumps(pack, separators=(",", ":"), allow_nan=False).encode()
    revision = hashlib.sha256(raw).hexdigest()
    (out / f"{revision}.bin").write_bytes(gzip.compress(raw, mtime=0))
    tmp = out / "latest.tmp"
    tmp.write_text(json.dumps(dict(version=1, revision=revision, synthetic=args.fixture)))
    tmp.replace(out / "latest.json")
    print("Release", revision)


if __name__ == "__main__":
    main()
