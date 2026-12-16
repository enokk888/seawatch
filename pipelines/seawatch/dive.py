"""Small, pinned Lacaze-Duthiers water-column release."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import subprocess

CACHE = Path("data/dive")
ROOT = "https://data-argo.ifremer.fr/dac/coriolis/"
MODEL = "https://s3.waw3-1.cloudferro.com/mdl-arco-time-035/arco/MEDSEA_MULTIYEAR_PHY_006_004/cmems_mod_med_phy-temp_my_4.2km_P1D-m_202511/timeChunked.zarr"
CASTS = ["6901250_337", "6903019_187", "6901250_352"]
LEVELS = [
    140,
    135,
    131,
    127,
    123,
    117,
    111,
    105,
    99,
    95,
    91,
    87,
    83,
    79,
    75,
    71,
    63,
    55,
]


def fetch(name, url):
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / name
    if not path.exists():
        tmp = path.with_suffix(".part-" + name)
        subprocess.run(
            ["curl", "-fsSL", "--retry", "2", "--max-time", "120", url, "-o", str(tmp)], check=True
        )
        tmp.replace(path)
    return path.read_bytes()


def profile(key, get):
    import netCDF4 as nc
    import gsw
    import numpy as np

    name = f"D{key}.nc"
    url = ROOT + key.split("_")[0] + "/profiles/" + name
    with nc.Dataset(name, memory=get(name, url)) as d:
        if any(
            d[k][0] != q
            for k, q in [("DATA_MODE", b"D"), ("POSITION_QC", b"1"), ("JULD_QC", b"1")]
        ):
            raise ValueError(f"Bad profile QC {name}")
        lat, lon = float(d["LATITUDE"][0]), float(d["LONGITUDE"][0])
        stamp = nc.num2date(d["JULD"][0], d["JULD"].units).strftime(
            "%Y-%m-%dT%H:%M:%SZ"
        )

        def adjusted(k):
            field = k + "_ADJUSTED"
            values = d[field][0].astype(float).filled(np.nan)
            values[d[field + "_QC"][0].filled(b"9") != b"1"] = np.nan
            return values

        p, t, s = map(adjusted, ["PRES", "TEMP", "PSAL"])
        z = -gsw.z_from_p(p, lat)
        theta = gsw.pt0_from_t(gsw.SA_from_SP(s, p, lon, lat), t, p)
        rows = [
            [round(float(x), 5) if np.isfinite(x) else None for x in row]
            for row in zip(z, p, t, s, theta)
        ]
        print(
            name, len(rows), "levels,", sum(None not in row for row in rows), "complete"
        )
        return dict(key=key, time=stamp, lon=lon, lat=lat, levels=rows)


def real():
    import numpy as np
    from numcodecs import blosc

    pins = json.loads(Path(__file__).with_name("dive-hashes.json").read_text())
    sources = {}

    def get(name, url):
        buf = fetch(name, url)
        digest = sha256(buf).hexdigest()
        if digest != pins[name]:
            raise ValueError(f"Unexpected source bytes for {name}")
        sources[name] = dict(url=url, sha=digest)
        return buf

    casts = [profile(key, get) for key in CASTS]
    meta = json.loads(get("time.meta", MODEL + "/.zmetadata"))["metadata"]
    spec = meta["thetao/.zarray"]

    def decode(key, data):
        return np.frombuffer(
            blosc.decompress(data), dtype=meta[key + "/.zarray"]["dtype"]
        )

    def coord(k):
        return decode(k, get(k + ".bin", MODEL + "/" + k + "/0"))

    time = np.datetime64("1900-01-01") + coord("time").astype("timedelta64[m]")
    x, y = coord("longitude"), coord("latitude")
    ix = np.where((x >= 3) & (x <= 4))[0]
    iy = np.where((y >= 42.17) & (y <= 42.83))[0]
    depths = -coord("elevation")[LEVELS]

    def slice_at(task):
        i, k = task
        name = f"{i // 2}.{k}.0.0"
        a = decode("thetao", get(name, MODEL + "/thetao/" + name)).reshape(
            spec["chunks"]
        )[i % 2, 0]
        return [
            round(float(v), 5) if 1 <= v <= 40 else None for v in a[np.ix_(iy, ix)].flat
        ]

    days = []
    with ThreadPoolExecutor(4) as pool:
        for cast in casts:
            day = cast["time"][:10]
            (i,) = np.where(time == np.datetime64(day))[0]
            slices = list(pool.map(slice_at, [(i, k) for k in LEVELS]))
            print(
                day,
                len(slices),
                "slices,",
                sum(v is not None for layer in slices for v in layer),
                "wet cells",
            )
            days.append(dict(day=day, slices=slices))
    if set(pins) != set(sources):
        raise ValueError("Incomplete source inventory")
    return dict(
        casts=casts,
        x=x[ix].tolist(),
        y=y[iy].tolist(),
        depths=depths.tolist(),
        days=days,
        sources=sources,
    )


def fixture():
    return dict(
        casts=[
            dict(
                key="0000000_001",
                lon=3.45,
                lat=42.5,
                time="2022-04-02T06:00:00Z",
                levels=[
                    [5, 5, 16, 38, 15.99],
                    [30, 30, None, 38.2, None],
                    [100, 101, 13, 38.5, 12.99],
                ],
            )
        ],
        x=[3.25, 3.75],
        y=[42.35, 42.65],
        depths=[5, 100],
        days=[
            dict(
                day="2022-04-02", slices=[[15, 14, 16, None], [None, None, None, None]]
            ),
            dict(day="2022-04-03", slices=[[14, 13, 14, 15], [11, 12, 13, 14]]),
        ],
        sources={},
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--fixture", action="store_true")
    demo = parser.parse_args().fixture
    payload = fixture() if demo else real()
    buf = json.dumps(
        dict(version=1, synthetic=demo, **payload),
        allow_nan=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode()
    subprocess.run(
        ["node", "--experimental-strip-types", "tools/validate-dive.ts"],
        input=buf,
        check=True,
    )
    out = Path("data/test" if demo else "data/public") / "dive"
    out.mkdir(parents=True, exist_ok=True)
    rev = sha256(buf).hexdigest()
    (out / f"{rev}.json").write_bytes(buf)
    tmp = out / "latest.tmp"
    tmp.write_text(json.dumps(rev))
    tmp.replace(out / "latest.json")
    print(rev, len(buf), "bytes")
