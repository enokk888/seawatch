"""Content verification shared by the Life importer and isolated provider audit."""
import gzip
import hashlib
import json
import re


def encode(data):
    return json.dumps(
        data, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(",", ":")
    ).encode()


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
                rowsSha=digest(encode(rows)), creditsSha=digest(encode(sources)),
                taxaSha=digest(encode(cards)))


def life_signature(folder, filename=None):
    manifest = json.loads(asset(folder, filename or read(folder / "latest.json")["file"]))
    for name in manifest["images"].values():
        asset(folder, name)
    world = manifest["world"]
    grid = asset(folder, world["grid"], True)
    places = json.loads(asset(folder, world["places"], True))
    require(len(grid) == 1440 * 720 * 3 and len(places) == 5358, "Unexpected world size")
    result = {"images": manifest["images"], "places": digest(encode(places)),
              "grid": digest(grid)}
    grids = json.loads(asset(folder, manifest["grids"], True))
    result["observations"] = {key: digest(encode(sorted(g["cells"])))
                              for key, g in grids.items()}
    for key, total in [("lion", 5502), ("monterey", 80550)]:
        region = json.loads(asset(folder, manifest["regions"][key], True))
        result[key] = region_signature(region, total)
    return result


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
