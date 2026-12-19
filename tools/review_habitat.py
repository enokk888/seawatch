"""Compare WMS display pixels with a verified release. No habitat inference."""
import argparse
import gzip
import json
from pathlib import Path
import struct
import subprocess

from tools.audit_sources import asset, digest, read
from pipelines.seawatch.life import EXTENTS

SIZE = (1500, 900)


def decode(raw):
    if (not raw.startswith(b"\x89PNG\r\n\x1a\n") or len(raw) < 24
            or struct.unpack(">II", raw[16:24]) != SIZE):
        raise ValueError("Expected 1500 by 900 PNG from the Gulf of Lion WMS request")
    data = subprocess.run(
        ["ffmpeg", "-v", "error", "-f", "image2pipe", "-c:v", "png", "-i", "-",
         "-frames:v", "1", "-pix_fmt", "rgba", "-f", "rawvideo", "-"],
        input=raw, stdout=subprocess.PIPE, check=True,
    ).stdout
    if len(data) != SIZE[0] * SIZE[1] * 4:
        raise ValueError("Incomplete RGBA image")
    return data


def compare(before, after, groups, size=SIZE):
    w, h = size
    if len(before) != len(after) or len(before) != w*h*4:
        raise ValueError("Mismatched pixels")
    west, south, east, north = EXTENTS["lion"]
    changed = {i//4 for i in range(0, len(before), 4) if before[i:i+4] != after[i:i+4]}
    result = dict(changedPixels=len(changed), totalPixels=w*h,
                  alphaChanges=sum(before[i*4+3] != after[i*4+3] for i in changed))
    for key, rows in groups.items():
        total = hits = 0
        for row in rows:
            x, y = row["lon"], row["lat"]
            if west <= x < east and south < y <= north:
                total += 1
                col = min(w-1, int(w*(x-west)/(east-west)))
                line = min(h-1, int(h*(north-y)/(north-south)))
                hits += (line*w+col) in changed
        result[key] = dict(rowsInside=total, changedAtPoint=hits)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", type=Path, nargs="+")
    args = parser.parse_args()
    root = Path("data/public")
    folder = root / "life"
    manifest = json.loads(asset(folder, read(folder / "latest.json")["file"]))
    name = manifest["images"]["habitat"]
    original = decode(asset(folder, name))
    region = json.loads(asset(folder, manifest["regions"]["lion"], True))
    revision = read(root / "latest.json")["revision"]
    raw = gzip.decompress((root / (revision+".bin")).read_bytes())
    if digest(raw) != revision:
        raise ValueError("Damaged canyon snapshot")
    groups = {"OBIS": region["rows"], "SEANOE": json.loads(raw)["rows"]}
    for path in args.images:
        candidate = path.read_bytes()
        stats = compare(original, decode(candidate), groups)
        print(json.dumps(dict(baseline=name, candidate=digest(candidate), **stats)))


if __name__ == "__main__":
    main()
