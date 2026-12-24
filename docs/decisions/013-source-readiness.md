# 013 · Source readiness · 16 December 2026

**Decision. Keep the current local preview pinned.** D06 covers the audit of ten source families plus Ifremer. The packaged application works with the reviewed files. One live map requires review, two kinds of outbound links failed automated retrieval, and two access decisions remain open. No automatic release promotion or public deployment.

## Evidence ledger

Verified means that the named data were downloaded and checked for this selection. Link-only means the app points to external material. A successful landing page does not certify access to the underlying files. Checks are point-in-time observations.

| Source | Verified in fresh imports | Boundaries and next gate |
| --- | --- | --- |
| [SEANOE](https://doi.org/10.17882/105454) | [DataCite](https://api.datacite.org/dois/10.17882/105454) version 1 and CC BY 4.0. All 39,609 input rows accounted for across 38,921 representatives. 1,562 positive, 37,156 reported non-detections and 203 in review. Five cruises. | Non-detections apply at sampled points. [Published methods](https://doi.org/10.12681/mms.40914) are link-only. Automated retrieval failed as detailed below. |
| [GEBCO 2026](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) | Matched elevation and TID, 34,560 regional and 1,036,800 global pairs. Registration, checksums and five reference pairs per grid passed. Both WMS aliases still describe 2026. | One HTTP 500 for the global TID request recovered on retry. Future releases need new probes. Retain the [credit and navigation limitations](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use). |
| [IHO-IOC GEBCO Gazetteer](https://www.gebco.net/data-products/undersea-feature-names) | All four pages on three [feature layers](https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/Undersea_Features/FeatureServer) matched. 5,477 geometries yielded 5,358 feature IDs and 119 additional geometries. Challenger Deep search restored the same location and source type. | A representative vertex locates the feature. It cannot establish an extremum or boundary. |
| [WoRMS](https://www.marinespecies.org/rest/) | Batch lookup of 41 names. Both historical coral names resolved to Desmophyllum pertusum, AphiaID 1245747. Taxonomy and [credits](https://www.marinespecies.org/about.php) matched after ignoring only the citation access date. | Public detail pages failed separately. No images or fuzzy matches used. |
| [OBIS](https://api.obis.org/v3/) | Six pages, 5,502 unique rows, 34 dataset lookups. 1,447 retained from 16 datasets and 12 species, 4,054 excluded on rights and one outside the ID selection. All 16 retained dataset links returned HTTP 200. | Conservative CC BY allowlist. Other wording, non-commercial terms and missing terms stay excluded. Presence-only selection. Five undated records explain the 1,442 dated timeline total. No combined counts with SEANOE. |
| [EMODnet Seabed Habitats](https://emodnet.ec.europa.eu/en/seabed-habitats) | WMS 1.1.1 advertised both 2025 layers. Habitat and confidence decoded together at 1,500 × 900. Legend and confidence hashes matched. [Model context](003-field-guides.md) stays separate from observations. | **Review required** for the changed habitat rendering. No analytical habitat class assignment. |
| [NOAA deep-sea corals](https://www.ncei.noaa.gov/erddap/info/deep_sea_corals/index.html) | Version 20260416-1 and CSV checksum matched. 80,550 rows yielded 20,656 distinct records for 20 species with 25 source credits. 59,894 outside selection. Checked CatalogNumber and redistribution statement in the [dictionary](https://www.ncei.noaa.gov/erddap/info/deep_sea_corals/index.json). | Preserve accuracy and date precision. No media or union with OBIS. Review sensitive coordinates before hosting. |
| [Argo GDAC](https://data-argo.ifremer.fr/ar_index_global_prof.txt.gz) | Index contained all three delayed-mode files. Pinned NetCDF, time, position and adjusted QC passed. Profiles 6901250/337, 6903019/187 and 6901250/352 had 42, 502 and 40 complete levels respectively. | Three casts in 2022. No oxygen or continuous feed. Retain [Argo acknowledgements](https://argo.ucsd.edu/data/acknowledging-argo/). |
| [Copernicus Marine](https://data.marine.copernicus.eu/product/MEDSEA_MULTIYEAR_PHY_006_004/description) | STAC matched the public 202511 time-chunked Zarr asset and potential temperature in degrees Celsius. [Dive](004-dive.md) checked all 62 source hashes including Argo. Each day had 3,342 usable and 3,858 masked samples across 18 levels. | Three daily means. Keep model time and temperature definition visible. The public route works without credentials. Authenticated Toolbox access was outside this path. |
| [Ocean Networks Canada](https://data.oceannetworks.ca/OpenAPI) | Four deployment DOI records, three full [DORI-ONC](https://huggingface.co/datasets/DORI-SRKW/DORI-ONC) FLAC hashes, device/time/location checks and per-file CC BY 4.0 labels passed. 59,442 index entries = 3 selected + 59,439 outside selection. Three 15-second clips and spectrograms played locally at normal speed. | Upper Slope South is metadata-only. **Credentials pending** for [authenticated Oceans 3.0 requests](https://oceannetworkscanada.github.io/Oceans3.0-API/Home.html). No stream, account or token used. |
| [Ifremer Archimer](https://archimer.ifremer.fr/doc/00837/94941/102542.pdf) | **Link-only** report matched the indexed PDF hash. [CALADU log](007-expedition-log.md) has eight dates and 562 matching points for PL190-05. Both report references survived packaging. | **Rights pending** for footage. No verified media licence, frame clock or synchronized track. Keep D01 playback disabled. |

## Drift and failed links

The [comparison baseline](../source-baseline.json) describes the retained release. The audit compares accepted rows, dataset credits, taxon cards, exclusions, decoded global grid and names, and individual image digests. WoRMS citation dates changed from 15 to 16 December. Normalization affects comparison only.

Two independent empty-cache builds produced Life manifests `0c753b4d…` and `136b8c27…`. Compared with local `64804339…`, only the normalized field `life.images.habitat` differed. Decoding the identical GetMap request to RGBA and counting pixels with any channel change gave these results.

| Image SHA-256 prefix | Changed pixels against pinned image | Status |
| --- | ---: | --- |
| 70742fad | 0 | Pinned |
| e4902ffc | 1,015 of 1,350,000 | First import and two immediate repeat requests |
| febc34c2 | 1,314 of 1,350,000 | Second import |

The two fresh images differed at 2,224 pixels. Their cause is unconfirmed. Do not interpret this as ecological change or silently loosen checksum checks. Review the provider's source version, styling and rendered extent before accepting a new display snapshot. Use a licensed categorical dataset for analytical comparisons.

Additional outbound GET checks ran separately from the import command. Ten sampled WoRMS detail links returned HTTP 503, including AphiaID 1245747. Stopped the batch after repeated failures. Other detail links remain untested. The article DOI redirected to a journal page returning HTTP 403 to curl. [Crossref](https://api.crossref.org/works/10.12681/mms.40914) confirmed the title and target. Keep the canonical DOI. Retry these links in a later window. All other completed link checks returned HTTP 200, which establishes reachability only. The client can show names, credits and evidence from its local pack during those failures.

## Reproduction and handoff

Follow the [README](../../README.md#live-source-audit) to install the import dependencies and run `pnpm audit:sources`. This is a separate live check outside CI. The run from 17:53 to 17:56 UTC completed all four imports and eight supplemental checks. Eleven checks passed and Life returned review, so the command exited 1. The audit status describes evidence gathered, independent of whether the sources are cleared for publication.

- Fixed a clean-start Dive download failure by creating its cache directory. Bounded the transfer time. Life checks the final HTTP status after curl retries transient errors and rejects HTTP error pages before caching.
- Ran `pnpm check`, `pnpm test:e2e`, `pnpm build`, `python3 tools/preview.py` and `node tools/check-preview.mjs`. 36 TypeScript, 18 Python and 43 Chromium tests passed. Checked the retained ZIP and each clean import in separate disposable builds with external browser requests blocked. Rehearsed rollback with the three retained canyon releases. The fresh builds each contained only one canyon revision.
- Next unblocked work is an EMODnet rendering review and a later retry of citation links. The [pilot gates](006-pilot.md) still require independent accessibility and sensitive-location review and a deployment rehearsal before public release. Keep D01 open pending rights and timing.
