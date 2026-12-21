# 048 · A forest of spines

Choose **Atlantic film** in the illustrated canyon at `/#deep` or select **Stetson Mesa South** on `/#voyages`. At the film marker choose **Watch A forest of spines**. The title card names the new ocean region before the silent player opens. Reduced motion skips the transition. The viewer controls playback. Escape returns to the current stop. The journal stores the release and selected whole film second, even when viewing a reference photograph.

## Source and rights

NOAA Office of Ocean Exploration and Research. 2018. [Okeanos Explorer EX1806, Mid and Southeast US, ROV and mapping](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1806/). Deep Discoverer, Dive 05, Stetson Mesa South, Blake Plateau. NOAA National Centers for Environmental Information. Accessed 21 December 2026. [Collection metadata and CC0 1.0](https://data.noaa.gov/waf/NOAA/NESDIS/ncei/oer/iso/xml/EX1806_COLLECTION.xml). The formatted metadata viewer returned HTTP 400 during review. Both cruise importers now use NOAA's original XML.

The [dive report](https://oer.hpc.msstate.edu/okeanos/ex1806/EX1806_DIVE05_20180619_ROVDiveSummary_Final.pdf) mentions pancake urchins and dead coral rubble. The film shows an urchin. No species identification is assigned to this animal. The Mediterranean illustration and Atlantic footage show different locations.

## Reproduction and limits

- The [video ZIP](https://oer.hpc.msstate.edu/okeanos/ex1806/ex1806-DIVE05-videos.zip) contains EX1806_VID_20180619T153500Z_ROVHD_Low.mp4. The importer fetches bytes 5324568957 through 5387060207 inclusive. Only the reviewed member is extracted. The [images ZIP](https://oer.hpc.msstate.edu/okeanos/ex1806/ex1806-DIVE05-images.zip) supplies two unmodified 1920 × 1080 JPEGs. The adapter checks the member paths, CRCs, ZIP entry hashes and original file hashes in `pipelines/seawatch/stetson.py`.
- The MP4 lacks a camera timecode. Its filename sets the provisional clock. The creation timestamp describes a later processing time. Each archived photo is compared against all 900 source frames of the excerpt, downsampled to 64 × 36 greyscale. The lowest mean absolute intensity difference must be below two levels out of 255 and within a second of the expected time. Every frame at least one second away must score more than 0.5 levels worse. This tests agreement within the archive. A shared error in the original UTC clock remains possible.

| ROVHD photo on 19 June 2018 | Best source match | Player second |
| --- | ---: | ---: |
| EX1806_IMG_20180619T153901Z_ROVHD.jpg | +241.239 s | 5 |
| EX1806_IMG_20180619T153920Z_ROVHD.jpg | +260.524 s | 24 |

- The excerpt starts at +236 seconds, nominally 15:38:56 UTC. It ends just before 15:39:26. FFmpeg 7.1.1 transcodes 30 seconds to silent 640 × 360 VP9 at 30 fps. A separate preview comes from second 16. The selected photos jump to the containing whole second.
- Of [29,533 in-water readings](047-expedition-atlas.md), 30 align to this excerpt, beginning at zero-based index 11,711. The other 29,503 remain available in the profile. Readings fall 738 milliseconds into the labelled second. The first depth is 729.3 m. Zero altitude is retained as recorded and cannot prove contact. Neither depth nor altitude locates the animal.
- Run `pnpm data:footage` followed by `pnpm data:voyages` after the README prerequisites. Use `--offline` with populated caches. The profile digest includes the media hashes. A changed encode requires review before replacing the pointer. The browser verifies the release and assets before use. Practice releases omit this film.

Run `pnpm check && pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` after all real imports. The isolated preview checks both entry points, playback, stills, journal replay, UTC, Escape and the return to the canyon. Run `pnpm test:e2e` for fixture regressions.

Next, review a wider mound transect with its own image anchors to give the close-up habitat context. Keep that candidate outside the release until the same checks pass.
