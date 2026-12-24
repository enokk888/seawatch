"""Bundle the locally verified Vite build, leaving caches and raw files behind."""
import gzip
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile

DIST = Path("apps/web/dist")
OUT = Path("output/seawatch-preview.zip")


def bundle():
    files = {DIST / "notebook-worker.js", DIST / "index.html", *DIST.joinpath("assets").glob("*")}

    def read(path):
        files.add(path)
        return json.loads(path.read_bytes())

    def checked(folder, name, compressed=False):
        if not re.fullmatch(r"[a-f0-9]{64}\.(bin|json|jpg|png|wav|webm)", name):
            raise ValueError(f"Unexpected asset name {name}")
        path = folder / name
        payload = path.read_bytes()
        if compressed:
            payload = gzip.decompress(payload)
        if hashlib.sha256(payload).hexdigest() != path.stem:
            raise ValueError(f"Bad digest {name}")
        files.add(path)
        return path

    latest = read(DIST / "latest.json")
    if latest["synthetic"]:
        raise ValueError("Build the real preview first")
    checked(DIST, latest["revision"] + ".bin", True)
    for path in DIST.glob("*.bin"):
        checked(DIST, path.name, True)

    voyages = DIST / "voyages"
    profiles = read(checked(voyages, read(voyages / "latest.json")))
    if profiles["synthetic"]:
        raise ValueError("Check NOAA profiles")

    footage = DIST / "footage"
    checked(voyages, "18d01eebe971e2e2824f390a2004a3c81181f6d001a9b20d6110a8512deb69ea.json")
    baja = read(checked(voyages, "1d30935c9395346e88ddad0501cd1906eeba8e834d92cbd4d8e6f8b24c97e147.json"))
    if len(baja["clips"]) != 3:
        raise ValueError("Incomplete Vega Baja sequence")
    clips = profiles["dives"][1]["clips"]
    if len(clips) != 3:
        raise ValueError("Incomplete Atlantic sequence")
    for atlantic in clips + baja["clips"]:
        checked(footage, atlantic["file"])
        checked(footage, atlantic["preview"])
        for reference in atlantic["references"]:
            checked(footage, reference["image"])
    films = read(checked(footage, read(footage / "latest.json")))
    if films["synthetic"] or films["license"] != "CC0-1.0":
        raise ValueError("Check NOAA footage and rights")
    for item in films["items"]:
        checked(footage, item["file"])
        checked(footage, item["preview"])

    tracks = DIST / "tracks"
    if read(checked(tracks, read(tracks / "latest.json")))["synthetic"]:
        raise ValueError("Build the real tag release")

    regions = DIST / "regions"
    if read(checked(regions, read(regions / "latest.json")))["synthetic"]:
        raise ValueError("Build the real regional release")

    reef = DIST / "reef"
    if read(checked(reef, read(reef / "latest.json")))["synthetic"]:
        raise ValueError("Build the real reef release")

    vents = DIST / "vents"
    study = read(checked(vents, read(vents / "latest.json")))
    if study["synthetic"]:
        raise ValueError("Build the real vent release")
    dive = DIST / "dive"
    water = read(dive / "latest.json")
    checked(dive, water + ".json")
    life = DIST / "life"
    guide = read(checked(life, read(life / "latest.json")["file"]))
    checked(life, guide["grids"])
    for name in guide["world"].values():
        checked(life, name)
    for name in guide["regions"].values():
        checked(life, name)
    for name in guide["images"].values():
        checked(life, name)

    sound = DIST / "sound"
    index = read(checked(sound, read(sound / "latest.json")["file"]))
    if index["synthetic"]:
        raise ValueError("Build the real sound release")
    checked(sound, index["coast"])
    for station in index["stations"]:
        if station["clip"]:
            checked(sound, station["clip"]["wav"])
            checked(sound, station["clip"]["spectrum"])

    OUT.parent.mkdir(exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    with ZipFile(tmp, "w", ZIP_DEFLATED) as archive:
        for path in sorted(files):
            archive.write(path, path.relative_to(DIST))
    tmp.replace(OUT)
    print(OUT, len(files), "files", OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    bundle()
