# 051 · Pacific meets Atlantic

Open `/?view=journey&pair=pacific#cinema` from Ocean cinema. Keep the existing Atlantic start at `/#cinema`. Reuse the three [Mariana clips](046-expedition-archive.md) and six [Atlantic chapters](050-atlantic-cinema.md). Compare starts at the displayed tenth of a metre and identify the deeper vehicle on either side. Each site's selection survives switching pairs and closing the film within the comparison. The dates and times belong to separate dives. The previews show second 16.

## Field observations and collections

The [NOAA dive report](https://oer.hpc.msstate.edu/okeanos/ex1605l1/EX1605l1_Dive11_Summary_20160501_FINAL.pdf) describes animals at different heights on the chimneys. This is dive-wide context. No individual animal is identified from a frame. The report digest is pinned by the footage importer. Both rows of the sample table on pages 3–4 are transcribed as release-specific annotations alongside the other mission events. Recheck them when revising the source. Times match exact seconds on the 1 Hz vehicle track on 2 May 2016 UTC.

| Report ID | Field identification | UTC | Sample depth | Vehicle depth |
| --- | --- | --- | --- | --- |
| D2_DIVE11_SPEC01GEO | Hydrothermal sulfide | 03:20:43 | 3286.9 m | 3288.7 m |
| D2_DIVE11_SPEC02BIO | Isididae sp. | 04:14:01 | 3292.6 m | 3294.6 m |

Both collections occurred after the last excerpt. Preserve the differences without guessing their cause. The sample card appears only at the collection second. Neither event launches a clip or adds a species observation. Practice mode excludes both. No coordinates or temperatures are transcribed.

## Screening another Pacific dive

[Daikoku Seamount, EX1605L3 Dive 09](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1605l3/) has a [report](https://oer.hpc.msstate.edu/okeanos/ex1605l3/EX1605L3_DIVE09_20160626_ROVDiveSummary_Final.pdf) describing sulfur pools and flatfish. [Collection metadata](https://data.noaa.gov/waf/NOAA/NESDIS/ncei/oer/iso/xml/EX1605L3_COLLECTION.xml) specifies CC0. The [ancillary archive](https://oer.hpc.msstate.edu/okeanos/ex1605l3/ex1605l3-DIVE09-ancillary-data.zip) contains 34,781 consecutive one-second track rows from 25 June 2016 20:51:47 to 26 June 06:31:27 UTC. This is a preliminary count only. No Daikoku material ships. Verify in-water bounds, camera, media rights and clock evidence before considering any excerpt.

## Verification

Run the README imports through `pnpm data:vega`, then `pnpm check && pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` and `pnpm test:e2e`. The packaged check switches pairs and verifies that the Mariana vehicle starts 199.7 m deeper for Slender spires versus Under the ledge. It opens the film, returns to the selection, checks both collection depths and steps away from a marker. Physical-device testing and independent review remain open.

Next, audit how the atlas communicates regional coverage, sampling gaps and uncertainty as part of scientific completeness.
