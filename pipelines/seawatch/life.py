"""Reproducible, bounded regional extracts. No browser calls to upstream services."""

import argparse
import csv
import gzip
import hashlib
import json
import math
import re
import subprocess
import tempfile
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode

from .release import differences, digest, encode, life_signature, read

CACHE = Path("data/life")
LOCK = read(Path(__file__).with_name("life-hashes.json"))
MONTEREY_SHA = LOCK["monterey.csv"]
OFFLINE = None
MONTEREY_CSV = None
OBIS = "https://api.obis.org/v3/"
WORMS = "https://www.marinespecies.org/rest/"
WMS = "https://ows.emodnet-seabedhabitats.eu/geoserver/emodnet_view/wms"
NOAA = "https://www.ncei.noaa.gov/erddap/tabledap/deep_sea_corals.csv"
MED = [
    140605,
    145794,
    135209,
    1245747,
    127064,
    126963,
    126484,
    100808,
    126303,
    141444,
    140271,
    145079,
    144438,
    145094,
    494795,
    109921,
    145385,
    149241,
    137111,
    137091,
]
BAY = [
    724715,
    128531,
    1392940,
    1608731,
    1608733,
    128517,
    128504,
    128524,
    285860,
    171980,
    944595,
    290947,
    1245747,
    759744,
    724231,
    286222,
    171636,
    134106,
    134391,
    135159,
]
ALIASES = [135161, 509342]
WINDOW = "POLYGON ((3.05 42.25,3.8 42.25,3.8 42.75,3.05 42.75,3.05 42.25))"
FIELDS = (
    "id,dataset_id,scientificName,originalScientificName,aphiaID,occurrenceID,"
    "decimalLongitude,decimalLatitude,eventID,eventDate,date_year,minimumDepthInMeters,"
    "maximumDepthInMeters,depth,absence,occurrenceStatus,dropped,flags,coordinateUncertaintyInMeters,basisOfRecord"
)


def get(name, url):
    if not re.fullmatch(r"[a-zA-Z0-9_.-]+", name) or name in (".", ".."):
        raise ValueError("Invalid cache key")
    if OFFLINE is not None:
        return verified_input(OFFLINE, name)
    if name == "monterey.csv" and MONTEREY_CSV:
        return verify_monterey(MONTEREY_CSV)
    path = CACHE / name
    if path.exists():
        return verify_monterey(path) if name == "monterey.csv" else path
    # Failed downloads and changed NOAA releases must never poison the cache.
    with tempfile.TemporaryDirectory(dir=CACHE) as scratch:
        tmp = Path(scratch) / name
        response = subprocess.run(
            ["curl", "-q", "-gsSL", "--write-out", "%{http_code}", "--retry", "3",
             "--max-time", "150", url, "-o", str(tmp)],
            check=True, stdout=subprocess.PIPE,
        )
        if response.stdout != b"200":
            hint = (" Supply a verified --monterey-csv or use --offline with a complete snapshot."
                    if name == "monterey.csv" else "")
            raise ValueError(f"{name}: unexpected HTTP status {response.stdout!r}.{hint}")
        if name == "monterey.csv":
            verify_monterey(tmp)
        if name.endswith(".json"):
            json.loads(tmp.read_bytes())
        if name.endswith(".png") and not tmp.read_bytes().startswith(b"\x89PNG"):
            raise ValueError(f"{name}: WMS did not return a PNG")
        tmp.replace(path)
    return path


def verify_monterey(path):
    if digest(path.read_bytes()) != MONTEREY_SHA:
        raise ValueError("Check NOAA 20260416-1 release and Monterey extract checksum")
    return path


def verified_input(folder, name):
    path = folder / name
    if name not in LOCK or not path.is_file() or digest(path.read_bytes()) != LOCK[name]:
        raise ValueError(f"Offline Life input missing or changed: {name}")
    return path


def api(name, url):
    return json.loads(get(name + ".json", url).read_bytes())


def occurrences():
    after, total, found = "-1", None, {}
    while True:
        params = {
            "geometry": WINDOW,
            "size": 1000,
            "taxonid": ",".join(map(str, MED)),
            "fields": FIELDS,
            "after": after,
        }
        page = api("occ-" + after, OBIS + "occurrence?" + urlencode(params))
        if total is None:
            total = page["total"]
        if total != page["total"]:
            raise ValueError("OBIS total changed during import")
        for r in page["results"]:
            if r["id"] in found:
                raise ValueError("Repeated OBIS cursor or record")
            found[r["id"]] = r
        if len(found) == total:
            return list(found.values())
        if not page["results"] or len(found) > total:
            raise ValueError("Incomplete OBIS pagination")
        after = page["results"][-1]["id"]


def taxonomy():
    ids = list(dict.fromkeys(MED + BAY + ALIASES))
    records = api(
        "taxonomy",
        WORMS + "AphiaRecordsByAphiaIDs?" + urlencode({"aphiaids[]": ids}, doseq=True),
    )
    return {r["AphiaID"]: r for r in records if r}


def datasets(records):
    return {
        key: api("dataset-" + key, OBIS + "dataset/" + key)["results"][0]
        for key in sorted({r["dataset_id"] for r in records})
    }


def monterey():
    query = (
        "?CatalogNumber,ScientificName,AphiaID,TaxonRank,latitude,longitude,ObservationDate,"
        "DepthInMeters,Family,Class,EventID,DatasetID,LocationAccuracy,Citation,DatabaseVersion,Phylum,RecordType"
        "&latitude%3E=36.55&latitude%3C=36.85&longitude%3E=-122.3&longitude%3C=-121.85"
    )
    path = get("monterey.csv", NOAA + query)
    with path.open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream)
        next(reader)
        count = 0
        for row in reader:
            count += 1
            yield row
        if count != 80550:
            raise ValueError("Review NOAA 20260416-1 row count before publishing")


HABITAT = "eusm2025_msfd_full"
CONFIDENCE = "eusm2025_msfd_bbht_and_eunis2019_conf"
EXTENTS = {
    "basin": [-10, 34, 18, 50],
    "gulf": [1.5, 41.3, 5.5, 43.7],
    "lion": [3, 42.2, 4, 42.8],
    "monterey": [-122.5, 36.4, -121.65, 37],
    "world": [-180, -90, 180, 90],
}
BASE = "https://wms.gebco.net/mapserv"
COMMON = {
    140605: "Common octopus",
    145794: "Neptune grass",
    135209: "Cold-water coral",
    1245747: "Cold-water coral",
    127064: "Salema",
    126963: "Mediterranean rainbow wrasse",
    126484: "European hake",
    100808: "Snakelocks anemone",
    126303: "Mediterranean moray",
    141444: "Common cuttlefish",
    140271: "European squid",
    145079: "Green alga",
    144438: "Red alga",
    145094: "Green alga",
    494795: "Green alga",
    109921: "Sea sparkle",
    145385: "Brown alga",
    149241: "Diatom",
    137111: "Common bottlenose dolphin",
    137091: "Fin whale",
}


def asset(out, content, extension):
    sha = hashlib.sha256(content).hexdigest()
    filename = sha + "." + extension
    # Readers of a retained manifest must never see a partially written asset.
    with tempfile.TemporaryDirectory(dir=out) as scratch:
        tmp = Path(scratch) / filename
        tmp.write_bytes(content)
        tmp.replace(out / filename)
    return filename


def images(out):
    def layer(filename, name, key, w, h, transparent=False):
        fmt = "jpeg" if filename.endswith(".jpg") else "png"
        service = WMS if name.startswith("eusm") else BASE
        box = ",".join(map(str, EXTENTS[key]))
        url = (
            f"{service}?service=WMS&version=1.1.1&format=image/{fmt}&request=GetMap"
            f"&layers={name}&styles=&srs=EPSG:4326&bbox={box}&width={w}&height={h}"
        )
        data = get(
            filename, url + ("&transparent=true" if transparent else "")
        ).read_bytes()
        if fmt == "jpeg" and not data.startswith(b"\xff\xd8"):
            raise ValueError("Invalid world map")
        return asset(out, data, filename.split(".")[-1])

    legend = get(
        HABITAT + "-key.png",
        f"{WMS}?service=WMS&version=1.1.1&format=image/png&request=GetLegendGraphic&layer={HABITAT}",
    )
    return {
        "basin": layer("basin.jpg", "GEBCO_LATEST", "basin", 2800, 1600),
        "gulf": layer("gulf.jpg", "GEBCO_LATEST", "gulf", 1200, 720),
        "world": layer("world.jpg", "GEBCO_LATEST", "world", 2880, 1440),
        "origins": layer("tidworld.png", "GEBCO_LATEST_TID", "world", 2880, 1440, True),
        "lion": layer("med.png", "GEBCO_LATEST", "lion", 1500, 900),
        "monterey": layer("west.png", "GEBCO_LATEST", "monterey", 1000, 680),
        "habitat": layer(HABITAT + ".png", HABITAT, "lion", 1500, 900, True),
        "confidence": layer(CONFIDENCE + ".png", CONFIDENCE, "lion", 1500, 900, True),
        "legend": asset(out, legend.read_bytes(), "png"),
    }


def exact_taxon(taxa, aphia):
    match = taxa.get(aphia)
    if not match:
        return None
    target = taxa.get(match["valid_AphiaID"])
    if not target or target["status"] != "accepted" or target["rank"] != "Species":
        return None
    return target


def taxon_card(taxa, i):
    t = exact_taxon(taxa, i)
    if not t:
        raise ValueError(f"Unresolved AphiaID {i}")
    sponge = t["phylum"] == "Porifera"
    group = (
        "Sponges"
        if sponge
        else "Plants & algae"
        if t["kingdom"] == "Plantae" or i == 145385
        else "Plankton"
        if t["kingdom"] == "Chromista"
        else "Corals"
        if i in BAY or i == 135209
        else "Animals"
    )
    return {
        "id": i,
        "name": t["scientificname"],
        "label": COMMON.get(i, "Sponge" if sponge else "Coral"),
        "group": group,
        "family": t["family"] or "",
        "clade": t["class"] or "",
        "authority": t["authority"] or "",
        "citation": t["citation"],
        "aliases": [
            x["scientificname"]
            for x in taxa.values()
            if x["valid_AphiaID"] == i and x["AphiaID"] != i
        ],
    }


def reusable(terms):
    words = " ".join((terms or "").lower().split())
    return bool(
        re.fullmatch(
            r"this work is (licensed under a|released under the) creative commons attribution \(cc[- ]by( 4\.0)?\) (4\.0 license|license|licence)",
            words,
        )
    )


def depth(value):
    if value in (None, "", "NaN", "NA"):
        return None
    v = float(value)
    return v if math.isfinite(v) and 0 <= v <= 11000 else None


def build_region(key, taxa):
    sources, rows, excluded, review = {}, [], Counter(), set()
    med = key == "lion"
    if med:
        records = occurrences()
        ds = datasets(records)
    else:
        records = monterey()
    for r in records:
        i = int(r["aphiaID"] if med else r["AphiaID"] or 0)
        if i not in (MED if med else BAY):
            excluded["outsideSelection"] += 1
            continue
        t = exact_taxon(taxa, i)
        if not t:
            review.add(i)
            excluded["unresolved"] += 1
            continue
        if med:
            sid = r["dataset_id"]
            d = ds[sid]
            if not reusable(d["intellectualrights"]):
                excluded["rights"] += 1
                continue
            if (
                r.get("absence") is not False
                or r.get("dropped") is not False
                or r.get("occurrenceStatus") == "absent"
            ):
                excluded["notPresence"] += 1
                continue
            sources[sid] = {
                "title": d["title"].strip(),
                "credit": d["citation"] or d["title"].strip(),
                "license": d["intellectualrights"],
                "url": "https://obis.org/dataset/" + sid,
            }
            lo = depth(r.get("minimumDepthInMeters", r.get("depth")))
            hi = depth(r.get("maximumDepthInMeters", r.get("depth")))
            row = {
                "id": r["id"],
                "original": r.get("occurrenceID") or r["id"],
                "source": sid,
                "lon": r["decimalLongitude"],
                "lat": r["decimalLatitude"],
                "date": r.get("eventDate") or "",
                "year": r.get("date_year"),
                "name": r.get("originalScientificName") or r["scientificName"],
                "lo": lo,
                "hi": hi,
                "event": r.get("eventID") or "",
                "method": r.get("basisOfRecord") or "",
                "accuracy": str(r["coordinateUncertaintyInMeters"]) + " m"
                if r.get("coordinateUncertaintyInMeters") is not None
                else "",
                "flags": r.get("flags") or [],
            }
        else:
            if r["TaxonRank"] != "species" or r["DatabaseVersion"] != "20260416-1":
                raise ValueError("Review updated NOAA release")
            sid = (
                r["DatasetID"]
                + "-"
                + hashlib.sha256(r["Citation"].encode()).hexdigest()[:10]
            )
            sources[sid] = {
                "title": r["DatasetID"],
                "credit": r["Citation"] or r["DatasetID"],
                "license": "NOAA Deep Sea Coral Research and Technology Program · 20260416-1",
                "url": "https://www.ncei.noaa.gov/erddap/info/deep_sea_corals/index.html",
            }
            date = r["ObservationDate"]
            row = {
                "id": r["CatalogNumber"],
                "original": r["CatalogNumber"],
                "source": sid,
                "lon": float(r["longitude"]),
                "lat": float(r["latitude"]),
                "date": date,
                "year": int(date[:4]) if date[:4].isdigit() else None,
                "name": r["ScientificName"],
                "lo": depth(r["DepthInMeters"]),
                "hi": depth(r["DepthInMeters"]),
                "event": r["EventID"],
                "method": r["RecordType"],
                "accuracy": r["LocationAccuracy"],
                "flags": [],
            }
        row["taxon"] = t["AphiaID"]
        west, south, east, north = EXTENTS[key]
        if not (west <= row["lon"] <= east and south <= row["lat"] <= north):
            raise ValueError(f"Outside {key} map extent")
        rows.append(row)
    if not rows or len({r["id"] for r in rows}) != len(rows):
        raise ValueError("Empty region or duplicate source keys")
    return {
        "rows": rows,
        "sources": sources,
        "taxa": [taxon_card(taxa, i) for i in sorted({r["taxon"] for r in rows})],
        "excluded": excluded,
        "review": sorted(review),
    }


def validate(data, kind):
    subprocess.run(
        ["node", "--experimental-strip-types", "tools/validate-life.ts", kind],
        input=encode(data),
        check=True,
    )


def promote(out, manifest, reviewed=None, *, baseline=None, stage_only=False):
    """Stage by content hash before moving the local pointer."""
    filename = asset(out, encode(manifest), "json")
    changes = differences(baseline, life_signature(out, filename), "life") if baseline is not None else []
    if changes:
        print("Review required:", *changes)
    if stage_only:
        (out / "staged.json").write_bytes(encode({"file": filename}))
        print("Staged Life snapshot", filename, "Latest unchanged.")
        return
    latest = out / "latest.json"
    if reviewed is not None and reviewed != filename:
        raise ValueError(f"Candidate differs from reviewed manifest. Staged {filename}")
    if latest.exists():
        previous = json.loads(latest.read_bytes())["file"]
        if not re.fullmatch(r"[a-f0-9]{64}\.json", previous):
            raise ValueError("Invalid Life pointer")
        raw = (out / previous).read_bytes()
        if hashlib.sha256(raw).hexdigest() != previous[:-5]:
            raise ValueError("Damaged previous Life manifest")
        prior = json.loads(raw)
        images = prior["images"]
        changed = sorted(k for k in images.keys() | manifest["images"].keys()
                         if images.get(k) != manifest["images"].get(k))
        if prior.get("grids") != manifest.get("grids"):
            changed.append("grids")
        if changed and reviewed is None:
            raise ValueError(f"Changed layers {changed}. Staged {filename}. "
                             "Latest unchanged. Review changes before using --reviewed.")
    if changes and reviewed is None:
        raise ValueError(f"Unreviewed Life differences: {', '.join(changes)}. "
                         f"Staged {filename}. Latest unchanged.")
    tmp = out / "latest.tmp"
    tmp.write_bytes(encode({"file": filename}))
    tmp.replace(latest)
    print("Life snapshot", filename)


def main(reviewed=None, stage_only=False):
    if OFFLINE is not None:
        print("Offline Life rebuild from pinned inputs", OFFLINE)
    else:
        CACHE.mkdir(exist_ok=True, parents=True)
        if MONTEREY_CSV:
            verify_monterey(MONTEREY_CSV)
            print("Explicit retained NOAA 20260416-1 CSV", MONTEREY_SHA)
    out = Path("data/public/life")
    out.mkdir(exist_ok=True, parents=True)
    if stage_only:
        (out / "staged.json").unlink(missing_ok=True)
    taxa = taxonomy()
    manifest = {"version": 1, "images": images(out), "regions": {}}
    for key in ("lion", "monterey"):
        region = build_region(key, taxa)
        validate(region, "region")
        print(
            key,
            len(region["rows"]),
            len(region["taxa"]),
            len(region["sources"]),
            region["excluded"],
        )
        manifest["regions"][key] = asset(
            out, gzip.compress(encode(region), mtime=0), "bin"
        )
    from . import atlas, world
    grids = atlas.build(get)
    validate(grids, "grids")
    manifest["grids"] = asset(out, gzip.compress(encode(grids), mtime=0), "bin")
    manifest["world"] = world.build(get, lambda raw: asset(out, raw, "bin"), encode, validate)
    validate(manifest, "manifest")
    baseline = read(Path("docs/source-baseline.json"))["life"]
    promote(out, manifest, reviewed, baseline=baseline, stage_only=stage_only)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--reviewed", help="Exact staged manifest filename after layer review")
    mode.add_argument("--stage-only", action="store_true", help="Never promote the candidate")
    inputs = parser.add_mutually_exclusive_group()
    inputs.add_argument("--offline", type=Path, help="Read only pinned files from this directory")
    inputs.add_argument("--monterey-csv", type=Path, help="Use this pinned NOAA file explicitly")
    args = parser.parse_args()
    OFFLINE, MONTEREY_CSV = args.offline, args.monterey_csv
    main(args.reviewed, args.stage_only)
