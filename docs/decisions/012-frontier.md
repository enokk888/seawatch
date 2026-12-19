# 012 · Frontier Finder

1. Define eligible canyon cells, scope and deterministic ties. Test missing coverage and alternate scales.
2. Connect ranked results to Coverage, original records and pinned notebook questions.
3. Exercise keyboard and touch flows on fixtures and check the packaged real release.

## Selection and evidence

Use the [SEANOE canyon release](https://doi.org/10.17882/105454), its existing UTM grid and the GEBCO centre mask from Coverage. Canyon scope starts with bins containing filtered rows. A/B scope starts with the selected cell IDs, including empty cells. Grid changes clear A/B. Panning leaves the ranking intact. A failed worker yields no results. Empty, review-only and masked cells cannot win. Missing recorded depth remains eligible under All depths. [EUSeaMap](003-field-guides.md) is a visual model layer. We have no validated habitat assignments for these observations.

Order by ascending latest accepted date, distinct cruise/dive pairs or accepted representative count. Non-detections count as visits. Review rows contribute to none of these measures. Equal scores share a competition rank with cell IDs ordered lexically. The lowest representative ID on the last accepted date links to the original evidence. Use that point for the other resolution so a 1 km cell can be compared with one specific 500 m child. Differences between footprints are scale sensitivity. The ranking cannot establish absence, sampling duration or what happened after the survey.

Optional notebook query fields preserve the metric, selected scope and gold ring on the pinned release. The question and score summary are private annotations. Standard export omits them. Filtered summary counts in the notebook still describe the regional query. The candidate's own counts are in the annotation.

## Evidence and handoff

Run `pnpm data:pilot`, `pnpm data:life`, `pnpm check`, `pnpm build` and `pnpm test:e2e` from the root. With Dive and Sound prepared per the README, run `python3 tools/preview.py && node tools/check-preview.mjs`. Local checks passed with 36 TypeScript, 10 Python and 43 Chromium tests including keyboard, 320 px touch, worker failure and question restoration. Inspected real data at 1440 × 940 and 320 × 740.

On release `357a5ec1`, the unfiltered 500 m ranking has 90 eligible cells. Cell `1065,9422` has 945 accepted records on one dive through 2008-11-06. At record #1 the 1 km cell contains 1,096 accepted records across two dives through 2008-11-07. The packaged check verifies these values with external requests blocked.

Next, run the D06 provider audit. D01 playback rights and synchronization and independent pilot review remain open.
