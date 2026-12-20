"""Small Allen Coral Atlas map window with a separate WorldCover land screen."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

BOUNDS = (73.12, 5.17, 73.15, 5.20)
BASE = "https://allencoralatlas.org/geoserver/ows?service=wms&version=2.0.0&request=GetMap"
LAND = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N03E072_Map.tif"
HASHES = {
    "benthic": "d30bcc6f4de73fc3c0a3cf1f8b0b8499eeb7b6d94203caea201542dedbf08bed",
    "geomorphic": "bd0eedb4ba68cfe1fabdc0c12ce3a46a1bc28f0955d56c7193cee9b24ac0ff02",
    "land": "37cd6176c97b192c761295b31b87c262bcad300ba4aabff692d7025a64040a09",
}


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def canonical(raw):
    # GeoServer creates fresh feature IDs on each request. Preserve the raw response
    # locally and compare the complete feature multiset including all polygon holes.
    features = json.loads(raw)["features"]
    items = sorted(json.dumps([f["geometry"], f["properties"]], sort_keys=True) for f in features)
    return digest(json.dumps(items).encode()), [json.loads(item) for item in items]


def encode(values):
    runs = []
    for value in values:
        if runs and runs[-1] == value:
            runs[-2] += 1
        else:
            runs.extend([1, int(value)])
    return runs


def fetch(folder, key, offline):
    url = LAND if key == "land" else (
        f"{BASE}&layers=coral-atlas:{key}_data_verbose&crs=EPSG:4326&styles=polygon"
        "&bbox=73.120,5.170,73.150,5.200&width=512&height=512&format=geojson")
    path = folder / ("land.tif" if key == "land" else key + ".json")
    if not path.exists():
        if offline:
            raise ValueError(f"Missing cached input {path}")
        raw = subprocess.check_output(["curl", "-fsSL", "--max-time", "60", url])
    else:
        raw = path.read_bytes()
    signature, features = (digest(raw), []) if key == "land" else canonical(raw)
    if signature != HASHES[key]:
        raise ValueError(f"Unreviewed {key} input. Existing release unchanged.")
    if not path.exists():
        path.write_bytes(raw)
    print(key, "raw", digest(raw), "reviewed", signature)
    return path, features, url


def build(folder, offline):
    import rasterio
    from rasterio.features import rasterize
    from rasterio.transform import from_bounds
    from rasterio.windows import Window

    folder.mkdir(exist_ok=True, parents=True)
    size = 720
    result = dict(size=size, bounds=BOUNDS, synthetic=False, sources=[], hashes=HASHES)
    for key in ("benthic", "geomorphic"):
        _, features, url = fetch(folder, key, offline)
        result["sources"].append(url)
        labels = [p["class_name"] for _, p in features]
        cells = rasterize([(geometry, i + 1) for i, (geometry, _) in enumerate(features)],
                          out_shape=(size, size), transform=from_bounds(*BOUNDS, size, size),
                          skip_invalid=False)
        result[key] = dict(labels=labels, runs=encode(cells.flat))
        print(key, len(labels), "features,", len(set(cells.flat) - {0}), "represented by cell centres")
    path, _, url = fetch(folder, "land", offline)
    result["sources"].append(url)
    with rasterio.open(path) as src:
        window = Window(13440, 9600, 360, 360)
        if src.crs.to_epsg() != 4326 or any(abs(a-b) > 1e-8 for a, b in zip(
                src.window_bounds(window), BOUNDS)):
            raise ValueError("Unexpected WorldCover registration")
        land = src.read(1, window=window, out_shape=(size, size))
    if not set(land.flat) <= {10, 30, 50, 60, 80, 90}:
        raise ValueError("Unknown WorldCover class")
    result["land"] = encode(land.flat)
    return result


def fixture():
    # Deliberately include a conflict, dry land, wetland, a zone-only cell and a gap.
    return dict(synthetic=True, bounds=BOUNDS, size=4, sources=[],
                benthic=dict(labels=["Coral/Algae", "Sand"], runs=encode([1,1,2,0]*4)),
                geomorphic=dict(labels=["Reef Crest"], runs=encode([1,1,1,1]+[1,1,1,0]*2+[0]*4)),
                land=encode([10,80,80,80,80,80,80,60,80,80,80,90,80,80,80,80]))


def publish(data, parent):
    payload = json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    name = digest(payload) + ".json"
    out = Path("data") / parent / "reef"
    out.mkdir(exist_ok=True, parents=True)
    (out / name).write_bytes(payload)
    tmp = out / "latest.tmp"
    tmp.write_text(json.dumps(name))
    tmp.replace(out / "latest.json")
    print(name, len(payload), "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--fixture", action="store_true")
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--cache", type=Path, default=Path("data/reef/raw"))
    args = parser.parse_args()
    if args.fixture:
        publish(fixture(), "test")
    else:
        publish(build(args.cache, args.offline), "public")
