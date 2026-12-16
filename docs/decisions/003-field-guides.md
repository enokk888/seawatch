# 003 · Regional field guides and global relief

## Reproduce the preview

Run `pnpm data:life` after installing the locked packages. The command builds both guides and a world overview. The root canyon page has a separate `pnpm data:pilot` import. The two archives never contribute to a combined count. CI uses local mock assets and never contacts the providers.

The builder downloads raw inputs to data/life. It writes immutable assets and a manifest under data/public/life. A browser requests only the chosen region. The build and browser validate the same schemas. The browser checks the manifest, regional pack and canvas layer bytes against SHA-256 names. The latest pointer changes after both validated regions have been written. Retain prior assets to keep snapshot links usable.

Use a new empty cache directory for refreshes. Run the following from the repository root with a distinct directory name for each refresh.

```sh
python3 -c 'from pathlib import Path; from pipelines.seawatch import life; life.CACHE=Path("data/life-refresh-01"); life.main()'
```

Compare provider revisions, citations, record counts, licence exclusions and layer metadata before distributing a new snapshot. The application is a local research preview. The public hosting gates in [decision 002](002-release-checks.md) remain open.

## Source and selection ledger

| Source | Local evaluation on 15–16 December 2026 |
| --- | --- |
| [WoRMS REST](https://www.marinespecies.org/rest/) | Batched 41 AphiaIDs including two historical names. Exact accepted species matches only. Unresolved IDs go into the review list. Original labels remain on individual observations. The Sources panel and species profile credit WoRMS and the relevant taxonomic authority. |
| [OBIS occurrence API](https://api.obis.org/v3/) | Queried 20 candidate taxa within 3.05–3.8° E and 42.25–42.75° N. Six cursor pages yielded 5,502 records. Excluded 4,054 on dataset rights and one outside the exact ID selection. Retained 1,447 records from 16 datasets and 12 species. Licence checks accept only the explicitly recognized CC BY strings. See Sources for the dataset links. |
| [NOAA ERDDAP](https://www.ncei.noaa.gov/erddap/info/deep_sea_corals/index.html) | NOAA Deep Sea Coral Research and Technology Program version 20260416-1. Selected 20 coral and sponge species from 80,550 rows in the Monterey window (122.30–121.85° W, 36.55–36.85° N). Retained 20,656 distinct catalog records. The extract is checksum-pinned. Each record links to the NOAA service and retains its contributing collection citation. |
| [EMODnet Seabed Habitats](https://emodnet.ec.europa.eu/en/seabed-habitats) | EUSeaMap 2025, CC BY 4.0. Matched the MSFD broad habitat WMS layer eusm2025_msfd_full with eusm2025_msfd_bbht_and_eunis2019_conf, at identical 1500 × 900 bounds. Display the provider's legend. Recolour grayscale confidence codes 1, 2 and 3 as low, moderate and high. Keep no-data transparent and reject unexpected codes. |
| [GEBCO](https://www.gebco.net/data-products/gridded-bathymetry-data) | GEBCO Compilation Group (2026) GEBCO_2026 Grid. WMS layers GEBCO_LATEST and GEBCO_LATEST_TID. Global imagery is 2880 × 1440. Regional imagery is contrast adjusted. Origins uses the provider mask for codes 10–17 and 44. Verify the current version in WMS capabilities on refresh. |

The two regions share one accepted species. There are 31 distinct accepted species across 22,103 records. These counts describe the selected archive, with no inference about total diversity, ecological abundance or the absence of organisms. Original observation dates and location uncertainties vary. Generic group names and short English labels aid browsing. The scientific names and authorities identify the taxa.

## Verification and limits

- A fresh download returned the same observation arrays, maps and record counts. WoRMS changed its access dates at midnight, so the two manifests have different digests. Both are valid snapshots. The synthetic and real archives are kept separate.
- A search for either Lophelia pertusa or Madrepora pertusa reaches Desmophyllum pertusum. Records keep the source's original identification. The separate SEANOE observations have no effect on the OBIS totals.
- Co-occurrence counts distinct shared event IDs within a single source key. Empty and placeholder events are ignored. NOAA source keys also include a citation digest. Two records sharing a point alone do not establish co-occurrence.
- The model layers support visual comparison only. The site makes no analytical habitat assignment to observations. The world surface is a textured sphere. The [B04 update](010-world.md) adds local contours, sampled terrain, vertical exaggeration and undersea feature search from the World map.
- Shared links pin the regional snapshot, active layer, species or search, and selected record. Regional pan and zoom reset on reload. B04 links retain the globe centre. Mobile users open the field guide from the map.
