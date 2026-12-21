"""EX1806. Verify two independent ROVHD stills against the source before encoding."""

from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
import subprocess
import tempfile
from . import footage as film

DIVE = "EX1806_DIVE05_20180619"
NAME = "EX1806_VID_20180619T153500Z_ROVHD_Low.mp4"
OFFSET = 236
# Central directory member ranges, ZIP entry hash and uncompressed hash.
VIDEO = (
    100,
    5324568957,
    5387060207,
    "80aee70f25b5d2da54310ae87df3351d3aada0c06b6164970760c666dd5c658a",
    "e1634c78a672fef0b4c176a1324f52c565ad866ed30ae6703c42591028bc1288",
)
STILLS = [
    (
        "153901",
        (
            213,
            96935482,
            97548273,
            "56d0481345c62f858a3bc9b07a667ee749cde23f3c9424507cec530d8135c00b",
            "dec9357596b0e9464e60b7df41545d61db75a0af23f1990823b65c95cc762bae",
        ),
    ),
    (
        "153920",
        (
            215,
            97681304,
            98159185,
            "761659207e9475caddcc92d69c86a64ae9854a895d337fff86c74acd807ce749",
            "c6063c9767ae205e8d862b47e562db9a38815b87c80a1e731fbbd3c93c77ac9a",
        ),
    ),
]


def pixels(path, *args):
    return subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-xerror",
            *args,
            "-i",
            path,
            "-vf",
            "scale=64:36",
            "-pix_fmt",
            "gray",
            "-f",
            "rawvideo",
            "-",
        ]
    )


def match(frames, photo, expected):
    n = 64 * 36
    film.require(len(photo) == n and len(frames) == 900 * n, "Incomplete reference")
    scores = [
        sum(abs(x - y) for x, y in zip(photo, frames[i : i + n])) / n
        for i in range(0, len(frames), n)
    ]
    best = min(scores)
    t = scores.index(best) * 1001 / 30000
    film.require(
        best < 2
        and abs(t - expected) < 1
        and min(v for i, v in enumerate(scores) if abs(i * 1001 / 30000 - expected) >= 1)
        > best + 0.5,
        "Camera still mismatch",
    )
    return t


def build(base, cache, out, offline, profile):
    def member(name, info, video=False):
        key, a, b, entry, digest = info
        url = base + "ex1806-DIVE05-" + ("videos" if video else "images") + ".zip"
        raw = film.fetch(f"{key}.zipentry", url, offline, entry, (a, b), cache)
        path = Path(folder) / name
        path.write_bytes(film.extract(raw, name, digest, DIVE + ("/Compressed" if video else "")))
        return path

    with tempfile.TemporaryDirectory(dir=cache) as folder:
        src = member(NAME, VIDEO, True)
        start = datetime.strptime(NAME, "EX1806_VID_%Y%m%dT%H%M%SZ_ROVHD_Low.mp4").replace(
            tzinfo=timezone.utc
        )

        references = []

        def verify(timecode, clock):
            film.require(timecode is None, "Review new timecode")
            frames = pixels(src, "-ss", str(OFFSET), "-t", "30")
            for stamp, info in STILLS:
                still = member(f"EX1806_IMG_20180619T{stamp}Z_ROVHD.jpg", info)
                when = datetime.strptime("20180619" + stamp, "%Y%m%d%H%M%S").replace(
                    tzinfo=timezone.utc
                )
                t = match(frames, pixels(still), (when - clock).total_seconds() - OFFSET)
                name = info[-1] + ".jpg"
                still.replace(out / name)
                references.append(
                    dict(image=name, second=int((when - clock).total_seconds()) - OFFSET)
                )
                print(stamp, "match at source second", round(t + OFFSET, 3))

        dest = Path(folder) / "stetson.webm"
        film.encode(src, OFFSET, start, dest, verify)
        file = sha256(dest.read_bytes()).hexdigest() + ".webm"
        preview = film.still(dest, out)
        dest.replace(out / file)
        # EX1806 samples fall at .738. Pair by containing UTC second.
        first = datetime.fromisoformat(profile["start"].replace("Z", "+00:00"))
        i = int(start.timestamp()) + OFFSET - int(first.timestamp())
        film.require(
            first.microsecond == 738000 and 0 <= i <= len(profile["samples"]) - 30,
            "Wrong track interval",
        )
        return dict(i=i, file=file, preview=preview, references=references)
