"""EX1806. Verify two independent ROVHD stills against the source before encoding."""

from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
import subprocess
import tempfile
from . import footage as film

DIVE = "EX1806_DIVE05_20180619"
# File clock, offset, duration, video and stills. Each member has a byte range and ZIP and raw SHA-256.
SEQUENCE = [
    (
        "151500",
        126,
        60,
        (
            91,
            4828980944,
            4890769408,
            "e6efeb1e46a7e21a14b1cec645990ba792a2020c48bc69bdac8efece43b6e86b",
            "efcb95f286847c54db6de7fc4b2602dc6d1bf03b0d5e18b2b69a636290e019f7",
        ),
        [
            (
                "151712",
                (
                    183,
                    81309230,
                    81959384,
                    "7328486f25737a0602038144ceb78a7b0b9a92cea80f1565b4c67673b833e921",
                    "14eee831ab9ece37e1db3d3e63656bf3f07aa6479a9f721b188957d6fc81aa61",
                ),
            ),
            (
                "151801",
                (
                    186,
                    82602066,
                    83013535,
                    "9c4939d1aff50f50af18be12932bd319dc74ecf48192b1c20deeadab13cea698",
                    "a00bf523cc4d79942ed00266e5d83c6708be84770064460997bda6219f0b4fd6",
                ),
            ),
        ],
    ),
    (
        "153000",
        105,
        30,
        (
            98,
            5203824910,
            5263442537,
            "3bfe5707dba80ce6cdaf98f2fb725b5ae2940da11a1a63370508c96c21736389",
            "075dd03eaa0dec6669fb9f68bab7f641dc9f769cf17b9a1c60583ce613e9ac04",
        ),
        [
            (
                "153147",
                (
                    208,
                    94505418,
                    94943472,
                    "81a580b6dada947ccd115b4244f5d46289d184990ce951d5c4f7971fc528ebf7",
                    "54d083134f3899a76169a2085ea1d3fdcd441ffe4e99a9a6a2a87114bd7c34b7",
                ),
            ),
            (
                "153207",
                (
                    210,
                    95524352,
                    96118281,
                    "2623cb0b99fb9f149c7fa524c6872a0e4b29cdb87b5cd0b6575dfbffeee7da3b",
                    "b4fd15d17e63e6a7fb93afef1861068c391c57b0e129ac2d416f4c9bc5a7ce08",
                ),
            ),
        ],
    ),
    (
        "153500",
        236,
        30,
        (
            100,
            5324568957,
            5387060207,
            "80aee70f25b5d2da54310ae87df3351d3aada0c06b6164970760c666dd5c658a",
            "e1634c78a672fef0b4c176a1324f52c565ad866ed30ae6703c42591028bc1288",
        ),
        [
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
        ],
    ),
]


def pixels(path, *args, count=None):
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
            *(["-frames:v", str(count)] if count else []),
            "-pix_fmt",
            "gray",
            "-f",
            "rawvideo",
            "-",
        ]
    )


def match(frames, photo, expected, duration=30):
    n = 64 * 36
    film.require(len(photo) == n and len(frames) == duration * 30 * n, "Incomplete reference")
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
    return [excerpt(base, cache, out, offline, profile, *spec) for spec in SEQUENCE]


def excerpt(
    base,
    cache,
    out,
    offline,
    profile,
    stamp,
    offset,
    duration,
    video_info,
    stills,
    *,
    dive=DIVE,
    phase=738000,
):
    cruise, number, date = dive.split("_")
    source_name = f"{cruise}_VID_{date}T{stamp}Z_ROVHD_Low.mp4"

    def member(name, info, video=False):
        key, a, b, entry, digest = info
        url = base + f"{cruise.lower()}-{number}-" + ("videos" if video else "images") + ".zip"
        raw = film.fetch(f"{key}.zipentry", url, offline, entry, (a, b), cache)
        path = Path(folder) / name
        path.write_bytes(film.extract(raw, name, digest, dive + ("/Compressed" if video else "")))
        return path

    with tempfile.TemporaryDirectory(dir=cache) as folder:
        src = member(source_name, video_info, True)
        start = datetime.strptime(
            source_name, f"{cruise}_VID_%Y%m%dT%H%M%SZ_ROVHD_Low.mp4"
        ).replace(tzinfo=timezone.utc)

        references = []

        def verify(timecode, clock):
            film.require(timecode is None, "Review new timecode")
            frames = pixels(src, "-ss", str(offset), "-t", str(duration), count=duration * 30)
            for stamp, info in stills:
                still = member(f"{cruise}_IMG_{date}T{stamp}Z_ROVHD.jpg", info)
                when = datetime.strptime(date + stamp, "%Y%m%d%H%M%S").replace(tzinfo=timezone.utc)
                t = match(frames, pixels(still), (when - clock).total_seconds() - offset, duration)
                name = info[-1] + ".jpg"
                still.replace(out / name)
                references.append(
                    dict(image=name, second=int((when - clock).total_seconds()) - offset)
                )
                print(stamp, "match at source second", round(t + offset, 3))

        dest = Path(folder) / "stetson.webm"
        film.encode(src, offset, start, dest, verify, duration)
        file = sha256(dest.read_bytes()).hexdigest() + ".webm"
        preview = film.still(dest, out)
        dest.replace(out / file)
        # Pair each sample by containing UTC second. Check the cruise-specific phase.
        first = datetime.fromisoformat(profile["start"].replace("Z", "+00:00"))
        i = int(start.timestamp()) + offset - int(first.timestamp())
        film.require(
            first.microsecond == phase and 0 <= i <= len(profile["samples"]) - duration,
            "Wrong track interval",
        )
        return dict(i=i, file=file, preview=preview, references=references)
