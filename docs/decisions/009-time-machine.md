# 009 · Observation history in the regional field guides

D05 uses the validated Life snapshot and the same map, filters and record viewer. The timeline is opt-in. Opening it starts on the selected record's year when available, otherwise the first matching year or the beginning of the region's calendar. Playback steps between years with matches every 1.1 seconds and stops at the last one. Manual scrolling through the slider includes years with zero matches. Closing restores undated records. The shared URL retains the inclusive observation cutoff in `through` and the snapshot, filters and selected record. A link cannot open a record outside those filters or beyond the cutoff.

## Reading the evidence

- Observation years come from the normalized regional rows. Missing years remain unknown. Dataset citations can contain later publication dates. The snapshot lacks a consistent publication timestamp per record, so this display cannot reconstruct what was publicly known at the time. Terrain and habitat layers are fixed.
- The guide, markers, totals and co-occurrences use observations through the selected year. Browse opens just that year's matching records. The species catalogue remains searchable including taxa with zero matches. An empty year indicates a gap in this selection. The chart includes later annual totals in dimmed colours for orientation.
- Annual bars use independent linear scales with a 5% minimum visible mark. The slider gives exact yearly counts. Marker rings highlight clusters containing at least one observation from that year.
- Visits approximate effort. Count each usable dataset and event ID pair once. Ignore blank and placeholder IDs using the existing Life rule. Exclude IDs spanning multiple observation years across the entire regional snapshot even when filtering would hide the conflict. Keep their dated records. Repeated IDs within a single year may still combine sampling activity. Neither standard survey duration nor area is available. Record counts cannot establish population trends.

## Reconciliation

Life snapshot `4a2a7a76507c7be2587457cd7ae36110925b55267fd007002fbfe1b60ad4838e` uses the [regional sources and selection rules](003-field-guides.md). No new provider requests or cross-region joins are required by the timeline.

| Regional subset | Observation years | All rows | Undated | Dated | Dated without usable IDs | Dated with conflicting IDs | Counted visits |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| OBIS Gulf of Lion | 1961–2024 | 1,447 | 5 | 1,442 | 573 | 0 | 288 |
| NOAA Monterey Bay | 1890–2021 | 20,656 | 0 | 20,656 | 18 | 1,022 | 1,071 |

In Monterey, 11 of 1,082 distinct dated event keys span years. The 1,022 associated records are included in the 20,656 dated records. The packaged check also verifies intermediate counts through 2009, with 1,083 records and 115 visits in the Gulf and 15,947 records and 910 visits in Monterey. Reconcile again before updating these expectations for another snapshot.

## Verification

Run the README imports, then `pnpm check`, `pnpm test:e2e`, `pnpm build`, `python3 tools/preview.py` and `node tools/check-preview.mjs`. Fixtures exercise year gaps, event collisions, duplicate observations within events, undated selections, publication labels, incompatible links, keyboard controls, reduced motion preferences, accessibility and touch playback. Local visual checks used Chromium on desktop and emulated phones. Physical phones and other browser engines remain unverified.
