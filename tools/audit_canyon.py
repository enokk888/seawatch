"""Reproduce the planning baseline from the original SEANOE CSV, offline."""
import csv
import hashlib
import io
import json
from collections import Counter
from pathlib import Path
import sys


def audit(path):
    raw = Path(path).read_bytes()
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8"), newline=""), delimiter=";")
    rows = list(reader)
    buckets = Counter()
    for r in rows:
        if r["CWC"] == "1":
            buckets["target_flag"] += 1
        elif r["CWC"] == "0" and r["CORAL_FISH"] == "absence":
            buckets["explicit_absence"] += 1
        else:
            buckets["review"] += 1

    def extent(key):
        values = [float(r[key]) for r in rows if r[key]]
        return [min(values), max(values)]

    return {
        "doi": "10.17882/105454",
        "sha256": hashlib.sha256(raw).hexdigest(),
        "columns": reader.fieldnames,
        "rows": len(rows),
        "extra_identical_rows": len(rows) - len(set(tuple(r.values()) for r in rows)),
        "cruise_rows": Counter(r["CRUISE"] for r in rows),
        "distinct_dive_labels": len({r["DIVE"] for r in rows}),
        "longitude": extent("LONGITUDE"),
        "latitude": extent("LATITUDE"),
        "raw_depth": extent("DEPTH"),
        "missing_depth": sum(not r["DEPTH"] for r in rows),
        "missing_time": sum(not r["HEURE"] for r in rows),
        "provisional_row_buckets": buckets,
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: python3 tools/audit_canyon.py PATH_TO_CSV")
    result = audit(sys.argv[1])
    print(json.dumps(result, indent=2, sort_keys=True))
    baseline = Path(__file__).resolve().parents[1] / "docs" / "canyon-baseline.json"
    if result != json.loads(baseline.read_text()):
        raise SystemExit("Source differs from planning baseline. Review before ingest.")
