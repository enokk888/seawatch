"""OBIS worldwide occurrence grids. Counts are separate from regional records."""
import hashlib
import json

TAXA = (135209, 126484, 140271, 127064, 126963, 145794, 109921)
STEP = 360 / 256


def cells(data):
    if data["type"] != "FeatureCollection" or not data["features"]:
        raise ValueError("Missing OBIS grid")
    seen = set()
    result = []
    for f in data["features"]:
        geometry = f["geometry"]
        n = f["properties"]["n"]
        x, y = geometry["coordinates"][0][0]
        col, row = (x + 180) / STEP, (y + 90) / STEP
        ring = [[x, y], [x + STEP, y], [x + STEP, y + STEP], [x, y + STEP], [x, y]]
        if (f["type"] != "Feature" or geometry["type"] != "Polygon"
                or geometry["coordinates"] != [ring]
                or type(n) is not int or n <= 0 or (x, y) in seen
                or not col.is_integer() or not row.is_integer()
                or not 0 <= col < 256 or not 0 <= row < 128):
            raise ValueError("Invalid or duplicate OBIS cell")
        seen.add((x, y))
        result.append([int(col), int(row), n])
    return sorted(result, key=lambda cell: -cell[2])


def build(get):
    result = {}
    for taxon in TAXA:
        url = f"https://api.obis.org/v3/occurrence/grid/3?taxonid={taxon}"
        raw = get(f"atlas-grid3-{taxon}.json", url).read_bytes()
        rows = cells(json.loads(raw))
        print(taxon, len(rows), "OBIS cells", sum(r[2] for r in rows), "records")
        result[str(taxon)] = {"raw": hashlib.sha256(raw).hexdigest(), "cells": rows}
    return result
