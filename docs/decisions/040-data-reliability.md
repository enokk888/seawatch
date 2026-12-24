# 040 · Recover the reviewed Life release and isolate live changes

20 December 2026 UTC · Follow-up to the [scientific audit](039-scientific-reality.md)

**Keep the retained Life release.** The app can rebuild it from a verified local copy even while NOAA is unavailable. The live refresh remains blocked. No baseline, credit, species count, habitat tile or dive has been replaced.

## Release decisions

| Input | Evidence | Decision |
| --- | --- | --- |
| [NOAA Monterey](https://deepseacoraldata.noaa.gov/data) | Both the ERDDAP subset and [dictionary](https://www.ncei.noaa.gov/erddap/info/deep_sea_corals/index.json) returned HTTP 404. The dictionary reported an unknown dataset ID. The [NOAA dashboard](https://www.ncei.noaa.gov/waf/dsc-data/dashboards/NMNH_IZ.html) still identified 20260416-1 and linked to the same service. | Retain only the exact 20260416-1 CSV. The recovery import reconciled 80,550 rows to 20,656 selected and 59,894 outside selection, with 20 species and 25 source credits. No automatic replacement. |
| [NCEI accession 0145037](https://www.ncei.noaa.gov/archive/accession/0145037) | Landing metadata listed v8.8 published 27 August 2026. The [archive download page](https://www.ncei.noaa.gov/archive/accession/download/145037) returned HTTP 200 with a guest session error. | No file equivalence established. An accession version does not identify an ERDDAP extract. Do not silently use the newest archive or a different provider. |
| [Sea sparkle](https://api.obis.org/v3/occurrence/grid/3?taxonid=109921) | The repeated response contains 59,383 records across 1,181 cells. The retained summary has 59,399 records across 1,184 cells. Three cells removed from the response, three shared counts changed. | Hold. The two independent pulls agree on the new counts. An aggregate cannot explain which underlying datasets changed. Keep 59,399 in this release. |
| [European hake](https://api.obis.org/v3/occurrence/grid/3?taxonid=126484) | Again 225,358 compared with 226,828. The same 319 cells are present. Counts changed in 73. | Hold. Request dated dataset inventories and compare the underlying recording effort before any trend interpretation. No change to regional records. |
| [EUSeaMap](https://emodnet.ec.europa.eu/en/seabed-habitats) | Candidate be99065c differs from retained 70742fad at 3,354 of 1,350,000 RGBA pixels including 206 alpha changes. Changed pixels intersect 24 of 1,447 retained Gulf OBIS rows and 0 of 38,921 SEANOE representatives. Confidence and legend signatures match. The [first run](../scientific-field-checks.md) had 4,306 changed pixels. | Hold. Identical request parameters yielded another rendering. Check upstream version and rendering configuration. No habitat reclassification from colours. |

The retained NOAA run staged Life manifest `5ec55e8704d994b5c649d501c3e3940153a954a1c2231b3729279e591f2a7d22.json`. Its complete comparison returned only the three differences above. The other five aggregate grids, selected regional row and credit signatures, World data and other images matched. The comparison normalizes trailing WoRMS citation access dates while preserving the original pack.

## Offline recovery

With the locked development dependencies installed, run the following from the workspace root. Choose a new directory for the backup. The command only reads the 64 named [inputs](../../pipelines/seawatch/life-hashes.json) in data/life. It rejects missing and mismatched files before exposing the new backup. It never replaces a prior backup. Preserve a private copy outside the working cache. Raw responses contain records excluded from redistribution. Keep them out of Git and public releases.

```sh
python3 -m tools.backup_life data/backups/life-reviewed
pnpm data:life --offline data/backups/life-reviewed
```

The second command can use an existing private backup on another installation. It verifies every requested input against its pinned SHA-256, with no network fallback. The lock describes the retained release and does not update automatically. A machine without the raw inputs cannot reconstruct them from hashes or the published filtered pack. This offline path covers Life, not every provider pack.

A test in an empty output directory with no ordinary Life cache reproduced `c81577db91a7b16a222a0b48f29fc9925af9e637040dc8007927c720f7f272eb.json` exactly. The retained release also matched the normalized [baseline](../source-baseline.json). Repeat after a runtime or compression change. Investigate different bytes even when normalized data agree.

## Isolated review

Run each check separately. The audit always creates a fresh work directory. The regular run checks all live sources. The second explicitly supplies the exact local CSV and still probes the live dictionary. An audit using retained input always marks Life for review, even if the normalized results match. That state survives offline comparison.

```sh
pnpm audit:sources
pnpm audit:sources --monterey-csv data/backups/life-reviewed/monterey.csv
```

Both commands exited 1 in this investigation. The live run had ten passes and two failures. The retained run had ten passes, one NOAA failure and Life in review. Inspect report.json and life.log. The candidate is in the printed audit directory under data/public/life. Substitute the absolute candidate path below. The comparison checks the retained and candidate assets and reports changes against each other and the baseline. Pixel comparison requires the retained pilot pack and FFmpeg.

```sh
python3 -m tools.review_life PATH_TO_HASHED_CANDIDATE.json
```

For a single local import, `pnpm data:life --stage-only` leaves latest.json alone and writes staged.json on success. Normal cache rules still apply. Add `--monterey-csv PATH` to read a known file directly. Staging and reviewing do not update the baseline. An unreviewed difference against the baseline blocks ordinary first installation too. After a documented review, only the exact candidate filename is eligible through `--reviewed`. Changing the baseline and raw lock requires separate review and replay.

## Verification and next gate

Run `python3 -m unittest pipelines.test_reliability`, `pnpm check`, `pnpm build`, `python3 tools/preview.py && node tools/check-preview.mjs` and `pnpm test:e2e`. Synthetic fixtures cover invalid HTTP 200 bodies, explicit CSV selection, offline isolation, incomplete backups, review persistence, grid-only drift and redistribution with unchanged totals.

Retry NOAA independently. Before approving a migrated extract, reconcile schema, units, database edition, credits, catalogue IDs, exclusions, dates and normalized rows. An HTTP success alone cannot establish recovery. Evidence labels for the existing verified coral, uncertain spotlight stops and fictional recordings can proceed independently.
