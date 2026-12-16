# 004 · Canyon water profiles and sections

This is a regional preview. C01–C03 have working demonstrations. Keep the broader A08 review gate and C04 immersive work open. No account, external browser calls or generated data in Git are required. The app reads a second SHA-256 checked JSON release after the canyon snapshot. A failed or mismatched release blocks Dive while the other routes remain independent. Old canyon links use the dive query field for survey search, so the separate route is `?view=dive`.

## Water release

Selected three ascending profiles from the [GDAC index](https://data-argo.ifremer.fr/ar_index_global_prof.txt.gz) in the pilot bounds for comparison on three days. This selection cannot characterize seasonality or long-term change. The [Argo data](https://doi.org/10.17882/42182) were collected and made freely available by the International Argo Program and the national programs that contribute to it.

| Float and cycle | UTC day | Input levels | Complete adjusted triples |
|---|---|---:|---:|
| 6901250 / 337 | 2022-04-02 | 42 | 42 |
| 6903019 / 187 | 2022-04-24 | 502 | 502 |
| 6901250 / 352 | 2022-06-16 | 40 | 40 |

The pinned core files use profile index 0, delayed mode and position and time QC 1. Per-variable adjusted QC must equal 1. Masked values remain null. Each level holds positive depth in metres, adjusted pressure in dbar, in situ temperature in °C, practical salinity and potential temperature referenced to 0 dbar in °C. TEOS-10 GSW computes negative z from pressure and latitude, Absolute Salinity from practical salinity, pressure and position, then potential temperature. Retain the adjusted inputs and the raw source links for audit. Only potential temperature has a model overlay. The profiles lack oxygen. Sample connectors are visual guides. Argo is a point in time and the model is a daily mean. The time offset uses UTC day start. Model assimilation may include observations, so agreement is not an independent validation.

Generated using E.U. Copernicus Marine Service Information. The [Mediterranean Sea Physics Reanalysis](https://doi.org/10.48670/mds-00375) exposes a [public time-chunked Zarr asset](https://stac.marine.copernicus.eu/metadata/MEDSEA_MULTIYEAR_PHY_006_004/cmems_mod_med_phy-temp_my_4.2km_P1D-m_202511/dataset.stac.json). Use that versioned asset directly for this small extract. Pinned metadata fixes the chunk layout, coordinates, units and encoding. The importer takes 18 native thetao levels from 1.02 to 1,486.67 m on each date, ordered shallow to deep. Each date has 3,342 valid cells of 7,200 across a 25 × 16 grid with a latitude margin. Invalid values outside 1–40 °C remain gaps. Sample the nearest horizontal cell with no search for a wet neighbour. Colours saturate at 13 and 20 °C. Local GEBCO relief and the coarse model mask can differ. The section clips bands at the local bed. A deeper map selection can remain visible at sea while descent stops at the last available level above the cursor bed.

Checked the reanalysis directly at native surface grid index (longitude 227, latitude 295). Daily values in date order round to 13.47159, 13.80861 and 21.96747 °C. Coastal index (216, 301) was fill on all dates. A clean fetch reproduced the cached 189,308-byte release with SHA-256 `8419a147227fde80dd9b3edd0a951f84057dc7a7da9726da2d7e699653c473c1`. Reassess source changes before updating pins. Upstream files can be revised or retired.

## Section

Sample a WGS84 geodesic at up to 350 m intervals with at most 2,048 samples. Land and missing grid cells interrupt the section. Projection of the regional survey uses nearest points on the short segments in UTM 31N with round end caps. Corridor width is full width in metres. The displayed corridor is approximate. Elevation and reported depth remain separate in the export. Overlapping dots share a display pixel by status. The list shows up to 30 closest records by along-track distance per depth group. The CSV includes all matches and their source row IDs. The historical survey and modern water profiles describe different visits.

## Verification and next work

Run the README imports, `pnpm check`, `pnpm test:e2e` and `pnpm build`. CI uses synthetic water data and tests gaps, missing casts, corrupt data, coordinates, touch drawing, keyboard controls and export. Real layouts inspected at 1440 × 900 and 390 × 844. Live provider parsing requires the separate Python environment.

Next complete C04 profiling and accessible descent review before adding optional immersive effects. Revisit A08 with a pilot user. Global transect drawing, continuous time coverage, oxygen, cross-release permalinks and a public deployment are outside this preview.
