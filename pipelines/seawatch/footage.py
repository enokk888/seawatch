"""NOAA EX1605L1 Dive 11. Extract only the three reviewed ZIP entries."""

import argparse
import csv
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import io
import json
from pathlib import Path
import struct
import subprocess
import tempfile
import zipfile
import zlib

BASE = "https://oer.hpc.msstate.edu/okeanos/ex1605l1/"
META = "https://data.noaa.gov/waf/NOAA/NESDIS/ncei/oer/iso/xml/EX1605L1_COLLECTION.xml"
DIVE = "EX1605L1_DIVE11_20160501"
CACHE = Path("data/rov")
# ZIP byte offsets from the NOAA central directory. The digests cover the local
# ZIP headers and compressed data, then the original MOV independently.
CUTS = [
    (
        "97",
        "014549",
        "HYX_PIL_SMOKE_HL",
        0,
        3991722036,
        4025040976,
        "dc6666ba34178bf481c37db62ce56e3747cd417ce8cf81648dac902a116e81a0",
        "482b465dcdfc089a53ecbca7cd39898117808a2883d7b8439e4b24a058f2e265",
    ),
    (
        "63",
        "000950",
        "HYX_SHI_CRA_HL",
        130,
        2519783448,
        2580920323,
        "be4e66f67120a0eb1adb497c555aa98aa85e7730437ffb56b60127a650510491",
        "cab98f3ea3b8956cfdc4d81d37397288d1dd092e97875a09214849e6d7a9370b",
    ),
    (
        "82",
        "010440",
        "HYX_MAT_SHI_CRA_HL",
        225,
        3396013572,
        3456664780,
        "c4b8613044b0c4a397f5c3dfabda54a8f5c5ff8f73717034891282053665f810",
        "c223c936c17e23739687e4ad94f8bb8859c3e592184129d3f188b65d4608cc4f",
    ),
]


def require(ok, why):
    if not ok:
        raise ValueError(why)


def fetch(name, url, offline, pin=None, span=None, cache=CACHE):
    path = cache / name
    if offline:
        data = path.read_bytes()
    else:
        size = span[1] - span[0] + 1 if span else 6000000
        args = ["-r", f"{span[0]}-{span[1]}"] if span else []
        data = subprocess.check_output(
            [
                "curl",
                "-fsSL",
                "--retry",
                "2",
                "--max-filesize",
                str(size),
                "--max-time",
                "180",
                *args,
                url,
            ]
        )
    if pin:
        require(sha256(data).hexdigest() == pin, "Changed source " + name)
    if not offline:
        path.write_bytes(data)
    return data


def verify_rights(data, cruise=b"EX1605L1"):
    require(
        all(
            x in data
            for x in [
                cruise,
                b"NOAA Office of Ocean Exploration and Research",
                b"CC0-1.0",
                b"creativecommons.org/publicdomain/zero/1.0",
            ]
        ),
        "Review cruise identity and rights",
    )


def extract(data, name, pin, folder=DIVE + "/Compressed"):
    magic, _, _, method, _, _, crc, length, size, n, m = struct.unpack_from("<4s5H3I2H", data)
    require(
        magic == b"PK\x03\x04" and method == 8 and data[30 : 30 + n].decode() == f"{folder}/{name}",
        "Wrong archive member",
    )
    raw = zlib.decompress(data[30 + n + m : 30 + n + m + length], -15)
    require(
        len(raw) == size and zlib.crc32(raw) == crc and sha256(raw).hexdigest() == pin,
        "Corrupt archive member",
    )
    return raw


def track_rows(rows):
    track = {}
    for day, clock, unix, lat, lon, depth, alt in rows:
        t = datetime.strptime(day + " " + clock, "%m/%d/%Y %H:%M:%S.%f").replace(
            tzinfo=timezone.utc
        )
        require(
            t.timestamp() == float(unix) and not t.microsecond and t not in track,
            "Invalid vehicle time",
        )
        track[t] = float(lat), float(lon), float(depth), float(alt)
    return track


def window(track, start, seconds=30):
    result = []
    for i in range(seconds):
        t = start + timedelta(seconds=i)
        require(t in track, "Missing vehicle fix")
        lat, lon, depth, alt = track[t]
        require(16.95 < lat < 16.98 and 144.85 < lon < 144.89 and 3200 < depth < 3297, "Off site")
        # No raw navigation or animal locations in the browser release.
        result.append([depth, None if alt != alt else alt])
        require(alt != alt or 0 <= alt <= 100, "Invalid vehicle altitude")
    return result


def clock_check(timecode, start):
    clock, frame = timecode.split(";")
    stamp = datetime.strptime(clock, "%H:%M:%S")
    seconds = (stamp.hour * 60 + stamp.minute) * 60 + stamp.second + int(frame) / 30
    require(
        0 <= int(frame) < 30
        and abs(seconds - (start.hour * 3600 + start.minute * 60 + start.second)) < 1,
        "Camera clock mismatch",
    )


def probe(path):
    return json.loads(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-of", "json", "-show_streams", "-show_format", path]
        )
    )


def encode(src, offset, start, dest, check=clock_check, duration=30):
    v = probe(src)["streams"][0]
    require(
        (v["codec_name"], v["width"], v["height"], v["avg_frame_rate"])
        == ("h264", 640, 360, "30000/1001")
        and float(v["duration"]) >= offset + duration,
        "Unexpected original",
    )
    check(v["tags"].get("timecode"), start)
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-xerror",
            "-ss",
            str(offset),
            "-i",
            src,
            "-t",
            str(duration),
            "-map",
            "0:v:0",
            "-an",
            "-map_metadata",
            "-1",
            "-vf",
            "fps=30",
            "-c:v",
            "libvpx-vp9",
            "-b:v",
            "0",
            "-crf",
            "30",
            "-threads",
            "1",
            "-deadline",
            "good",
            "-cpu-used",
            "4",
            "-fflags",
            "+bitexact",
            "-flags:v",
            "+bitexact",
            "-y",
            dest,
        ],
        check=True,
    )
    p = probe(dest)
    (stream,) = p["streams"]
    require(
        stream["codec_name"] == "vp9"
        and float(p["format"]["duration"]) == duration
        and stream["avg_frame_rate"] == "30/1",
        "Invalid excerpt",
    )


def still(dest, out):
    frame = dest.with_suffix(".jpg")
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-ss",
            "16",
            "-i",
            dest,
            "-frames:v",
            "1",
            "-q:v",
            "3",
            "-threads",
            "1",
            "-fflags",
            "+bitexact",
            "-flags:v",
            "+bitexact",
            "-y",
            frame,
        ],
        check=True,
    )
    name = sha256(frame.read_bytes()).hexdigest() + ".jpg"
    frame.replace(out / name)
    return name


def build(out, offline):
    CACHE.mkdir(exist_ok=True, parents=True)
    verify_rights(fetch("meta", META, offline))
    fetch(
        "summary.pdf",
        BASE + "EX1605l1_Dive11_Summary_20160501_FINAL.pdf",
        offline,
        "7183be20591690204b2b73b707757db44be594117e099f3980204a26d6961ad7",
    )
    anc = fetch(
        "anc.zip",
        BASE + "ex1605l1-DIVE11-ancillary-data.zip",
        offline,
        "d912e0ac61dfeb7880d71095b29848678d2df5ec164579186cd1f5391ffab715",
    )
    with zipfile.ZipFile(io.BytesIO(anc)) as z:
        rows = csv.reader(z.read(f"{DIVE}/EX1605L1_DIVE11_RovTrack1Hz.csv").decode().splitlines())
        next(rows)
        track = track_rows(rows)
    require(len(track) == 36262, "Review vehicle row count")
    items = []
    for key, time, code, offset, a, b, entry, mov in CUTS:
        timestamp = "20160502T" + time + "Z"
        name = f"EX1605L1_VID_{timestamp}_ROVHD_{code}_Low.mov"
        start = datetime.strptime(timestamp, "%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc)
        moment = start + timedelta(seconds=offset)
        samples = window(track, moment)
        data = fetch(key + ".zipentry", BASE + "ex1605l1-DIVE11-videos.zip", offline, entry, (a, b))
        with tempfile.TemporaryDirectory(dir=CACHE) as folder:
            src = Path(folder) / name
            src.write_bytes(extract(data, name, mov))
            dest = Path(folder) / "cut.webm"
            encode(src, offset, start, dest)
            file = sha256(dest.read_bytes()).hexdigest() + ".webm"
            preview = still(dest, out)
            dest.replace(out / file)
        print(name, file, flush=True)
        items.append(
            dict(
                start=moment.strftime("%Y-%m-%dT%H:%M:%SZ"),
                name=name,
                offset=offset,
                samples=samples,
                file=file,
                preview=preview,
            )
        )
    print("Vehicle rows 36262 · 90 selected · 36172 outside")
    return dict(synthetic=False, license="CC0-1.0", items=items)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--fixture", action="store_true")
    args = parser.parse_args()
    out = Path("data") / ("test" if args.fixture else "public") / "footage"
    out.mkdir(exist_ok=True, parents=True)
    if args.fixture:
        data = dict(
            synthetic=True,
            license=None,
            items=[
                dict(
                    name=f"Practice {n}",
                    start=f"2000-01-01T0{n}:00:00Z",
                    offset=0,
                    samples=[[3100 + i, None if not i else 5] for i in range(30)],
                    file=None,
                    preview=None,
                )
                for n in range(3)
            ],
        )
    else:
        data = build(out, args.offline)
    raw = json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    file = sha256(raw).hexdigest() + ".json"
    if not args.fixture:
        require(
            file == "42baed09559468c1b6221c9d7ff2de25dd141b7718344bba491b93b5996df087.json",
            "Review changed encode and manifest before release",
        )
    (out / file).write_bytes(raw)
    tmp = out / "latest.tmp"
    tmp.write_text(json.dumps(file))
    tmp.replace(out / "latest.json")
    print(file)


if __name__ == "__main__":
    main()
