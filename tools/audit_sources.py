"""Opt-in live checks. Never refresh the application's release pointers."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from xml.etree import ElementTree

from pipelines.seawatch import dive, life

ROOT = Path(__file__).resolve().parents[1]
CHECKS = {
    "seanoe": "https://api.datacite.org/dois/10.17882/105454",
    "gebco": life.BASE + "?service=WMS&version=1.1.1&request=GetCapabilities",
    "emodnet": life.WMS + "?service=WMS&version=1.1.1&request=GetCapabilities",
    "argo": "https://data-argo.ifremer.fr/ar_index_global_prof.txt.gz",
    "copernicus": "https://stac.marine.copernicus.eu/metadata/MEDSEA_MULTIYEAR_PHY_006_004/cmems_mod_med_phy-temp_my_4.2km_P1D-m_202511/dataset.stac.json",
    "noaa": "https://www.ncei.noaa.gov/erddap/info/deep_sea_corals/index.json",
    "onc": "https://data.oceannetworks.ca/OpenAPI",
}
MODULES = {"pilot": "seawatch", "life": "seawatch.life",
           "dive": "seawatch.dive", "sound": "seawatch.sound"}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def digest(value):
    return hashlib.sha256(value).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def asset(folder, name, compressed=False):
    require(re.fullmatch(r"[a-f0-9]{64}\.(bin|json|jpg|png|wav)", name), "Bad filename")
    data = (folder / name).read_bytes()
    require(digest(data) == name[:64], f"Corrupt asset {name}")
    return gzip.decompress(data) if compressed else data


def region_signature(region, total):
    rows, sources, excluded = region["rows"], region["sources"], region["excluded"]
    require(len(rows) + sum(excluded.values()) == total, "Unreconciled rows")
    require(all(sources[r["source"]]["credit"].strip() for r in rows), "Missing credit")
    # Keep upstream citations intact. Ignore only the trailing access date for comparison.
    cards = [dict(t, citation=re.sub(r" on \d{4}-\d\d-\d\d$", "", t["citation"]))
             for t in region["taxa"]]
    return dict(raw=total, accepted=len(rows), excluded=excluded, sources=len(sources),
                rowsSha=digest(life.encode(rows)), creditsSha=digest(life.encode(sources)),
                taxaSha=digest(life.encode(cards)))


def life_signature(folder):
    manifest = json.loads(asset(folder, read(folder / "latest.json")["file"]))
    for name in manifest["images"].values():
        asset(folder, name)
    world = manifest["world"]
    grid = asset(folder, world["grid"], True)
    places = json.loads(asset(folder, world["places"], True))
    require(len(grid) == 1440 * 720 * 3 and len(places) == 5358, "Unexpected world size")
    result = {"images": manifest["images"], "places": digest(life.encode(places)),
              "grid": digest(grid)}
    grids = json.loads(asset(folder, manifest["grids"], True))
    result["observations"] = {key: digest(life.encode(sorted(g["cells"])))
                              for key, g in grids.items()}
    for key, total in [("lion", 5502), ("monterey", 80550)]:
        region = json.loads(asset(folder, manifest["regions"][key], True))
        result[key] = region_signature(region, total)
    return result


def pack_signature(data, key):
    folder = data / "public"
    if key != "pilot":
        folder /= key
    head = read(folder / "latest.json")
    if key == "pilot":
        raw = gzip.decompress((folder / (head["revision"] + ".bin")).read_bytes())
        require(digest(raw) == head["revision"] and not head["synthetic"], "Bad survey")
        return head["revision"]
    if key == "life":
        taxa = read(data / "life/taxonomy.json")
        names = {t["scientificname"]: t["valid_AphiaID"] for t in taxa if t}
        require(len(names) == 41 and all(names.get(n) == 1245747 for n in
                ("Lophelia pertusa", "Madrepora pertusa")), "Check WoRMS synonyms")
        return life_signature(folder)
    if key == "dive":
        payload = json.loads(asset(folder, head + ".json"))
        require(not payload["synthetic"] and len(payload["sources"]) == 62, "Bad water pack")
        return head
    sound = json.loads(asset(folder, head["file"]))
    asset(folder, sound["coast"])
    for station in sound["stations"]:
        if station["clip"]:
            for name in ["wav", "spectrum"]:
                asset(folder, station["clip"][name])
    return head["file"]


def check_catalog(key, path, report):
    if key == "ifremer":
        raw = path.read_bytes()
        require(raw.startswith(b"%PDF-") and digest(raw) == report["sha256"], "Report changed")
    elif key == "seanoe":
        a = read(path)["data"]["attributes"]
        require(a["doi"] == "10.17882/105454" and str(a["version"]) == "1"
                and any(r.get("rightsIdentifier") == "cc-by-4.0" for r in a["rightsList"]),
                "Check survey revision or terms")
    elif key in ("gebco", "emodnet"):
        tree = ElementTree.parse(path)
        names = (["GEBCO_LATEST", "GEBCO_LATEST_TID"] if key == "gebco"
                 else [life.HABITAT, life.CONFIDENCE])
        require(tree.getroot().get("version") == "1.1.1", "Unexpected WMS version")
        for name in names:
            require(any(layer.findtext("Name") == name and
                        (key != "gebco" or "GEBCO_2026" in layer.findtext("Abstract", ""))
                        for layer in tree.iter("Layer")), "Missing WMS layer " + name)
    elif key == "argo":
        expected = {f"coriolis/{k.split('_')[0]}/profiles/D{k}.nc".encode() for k in dive.CASTS}
        with gzip.open(path) as stream:
            for line in stream:
                expected.discard(line.split(b",", 1)[0])
        require(not expected, "Missing GDAC profiles")
    elif key == "copernicus":
        stac = read(path)
        variable = stac["properties"]["cube:variables"]["thetao"]
        require(stac["assets"]["timeChunked"]["href"] == dive.MODEL
                and variable["unit"] == "degrees_C"
                and variable["standardName"] == "sea_water_potential_temperature",
                "Changed model asset or variable")
    elif key == "noaa":
        rows = read(path)["table"]["rows"]
        require(any(r[2] == "license" and "redistributed for free" in r[4] for r in rows)
                and any(r[1] == "CatalogNumber" for r in rows), "Review NOAA terms or schema")
    elif key == "onc":
        require(b"OpenAPI: Ocean Networks Canada" in path.read_bytes(), "Missing API landing page")
    else:
        raise ValueError("Unknown catalog")


def rebuild(work, key):
    interpreter = (ROOT / "data/dive/env/bin/python" if key in ("dive", "sound")
                   else sys.executable)
    with (work / (key + ".log")).open("wb") as log:
        subprocess.run([interpreter, "-u", "-m", "pipelines." + MODULES[key]],
                       cwd=work, env=dict(os.environ, PYTHONPATH=str(ROOT)),
                       stdout=log, stderr=subprocess.STDOUT, check=True, timeout=1800)
    return pack_signature(work / "data", key)


def probe(work, key, url, report):
    path = work / key
    subprocess.run(["curl", "-q", "-fsSL", "--max-time", "180", "--retry", "2",
                    "--max-filesize", "120000000", "-o", path, url], check=True)
    check_catalog(key, path, report)
    return {"url": url, "sha256": digest(path.read_bytes())}


def differences(expected, observed, name):
    if isinstance(expected, dict) and isinstance(observed, dict):
        fields = []
        for key in sorted(expected.keys() | observed.keys()):
            child = f"{name}.{key}"
            if key not in expected or key not in observed:
                fields.append(child)
            else:
                fields.extend(differences(expected[key], observed[key], child))
        return fields
    return [] if expected == observed else [name]


def assess(checks, baseline):
    problems = False
    for key in [*MODULES, *CHECKS, "ifremer"]:
        result = checks.get(key, {})
        changes = []
        if "evidence" not in result:
            status = "failed"
        elif key in MODULES:
            changes = differences(baseline[key], result["evidence"], key)
            status = "review" if changes else "passed"
        else:
            status = result["status"]
        if result:
            result["status"] = status
            result["changes"] = changes
        problems |= status != "passed"
        print(key, status, *changes, result.get("reason", ""), flush=True)
    return int(problems)


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", type=Path, help="Compare a saved audit report offline")
    args = parser.parse_args()
    baseline = read(ROOT / "docs/source-baseline.json")
    if args.compare:
        audit = read(args.compare)
        print("Saved checks from", audit["started"], "No new downloads.")
        return assess(audit["checks"], baseline)
    report = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", "--input-type=module", "-e",
        'import {caladu} from "./packages/contracts/expedition.ts";console.log(JSON.stringify(caladu))'
    ], cwd=ROOT))
    parent = ROOT / "data/audits"
    parent.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.mkdtemp(dir=parent))
    print("Isolated audit", work, flush=True)
    for name in ("tools", "docs"):
        (work / name).symlink_to(ROOT / name, target_is_directory=True)
    results = {}
    audit = dict(started=datetime.now(timezone.utc).isoformat(), checks=results,
                 pending=["ONC authenticated API", "Ifremer footage rights and synchronization"])
    with ThreadPoolExecutor(4) as pool:
        tasks = {k: pool.submit(rebuild, work, k) for k in MODULES}
        tasks.update({k: pool.submit(probe, work, k, url, report)
                      for k, url in dict(CHECKS, ifremer=report["url"]).items()})
        labels = {task: key for key, task in tasks.items()}
        for task in as_completed(labels):
            key = labels[task]
            try:
                results[key] = dict(status="passed", evidence=task.result())
            except Exception as error:
                results[key] = dict(status="failed", reason=str(error))
            print("Checked", key, flush=True)
    status = assess(results, baseline)
    audit["finished"] = datetime.now(timezone.utc).isoformat()
    (work / "report.json").write_text(json.dumps(audit, indent=2) + "\n")
    return status


if __name__ == "__main__":
    sys.exit(run())
