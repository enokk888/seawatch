# 046 · Expedition archive

The first video collection opens from the illustrated hydrothermal vents, the Science sheet, the Journey menu or `/?study=rov#vents`. It also works as a standalone comparison with synthesized sound stopped. Three independent 30-second excerpts share a single dive. The journal stores a dated observation about the recording and a link that reopens the reviewed clip at the selected second. Synthetic mode provides a labelled practice timeline with no video or NOAA sensor values.

## Attribution and scope

NOAA Office of Ocean Exploration and Research. 2016. [Okeanos Explorer (EX1605L1) · CAPSTONE CNMI & Mariana Trench MNM (ROV & Mapping)](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1605l1/). Dive 11, ROVHD low-resolution excerpts and 1 Hz vehicle track. NOAA National Centers for Environmental Information. Accessed 21 December 2026. The [cruise metadata](https://data.noaa.gov/metaview/page?xml=NOAA/NESDIS/ncei/oer/iso/xml/EX1605L1_COLLECTION.xml&view=xml2text/xml-to-text-ISO) identifies NOAA as producer and specifies [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Review permissions separately before adding any other cruise or partner asset.

The [dive report](https://oer.hpc.msstate.edu/okeanos/ex1605l1/EX1605l1_Dive11_Summary_20160501_FINAL.pdf) places Deep Discoverer at New Hydrothermal Vent Field 2 in the southern Marianas. The camera platform Seirios is a separate instrument. Only ROVHD clips are selected. Dive 11 started on 1 May 2016 UTC and continued into 2 May. The latter date applies to every excerpt. The illustrated East Pacific Rise and its historical WHOI samples are geographically and temporally separate. No link to a particular sampler, species, probe temperature or illustrated camera location is inferred.

| Scene | ROVHD file UTC | Camera timecode | Start offset (s) | Excerpt UTC | Initial vehicle depth |
| --- | --- | --- | ---: | --- | ---: |
| Black plume | 01:45:49 | 01:45:49;12 | 0 | 01:45:49 | 3,284.4 m |
| Chimney wall | 00:09:50 | 00:09:50;24 | 130 | 00:12:00 | 3,284.9 m |
| Slender spires | 01:04:40 | 01:04:39;26 | 225 | 01:08:25 | 3,293.6 m |

## Import and interpretation

The [NOAA dive video ZIP](https://oer.hpc.msstate.edu/okeanos/ex1605l1/ex1605l1-DIVE11-videos.zip) is 6.68 GB. The adapter requests just three byte ranges totalling about 155 MB from 204 archive entries including directories. It checks each range digest, entry name, compression, size, CRC and original movie digest. It checks the dive report, original camera timecode within one second of the UTC filename and archive rights. File creation dates are processing metadata. The authoritative cut clock is the filename plus the documented source offset.

The [ancillary archive](https://oer.hpc.msstate.edu/okeanos/ex1605l1/ex1605l1-DIVE11-ancillary-data.zip) contains EX1605L1_DIVE11_RovTrack1Hz.csv. Calendar dates and epoch seconds must agree. From 36,262 unique vehicle rows, 90 fall in the three half-open intervals and 36,172 fall outside. Reject a missing second or a position outside the reviewed study bounds. Preserve unknown altitude. The selected values are vehicle readings, with approximate alignment to the nearest source second. No interpolation, camera-to-object distance or exact object positions. Exact navigation stays local.

The original 640 × 360 H.264 frames were transcoded to silent VP9 at 30 fps from 30000/1001 fps. The framing and playback duration are preserved. No narration, enhancement or synthetic imagery was added. Preview images are JPEG frames at +16 seconds. Edited titles and visual descriptions belong to SeaWatch. The wider dive findings appear separately. A verified metadata release and per-asset SHA-256 checks precede playback. On media failure, the profile remains readable, saving is disabled and the user may retry. A local snapshot cannot discover a subsequent upstream withdrawal automatically.

## Reproduce

Run `pnpm data:footage` with curl, FFmpeg and ffprobe. Use `pnpm data:footage --offline` to rebuild from the ignored data/rov cache. The reviewed VP9 encode used FFmpeg 7.1.1 and libvpx 1.15.1 on macOS. Codec differences can change the bytes. Review changed outputs before replacing the importer and browser pins. No downloaded video, sensor archive, cache or derived media belongs in git.

Run `pnpm check` and `pnpm test:e2e`. CI uses a tiny practice timeline and verifies missing data, clock mismatch, wrong camera, changed release, keyboard and touch journal links. With all README imports, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` to exercise real video playback, scrubbing, track readings, a withdrawn file, recovery and switching between clips.

Physical Safari playback and expert review remain open. Next candidate for review is a second independently licensed dive with its own media and navigation checks. CALADU video rights and synchronization remain unresolved.
