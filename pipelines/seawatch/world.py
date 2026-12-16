"""Build the global overview from registered GEBCO samples and IHO-IOC names."""
import gzip
import hashlib
import json
import struct

from .__main__ import BASE, SOURCES

SERVICE = ("https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/"
           "Undersea_Features/FeatureServer")
HASHES = {
    "world-elevation.txt": "335cd8ef2535566858e6e9ccfdcadce575ee031cc9cb433db425154e76ac02c7",
    "world-tid.txt": "1ee9e4a915e441cfaffcfe0a33a451e8be97a61f8ec16de2593c810575c4806f",
    "places-0-0.json": "03b8ae939105fdacc2f9a2f2262d6cf968a80960a58774d3fcdeb062867fa81c",
    "places-0-2000.json": "59e428af9b628e4e8cf7d0facb36af1e7bd6f0124ebfc8d32a9fecb1b67b9b13",
    "places-1-0.json": "1c424e662e6c42b5165cca1ee36d6d1428b71d68fbc6eac4c9d5664cfa7495e5",
    "places-2-0.json": "72333abb5fd7fada2b69ad2452ccab8ade65541490117c52ace71acca10b7ea9",
}
# Independent single-cell CEDA requests, indexed south to north.
PROBES = [(0, 0, 2849, 70), (719, 1439, -4215, 41), (359, 719, -4950, 40),
          (500, 1011, 2258, 0), (282, 32, -5594, 44)]


def registered(text, key, width=1440, height=720):
    lines = text.splitlines()
    for axis, n, start in [("lat", height, -90), ("lon", width, -180)]:
        k = lines.index(f"{key}.{axis}[{n}]")
        coords = list(map(float, lines[k + 1].split(",")))
        if len(coords) != n or any(not abs(v - start - (30.5 + 60*i)/240) < 1e-8
                                   for i, v in enumerate(coords)):
            raise ValueError("Unexpected global sample registration")
    values = []
    for line in lines:
        if line.startswith("["):
            index, *row = line.split(",")
            if index != f"[{len(values)//width}]" or len(row) != width:
                raise ValueError("Global grid shape or order changed")
            values.extend(map(int, row))
    if len(values) != width * height:
        raise ValueError("Incomplete world grid")
    return values


def names(fetch):
    places = {}
    count = 0
    for layer, kind in enumerate(("points", "paths", "rings")):
        offset = 0
        while True:
            url = (f"{SERVICE}/{layer}/query?where=1%3D1&outFields=NAME,TYPE,FEATURE_ID,OBJECTID"
                   f"&outSR=4326&geometryPrecision=5&maxAllowableOffset=0.01&orderByFields=OBJECTID"
                   f"&resultOffset={offset}&resultRecordCount=2000&f=json")
            data = json.loads(fetch(f"places-{layer}-{offset}.json", url))
            if data["spatialReference"]["wkid"] != 4326:
                raise ValueError("Unexpected gazetteer CRS")
            for feature in data["features"]:
                a = feature["attributes"]
                points = feature["geometry"][kind]
                if layer:
                    points = max(points, key=len)
                # A representative source vertex, never a calculated deepest point.
                lon, lat = points[len(points)//2]
                key = a["FEATURE_ID"]
                label = f"{a['NAME']} {a['TYPE']}"
                if key in places and places[key]["name"] != label:
                    raise ValueError("Conflicting feature names")
                places.setdefault(key, dict(id=key, name=label, lon=lon, lat=lat))
                count += 1
            if not data.get("exceededTransferLimit"):
                break
            offset += 2000
    print("Gazetteer geometries", count, "features", len(places), "additional geometries", count-len(places))
    return sorted(places.values(), key=lambda p: p["name"])


def build(get, write, encode, validate):
    def fetch(name, url):
        raw = get(name, url).read_bytes()
        if hashlib.sha256(raw).hexdigest() != HASHES[name]:
            raise ValueError(f"{name} changed. Review source revision and reconcile before updating.")
        return raw

    def grid(key):
        url = f"{BASE}{SOURCES[key][0]}.ascii?{key}[30:60:43199][30:60:86399]"
        return registered(fetch(f"world-{key}.txt", url).decode(), key)

    heights, codes = grid("elevation"), grid("tid")
    for y, x, h, code in PROBES:
        if (heights[y*1440+x], codes[y*1440+x]) != (h, code):
            raise ValueError("GEBCO native probe mismatch")
    if min(heights) < -12000 or max(heights) > 9000 or max(codes) > 99:
        raise ValueError("Check missing values before publishing terrain")
    raw = struct.pack(f"<{len(heights)}h", *heights) + bytes(codes)
    places = names(fetch)
    validate(places, "places")
    print("Registered GEBCO samples", len(heights), "range", min(heights), max(heights))
    return dict(grid=write(gzip.compress(raw, mtime=0)), places=write(gzip.compress(encode(places), mtime=0)))
