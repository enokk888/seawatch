"""Offline adapter for the reviewed WHOI East Pacific Rise Darwin Core archive."""
import argparse
import csv
from datetime import date
import hashlib
import io
import json
from pathlib import Path
from zipfile import ZipFile

SHA = "aed6e032d95e3ec3e8938c032e52f92758674db391ea0c10e719371aef33fb22"
URL = "https://ipt-obis.gbif.us/archive.do?r=whoi_epr_deepseavents_speciescounts"
PACKAGE = "248934a5-3a64-4374-a0ba-2065ef420504/v1.1"
TERMS = {
    "months": ("Total number of months since eruption", "months"),
    "zone": ("Deployment habitat zone (H=Hot, W=Warm, C=Cool)", "zone"),
    "temperature": ("recovery temperature", "Degrees Celsius"),
    "sampler": ("samplerID", "NA"),
    "habitat": ("habitat", "NA"),
}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def transform(events, measurements, occurrences):
    samples, identities, names = {}, set(), {}
    positives = 0
    for row in events:
        key = row["id"]
        require(key and key == row["eventID"] and key not in samples, "Invalid event key")
        date.fromisoformat(row["eventDate"])
        samples[key] = dict(
            id=key, recovered=row["eventDate"], locality=row["locality"],
            site=row["locality"].split("field ")[-1].removesuffix(" site"),
            lat=float(row["decimalLatitude"]), lon=float(row["decimalLongitude"]),
            uncertainty=int(row["coordinateUncertaintyInMeters"]),
            depth=[int(row[f"{bound}DepthInMeters"]) for bound in ("minimum", "maximum")],
            measurements={}, rows=[],
        )
    for row in measurements:
        event = samples.get(row["id"])
        require(event, "Orphan measurement")
        key = next((k for k, term in TERMS.items() if term == (
            row["measurementType"], row["measurementUnit"])), None)
        require(key and key not in event["measurements"], "Unknown or duplicate measurement")
        when = row["measurementDeterminedDate"]
        date.fromisoformat(when)
        require(when < event["recovered"] if key == "zone" else when == event["recovered"],
                "Measurement date conflict")
        event["measurements"][key] = dict(row)
    for row in occurrences:
        key, oid = row["id"], row["occurrenceID"]
        event = samples.get(key)
        require(event and row["eventID"] == key and row["eventDate"] == event["recovered"],
                "Orphan occurrence or conflicting date")
        require(oid.startswith(key + "_") and oid not in identities, "Invalid occurrence ID")
        identities.add(oid)
        code = oid[len(key) + 1:]
        identity = (row["scientificName"], row["scientificNameID"])
        require(names.setdefault(code, identity) == identity, "Inconsistent identification")
        count = int(row["individualCount"])
        require(count >= 0 and row["occurrenceStatus"] == ("present" if count else "absent")
                and row["basisOfRecord"] == "PreservedSpecimen", "Inconsistent specimen count")
        positives += int(count > 0)
        event["rows"].append(dict(id=oid, code=code, name=identity[0], taxon=identity[1],
                                  count=count, status=row["occurrenceStatus"]))
    for event in samples.values():
        m = event["measurements"]
        require(m.keys() == TERMS.keys() and len(event["rows"]) == len(names), "Incomplete sample")
        event["deployed"] = m["zone"]["measurementDeterminedDate"]
        event["zone"] = m["zone"]["measurementValue"]
        temp = m["temperature"]["measurementValue"]
        event["temperature"] = None if temp == "nd" else float(temp)
        event["sampler"] = m["sampler"]["measurementValue"]
        event["months"] = m["months"]["measurementValue"]
        event["method"] = "Block" if event["months"] == "Pre" else "Sandwich"
    totals = dict(events=len(samples), measurements=len(measurements), rows=len(identities),
                  present=positives, absent=len(identities)-positives,
                  names=len({v[0] for v in names.values()}), categories=len(names),
                  missing=sum(s["temperature"] is None for s in samples.values()))
    return dict(events=sorted(samples.values(), key=lambda s: (s["recovered"], s["id"])),
                totals=totals, basis="PreservedSpecimen")


def reviewed(raw):
    require(hashlib.sha256(raw).hexdigest() == SHA, "Unreviewed vent archive. No release written.")
    with ZipFile(io.BytesIO(raw)) as archive:
        def read(name):
            return list(csv.DictReader(archive.read(name + ".txt").decode().splitlines(), delimiter="\t"))
        events = read("event")
        data = transform(events, read("extendedmeasurementorfact"), read("occurrence"))
    require(data["totals"] == dict(events=52, measurements=260, rows=3536, present=851,
            absent=2685, names=66, categories=68, missing=5), "Vent reconciliation failed")
    return dict(**data, synthetic=False, dataset=events[0]["datasetID"], package=PACKAGE,
                archive=URL, sha=SHA, reviewedAt="2026-12-20T15:11:09Z",
                credit="Mullineaux L, Mills S, Beaulieu S (2021) · WHOI · USGS v1.1 · CC BY 4.0")


def fixture():
    events, measurements, occurrences = [], [], []
    for i, temp in enumerate(("nd", "10", "0")):
        key, when = f"practice-{i}", f"200{i}-05-15"
        events.append(dict(id=key, eventID=key, eventDate=when, locality="Demo field Practice site",
                           decimalLatitude="1", decimalLongitude="2", minimumDepthInMeters="2500",
                           maximumDepthInMeters="2510", coordinateUncertaintyInMeters="50"))
        for k, value in dict(months="Pre" if not i else "22", zone="H", temperature=temp,
                             sampler=str(i), habitat="vent").items():
            title, unit = TERMS[k]
            measurements.append(dict(id=key, measurementType=title, measurementUnit=unit,
                                     measurementValue=value, measurementDeterminedDate=(
                                         f"200{i}-01-01" if k == "zone" else when)))
        for code, count in (("tubes", [1, 2, 0][i]), ("group_a", 0), ("group_b", 4)):
            occurrences.append(dict(id=key, eventID=key, eventDate=when, occurrenceID=f"{key}_{code}",
                                    scientificName="Practice tubes" if code == "tubes" else "Practice group",
                                    scientificNameID="demo-" + code.split("_")[0], individualCount=str(count),
                                    occurrenceStatus="present" if count else "absent", basisOfRecord="PreservedSpecimen"))
    return events, measurements, occurrences


def publish(data, root):
    root.mkdir(exist_ok=True, parents=True)
    raw = json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    name = hashlib.sha256(raw).hexdigest() + ".json"
    (root / name).write_bytes(raw)
    tmp = root / "latest.tmp"
    tmp.write_text(json.dumps(name))
    tmp.replace(root / "latest.json")
    print(name, data["totals"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--fixture", action="store_true")
    parser.add_argument("--archive", type=Path, default=Path("data/vent/recheck.zip"))
    args = parser.parse_args()
    if args.fixture:
        publish(dict(**transform(*fixture()), synthetic=True, credit="Synthetic exercise", dataset="practice"),
                Path("data/test/vents"))
    else:
        publish(reviewed(args.archive.read_bytes()), Path("data/public/vents"))
