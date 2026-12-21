# 049 · Stetson Mesa South in three chapters

Open **Atlantic film** at `/#deep` or select a film marker on the Stetson Mesa profile at `/#voyages`. **Play all** starts a two-minute sequence. The viewer can also play one chapter, compare two photographs, move by one second or save a journal entry. Seeking with the inspection controls, selecting a photo or chapter, saving, or hiding the tab exits continuous playback. The recording is silent. The timed visual descriptions are SeaWatch captions.

## Source and clock review

NOAA Office of Ocean Exploration and Research. 2018. [Okeanos Explorer EX1806, Mid and Southeast US, Dive 05](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1806/). ROV Deep Discoverer, Stetson Mesa South, Blake Plateau. NOAA National Centers for Environmental Information. Accessed 21 December 2026. [Collection metadata](https://data.noaa.gov/waf/NOAA/NESDIS/ncei/oer/iso/xml/EX1806_COLLECTION.xml) specifies CC0 1.0.

Each row describes a different part of the same dive on 19 June 2018. The [dive report](https://oer.hpc.msstate.edu/okeanos/ex1806/EX1806_DIVE05_20180619_ROVDiveSummary_Final.pdf) describes the mounds, coral rubble, living communities and urchins across the dive. We cannot assign a particular mound or species from these excerpts. The Mediterranean canyon provides a separate illustrated entry point.

| Chapter | ROVHD file UTC | Offset | Start UTC | Length | Vehicle depth range | Omitted before |
| --- | --- | ---: | --- | ---: | --- | --- |
| The mound | 15:15:00 | 126 s | 15:17:06 | 60 s | 727.9–728.7 m | — |
| Golden branches | 15:30:00 | 105 s | 15:31:45 | 30 s | 727.6–727.8 m | 13 min 39 s |
| A forest of spines | 15:35:00 | 236 s | 15:38:56 | 30 s | 729.2–729.3 m | 6 min 41 s |

The importer reads three ROVHD members from the [video ZIP](https://oer.hpc.msstate.edu/okeanos/ex1806/ex1806-DIVE05-videos.zip) and six original JPEGs from the [image ZIP](https://oer.hpc.msstate.edu/okeanos/ex1806/ex1806-DIVE05-images.zip). The exact byte ranges and compressed and original digests are in `pipelines/seawatch/stetson.py`. Each MP4 lacks embedded timecode. We use its filename clock and apply [the image comparison in 048](048-atlantic-film.md) over every source frame in each excerpt. Both photos must match. These comparisons cannot detect a common clock error.

| Photograph UTC | Best match in source | Player second |
| --- | ---: | ---: |
| 15:17:12 | +132.340 s | 6 |
| 15:18:01 | +181.756 s | 55 |
| 15:31:47 | +107.569 s | 2 |
| 15:32:07 | +127.089 s | 22 |
| 15:39:01 | +241.239 s | 5 |
| 15:39:20 | +260.524 s | 24 |

Of the [29,533 in-water readings](047-expedition-atlas.md), the excerpts use 120 at zero-based indices 10,401–10,460, 11,280–11,309 and 11,711–11,740. All have altitude readings. The other 29,413 remain in the profile. Pairing uses the sample at .738 within each displayed UTC second. The measurements belong to the vehicle. Zero altitude alone cannot establish contact.

## Release and verification

Run the README imports in order, including `pnpm data:footage` and `pnpm data:voyages`. Cached inputs support `pnpm data:voyages --offline`. The latter also reconstructs and checks the earlier one-clip release against its original digest. Only that specific digest opens the legacy profile. Its chapter zero still means the urchin. Media shared between releases are packaged once. A missing or changed file must fail visibly.

Run `pnpm check && pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` and `pnpm test:e2e`. The packaged check plays through chapter boundaries by seeking near their ends, checks both omitted intervals and reopens new and legacy journal links. The synthetic tests exercise time reconciliation without NOAA downloads. Physical-device and scientific review remain open.

Next, review a second Atlantic dive as a comparison site, retaining separate clocks and site attribution.
