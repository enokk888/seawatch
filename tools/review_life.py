"""Report differences between a staged Life manifest and the retained release."""
import argparse
import gzip
import json
from pathlib import Path

from pipelines.seawatch.release import (
    asset, differences, digest, life_signature, read, require,
)
from tools.review_habitat import compare, decode


def grid_changes(before, after):
    def index(grid):
        result = {}
        for x, y, count in grid["cells"]:
            require((x, y) not in result and type(count) is int and count > 0,
                    "Duplicate cell or invalid record count")
            result[x, y] = count
        return result

    changes = {}
    for key in sorted(before.keys() | after.keys()):
        if key not in before or key not in after:
            changes[key] = {"series": "added" if key in after else "removed"}
            continue
        a, b = index(before[key]), index(after[key])
        if a != b:
            changes[key] = dict(
                beforeRecords=sum(a.values()), afterRecords=sum(b.values()),
                beforeCells=len(a), afterCells=len(b),
                added=len(b.keys()-a.keys()), removed=len(a.keys()-b.keys()),
                changed=sum(a[k] != b[k] for k in a.keys() & b.keys()),
            )
    return changes


def review(root, candidate):
    local = root / "life"
    current = read(local / "latest.json")["file"]
    signatures = [life_signature(local, current),
                  life_signature(candidate.parent, candidate.name)]
    baseline = read(Path("docs/source-baseline.json"))["life"]
    a = json.loads(asset(local, current))
    b = json.loads(asset(candidate.parent, candidate.name))
    grids = [json.loads(asset(folder, manifest["grids"], True))
             for folder, manifest in [(local, a), (candidate.parent, b)]]
    result = dict(current=current, candidate=candidate.name,
                  currentVsBaseline=differences(baseline, signatures[0], "life"),
                  candidateVsBaseline=differences(baseline, signatures[1], "life"),
                  changed=differences(*signatures, "life"),
                  observations=grid_changes(*grids))
    if a["images"]["habitat"] != b["images"]["habitat"]:
        revision = read(root / "latest.json")["revision"]
        survey = gzip.decompress((root / (revision+".bin")).read_bytes())
        require(digest(survey) == revision, "Damaged canyon snapshot")
        region = json.loads(asset(local, a["regions"]["lion"], True))
        result["habitat"] = compare(
            decode(asset(local, a["images"]["habitat"])),
            decode(asset(candidate.parent, b["images"]["habitat"])),
            {"OBIS": region["rows"], "SEANOE": json.loads(survey)["rows"]},
        )
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="Path to hashed Life manifest")
    args = parser.parse_args()
    print(json.dumps(review(Path("data/public"), args.candidate), indent=2))
