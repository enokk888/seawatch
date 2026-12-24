# 044 · Regional evidence in three illustrated dives

[Scientific reality, step 5](039-scientific-reality.md) · Reviewed inputs on 20 December 2026.

Open the regional button in a guided dive or press I and choose the study. Use the chart buttons or explore a north-up cell grid with touch, arrow keys and Enter. Save individual readings to the journal. Each carries its own evidence category, source, limitations and release hash. The scene and its camera remain illustrative. A separate “No matching evidence in this release” message identifies an unsupported inference at each stop.

## Monterey Bay · /#kelp

The [OBIS sample](../scientific-field-checks.md) contains five selected *Macrocystis pyrifera* events in 36.54–36.74° N, 122.01–121.81° W. All carry 2023-11-30 and 250 m coordinate uncertainty. [Carr et al., California MLPA kelp forest monitoring v9](https://doi.org/10.25494/P6/MLPA_kelpforest.9), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), supplies the original field columns. Preserve the discrepancy. Its cause is unresolved.

SeaWatch reconstructs the event key from station, year, month, day, zone, transect and survey type. It checks campus, method, station coordinates and depth against the selected records and resolves UCSC SWATH MACPYRAD to WoRMS 232231. The site and taxon tables supply metadata only. From 329,195 swath v7 rows, 329,141 fall outside the selection and 54 size classes match five events. No OBIS quantity enters the totals.

The raw swath dictionary defines count as individuals per transect for that size and size as stipes per kelp. For these occupied 2 × 30 m transects we sum count and separately sum size × count. The class covers adult kelp over 1 m and can also serve as an empty placeholder elsewhere. No zero placeholders or pre-averaged densities enter these five examples.

| Field day | Site | Diver depth (m) | Individuals | Stipes |
| --- | --- | ---: | ---: | ---: |
| 2001-08-16 | HOPKINS_DC | unknown | 17 | 342 |
| 2010-06-21 | STILLWATER_DC | 17.5 | 5 | 66 |
| 2011-06-24 | HOPKINS_UC | 8.2 | 16 | 299 |
| 2012-08-10 | HOPKINS_UC | 4.9 | 17 | 291 |
| 2019-06-28 | HOPKINS_UC | 7.7 | 18 | 151 |

These selections across different zones and sites cannot establish a regional trend or today's canopy.

## Baffin Bay · /#arctic

Meier, Fetterer, Windnagel, Stewart and Stafford (2026), [NOAA/NSIDC Climate Data Record of Passive Microwave Sea Ice Concentration, Version 6](https://doi.org/10.7265/b18j-z797). The [public monthly files](https://noaadata.apps.nsidc.org/NOAA/G02202_V6/north/monthly/) carry no use constraints. This replaces the v5 research lead.

Project 73° N, 65° W into the northern polar stereographic grid using the file's Hughes ellipsoid. Check that the selected 25 km cell contains the point each month. Its zero-based indices are x 128 and y 303. Read one cell in each of 12 files, January through December 2025. Percent means are 100, 100, 100, 97, 99, 77, 0, 0, 0, 0, 0 and 81. Preserve the QA byte and source standard deviation in percentage points. Masked values remain unknown. One year cannot establish a climate trend or identify breathing holes or thickness.

OBIS returned zero *Delphinapterus leucas* records within 72.9–73.1° N, 65.1–64.9° W. This search is independent of the projected ice cell. It cannot locate a beluga or rule one out.

## North Pacific · /#abyss

The [GEBCO 2026 Grid](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) and [source types](https://www.gebco.net/gebco-tid-grid) use the same 48 × 48 centres at 15 arc seconds across 12.9–13.1° N, 141.1–140.9° W. Both axes must match before pairing. Depths span 4,669–5,114 m. Of 2,304 cells, 2,287 use gravity-guided interpolation (40) and 17 combine measured and derived depths (44, see [the 2026 definitions](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid)). The overlay identifies these 17 cells. Their count cannot establish the number of soundings or cruises. Depths are grid estimates. Unsuitable for navigation.

OBIS returned no occurrences and the [NOAA multibeam footprint index](https://gis.ngdc.noaa.gov/arcgis/rest/services/multibeam_footprints/MapServer/0) returned no intersections in that same box. An [excluded GBIF lead](https://www.gbif.org/occurrence/4103885957) lacks depth and has geographic warnings. Link only, no specimen import or coordinates. Other archives including ISA remain open leads. Do not widen the window to populate the illustrated dive.

## Verification and handoff

After [Dive setup](../../README.md#add-the-dive-view), run `pnpm data:regions` and repeat with `--offline`. The importer checks 22 raw hashes, builds a 24,177-byte pack and replaces its pointer last. Browser checks cover the reviewed pointer, digest, schema and mode. Changed source responses require a new review. The cached queries are linked in Sources & search limits. Keep raw and derived bytes local.

Run `pnpm check` and `pnpm test:e2e tests/e2e/regions.spec.ts` with synthetic fixtures. For the complete local pack run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` after the README imports. Physical device and scientific review remain open. Next, vet one telemetry study and one separately credited audio clip under step 6 before exposing playback.
