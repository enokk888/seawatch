"""Small licensed ONC listening selections. No token, live stream or animal labels."""
import csv
import hashlib
import io
import json
import struct
import subprocess
import wave
import zlib
from datetime import datetime, timedelta, timezone
from pathlib import Path

from .life import asset, encode, validate

CACHE = Path("data/sound")
OUT = Path("data/public/sound")
REV = "0abd944798351c1e251dd4c37c25e5c86ee13d71"
BASE = f"https://huggingface.co/datasets/DORI-SRKW/DORI-ONC/resolve/{REV}/"
MAP = ("https://wms.gebco.net/mapserv?service=WMS&version=1.1.1&format=image/jpeg&request=GetMap"
       "&layers=GEBCO_LATEST&styles=&srs=EPSG:4326&bbox=-128,47.65,-122.4,50&width=1600&height=1024")
RATE, SECONDS = 24000, 15
# Shortlist chosen by deployment and spectral variation, independent of species labels.
CLIPS = [
    ("folger", "8aa1dc24", "ICLISTENHF1266_20200309T181500.239Z.flac", 128000, 13,
     "fa8a264f66913992d591aeb5e8d22aa3d566a2d40aeea05e4364a5e0687c4674",
     "A persistent high band near 4.7 kHz with a shorter rise near 1 kHz around 11 seconds."),
    ("clayoquot", "6cfdfb5a", "ICLISTENHF1353_20170617T021050.000Z.flac", 64000, 192,
     "1b496db4020943d5ea3a82c12cb7e88792420ac67c43b61ecd307d3a4dbca41f",
     "Low rumble with short bursts of higher frequencies near 3, 6 and 11 seconds."),
    ("strait", "a86c7a96", "ICLISTENAF2548_20200308T161005.000Z.flac", 32000, 74,
     "b27cd5eb153207caee0fb024223e1e6d11f243f361f23c28da97b0446d96ff96",
     "A steady broad wash of sound with a brighter pulse around 9 seconds."),
]


def fetch(name, url, digest=None):
    path = CACHE / name
    tmp = path.with_suffix(".part")
    if not path.exists():
        subprocess.run(["curl", "-fsSL", "--retry", "2", "--max-time", "180",
                        "--max-filesize", "120000000", url, "-o", str(tmp)], check=True)
    file = path if path.exists() else tmp
    if digest and hashlib.sha256(file.read_bytes()).hexdigest() != digest:
        raise ValueError(f"{name} changed. Review the source before rebuilding.")
    if file == tmp:
        tmp.replace(path)
    return path


def deployment(doi, key, device):
    data = json.loads(fetch(key + ".json", "https://api.datacite.org/dois/" + doi).read_bytes())
    a = data["data"]["attributes"]
    name, date = a["titles"][0]["title"].split(" Hydrophone Deployed ")
    pos = a["geoLocations"][0]["geoLocationPoint"]
    if (a["doi"] != doi or a["publisher"] != "Ocean Networks Canada Society" or
            device not in a["descriptions"][0]["description"]):
        raise ValueError("Check ONC instrument attribution")
    return dict(name=name, deployed=date, lat=float(pos["pointLatitude"]),
                lon=float(pos["pointLongitude"]), instrument=device, doi=doi)


def validate_frames(info, rate):
    stream, = info["streams"]
    if (stream["sample_rate"] != str(rate) or stream["time_base"] != f"1/{rate}" or
            stream["channels"] != 1 or stream["bits_per_raw_sample"] != "24"):
        raise ValueError("Unexpected FLAC format")
    cursor = 0
    for packet in info["packets"]:
        if packet["pts"] != cursor or packet["duration"] <= 0:
            raise ValueError("Discontinuous FLAC timestamps")
        cursor += packet["duration"]
    if cursor != 300 * rate:
        raise ValueError("Incomplete ONC recording")


def spectrogram(pcm):
    import numpy as np
    # 512 samples, 10 ms hop. Centre each column on its display interval.
    x = pcm.astype(float) / 32768
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(x, 136), 512)[::240]
    power = np.abs(np.fft.rfft(frames * np.hanning(512), axis=1))
    db = 20 * np.log10(np.maximum(power / power.max(), 1e-5))
    stops = [-80, -60, -45, -30, -15, 0]
    colors = [(4, 17, 32), (14, 35, 75), (46, 70, 145),
              (19, 170, 179), (112, 235, 203), (255, 216, 119)]
    image = np.stack([np.interp(db.T[::-1], stops, c) for c in zip(*colors)], axis=2).astype("uint8")
    height, width, _ = image.shape

    def chunk(tag, body):
        return struct.pack(">I", len(body)) + tag + body + struct.pack(">I", zlib.crc32(tag + body))

    pixels = b"".join(b"\0" + row.tobytes() for row in image)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(pixels)) + chunk(b"IEND", b""))


def render(path, rate, offset):
    import numpy as np
    info = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "a:0",
        "-show_entries", "packet=pts,duration:stream=channels,sample_rate,time_base,bits_per_raw_sample",
        "-of", "json", str(path)])
    validate_frames(json.loads(info), rate)
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-xerror", "-i", str(path),
        "-af", "highpass=f=25", "-ar", str(RATE), "-f", "f32le", "-"])
    values = np.frombuffer(raw, "<f4")
    if len(values) != RATE * 300 or not np.isfinite(values).all():
        raise ValueError("Decoder length mismatch")
    clip = values[offset*RATE:(offset+SECONDS)*RATE].copy()
    if len(clip) != RATE*SECONDS or not np.max(abs(clip), axis=0):
        raise ValueError("Silent or incomplete excerpt")
    clip[:240] *= np.linspace(0, 1, 240)
    clip[-240:] *= np.linspace(1, 0, 240)
    gain = 0.5 / np.max(abs(clip))
    pcm = np.rint(clip * gain * 32768).astype("<i2")
    if (pcm.reshape(-1, RATE//10) == 0).all(axis=1).any():
        raise ValueError("Review possible silent gap")
    wav = io.BytesIO()
    with wave.open(wav, "wb") as w:
        w.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        w.writeframes(pcm.tobytes())
    return dict(wav=asset(OUT, wav.getvalue(), "wav"), spectrum=asset(OUT, spectrogram(pcm), "png"),
                gainDb=round(float(20*np.log10(gain)), 2), rate=RATE, seconds=SECONDS)


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    index = fetch("DORI.csv", BASE + "DORI.csv",
                  "d0d264a9226bb4bac8c2419d6d58fc4a253947ef27fb5de8c1620bd5d50bdb39")
    with index.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    stations = []
    for slug, key, filename, rate, offset, sha, description in CLIPS:
        row, = [r for r in rows if r["filename"] == filename]
        doi = "10.34943/" + row["doi"].split("10.34943/")[1]
        if row["license"] != "CC BY 4.0" or not doi.startswith("10.34943/" + key):
            raise ValueError("Unverified clip rights or DOI")
        device, timestamp = filename.split("_")
        instrument = f"icListen {device[8:10]} Hydrophone {device[-4:]}"
        station = deployment(doi, key, instrument)
        start = datetime.strptime(timestamp, "%Y%m%dT%H%M%S.%fZ.flac").replace(tzinfo=timezone.utc)
        if (start.strftime("%Y-%m-%d %H:%M:%S") != row["date"] or
                station["deployed"] > row["date"] or
                any(abs(station[k]-float(row[k])) > 1e-5 for k in ("lat", "lon"))):
            raise ValueError("Deployment mismatch")
        url = BASE + f"train_{start.year}/" + filename
        derived = render(fetch(key + ".flac", url, sha), rate, offset)
        when = (start + timedelta(seconds=offset)).isoformat(timespec="milliseconds").replace("+00:00", "Z")
        clip = dict(**derived, start=when, offset=offset, original=filename, sourceRate=rate,
                    description=description, license=row["license"], source=url, sha256=sha)
        stations.append(dict(**station, id=slug, depth=float(row["depth"]), clip=clip))
        print(slug, when, instrument, derived["gainDb"], "dB")
    other = deployment("10.34943/f29986c9-d95e-42bf-9270-4529de53f41f", "f29986c9",
                       "icListen HF Hydrophone 1251")
    stations.append(dict(**other, id="barkley", depth=None, clip=None))
    coast = fetch("coast.jpg", MAP, "6497ae4cee262526889ab08f541ada7478bdc6bedb6e1ab2aca4085d4e7a6e64")
    release = dict(version=1, synthetic=False, coast=asset(OUT, coast.read_bytes(), "jpg"),
                   stations=stations, revision=REV)
    validate(release, "sound")
    name = asset(OUT, encode(release), "json")
    tmp = OUT / "latest.tmp"
    tmp.write_bytes(encode({"file": name}))
    tmp.replace(OUT / "latest.json")
    print(len(rows), "DORI rows;", len(CLIPS), "selected;", len(rows)-len(CLIPS), "outside selection;", name)


if __name__ == "__main__":
    main()
