# Field checks and release differences

20 December 2026 UTC · [Audit conclusions](decisions/039-scientific-reality.md) · [Source register](scientific-sources.md)

## Fresh import versus the reviewed release

Ran `pnpm audit:sources` in isolation from the application cache. Run began 02:15:39 UTC. It exited **1 for review**. The four importers built their outputs. Pilot, Dive and Sound passed. Life differed in three fields. Eight supplemental checks passed for SEANOE, GEBCO, EMODnet, Argo, Copernicus, NOAA, ONC and Ifremer. These checks cover selected files or metadata, not every endpoint, permission or scientific interpretation.

**Repeat at 12:56:24 UTC.** Ten checks passed, two failed. NOAA's [metadata URL](https://www.ncei.noaa.gov/erddap/info/deep_sea_corals/index.json) returned HTTP 404 with an unknown dataset ID. The Monterey CSV request also returned 404, stopping the clean Life import. This prevents a second comparison of Life outputs. The [provider portal](https://deepseacoraldata.noaa.gov/data) was reachable and still listed ERDDAP. This could be temporary. The retained Monterey CSV still matched SHA-256 `13ebc657f9d60f266a0ec5fe707684f7e0c39fa4ac508812f435ea8b34605226`. Keep that cache. Recheck service status, then assess [NCEI accession 0145037](https://www.ncei.noaa.gov/archive/archive-management-system/OAS/bin/prd/jquery/accession/details/145037) for a version-matched source. Equivalence is unverified. Never substitute a different release silently.

A separate automated check of 72 external links returned 65 HTTP 200 responses. The PubMed study returned 203. CalCOFI, the day/night paper, the humpback paper and GBIF citation guidance returned 403. The AIMS request did not return an HTTP status. NOAA's HTML dictionary returned 404. These reachability checks do not confirm content or imply withdrawal. Recheck manually before public release.

The local Life manifest `c81577db…` matched the full [comparison signature](source-baseline.json). The fresh Life manifest was `a851f814…`. Local pilot revision `357a5ec1…` stayed pinned. The [earlier ledger](decisions/013-source-readiness.md) describes a previous release. Always check the active manifest.

| Compared asset | Reviewed | Fresh | Impact |
| --- | --- | --- | --- |
| [Sea sparkle, 109921](https://api.obis.org/v3/occurrence/grid/3?taxonid=109921) | 1,184 cells · 59,399 records | 1,181 · 59,383 | Three cells disappeared from the response and three shared cells changed counts. |
| [European hake, 126484](https://api.obis.org/v3/occurrence/grid/3?taxonid=126484) | 319 cells · 226,828 records | 319 · 225,358 | 73 shared cells changed counts. |
| All seven [encyclopedia grids](decisions/028-encyclopedia.md) | 2,614 taxon-cell rows · 794,383 summed counts | 2,611 · 792,897 | Five unchanged signatures. These are aggregate provider counts, not deduplicated animals. |
| EUSeaMap 2025 habitat WMS | SHA-256 prefix 70742fad | 09efeb6b | 4,306 of 1,350,000 pixels differ, including 254 alpha changes. Changed pixels under 18 of 1,447 regional OBIS rows and 0 of 38,921 SEANOE representatives. Confidence image unchanged. |

No cause established. Record corrections, changing aggregation, map styling or service rendering need investigation. Do not equate pixel differences with changed benthic habitat. Recheck the layer legend and service revision, compare dated dataset inventories and repeat identical requests before changing any baseline. Retain the old pack for comparisons.

### Reproduce the comparison

Follow the [README prerequisites](../README.md#live-source-audit). Keep all raw data in ignored storage. The command prints a new audit directory. The pixel and grid comparisons below require a completed Life import, as in the first run. On a failed download inspect the logs instead. Substitute its path for RUN. The original host directory is not required. Current responses can differ.

```sh
pnpm audit:sources
run=data/audits/RUN
python3 -m tools.audit_sources --compare "$run/report.json"
python3 -m tools.review_habitat "$run/data/life/eusm2025_msfd_full.png"
python3 - "$run" <<'PY'
import json, sys
from pathlib import Path
from tools.audit_sources import read, asset, life_signature
local = Path("data/public/life")
print("Local matches baseline", life_signature(local) == read(Path("docs/source-baseline.json"))["life"])
def grids(folder):
    manifest = read(folder / read(folder / "latest.json")["file"])
    return json.loads(asset(folder, manifest["grids"], True))
a, b = grids(local), grids(Path(sys.argv[1]) / "data/public/life")
assert a.keys() == b.keys()
for key in sorted(a):
    x, y = [{(i,j):n for i,j,n in obj[key]["cells"]} for obj in (a,b)]
    print(key, len(x), sum(x.values()), len(y), sum(y.values()),
          len(x.keys()-y.keys()), len(y.keys()-x.keys()),
          sum(x[k] != y[k] for k in x.keys() & y.keys()))
PY
```

## Five independent destination screens

Queried [OBIS v3](https://api.obis.org/v3/) using an explicit rectangle of ±0.10° longitude and latitude around each [editorial waypoint](../packages/science/biomes.ts). Totals come from the API, with no date, quality, presence, depth or rights filter. The first five results at most were inspected per query except where a full pull is stated. The rectangles differ in physical area, particularly at high latitudes. These are **discovery searches**, unsuitable for comparing richness, population, effort or scientific coverage. Sample order is arbitrary. No substitutions from nearby regions.

| Window centre, longitude and latitude | All rows | Focal query totals | What we can responsibly do |
| --- | --- | --- | --- |
| Maldives · 73.14, 5.17 | [1,274](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%2873.04+5.07%2C73.24+5.07%2C73.24+5.27%2C73.04+5.27%2C73.04+5.07%29%29&size=5) | [Octopoda · 10](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%2873.04+5.07%2C73.24+5.07%2C73.24+5.27%2C73.04+5.27%2C73.04+5.07%29%29&size=5&scientificname=Octopoda), [Mobula alfredi · 12](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%2873.04+5.07%2C73.24+5.07%2C73.24+5.27%2C73.04+5.27%2C73.04+5.07%29%29&size=5&scientificname=Mobula+alfredi) | Regional references only. The global grid sample near this pin is −298 m. Select a verified shallow reef polygon before claiming habitat alignment. |
| Monterey · −121.91, 36.64 | [2,558,430](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-122.01+36.54%2C-121.81+36.54%2C-121.81+36.74%2C-122.01+36.74%2C-122.01+36.54%29%29&size=5) | [Macrocystis pyrifera · 215,798](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-122.01+36.54%2C-121.81+36.54%2C-121.81+36.74%2C-122.01+36.74%2C-122.01+36.54%29%29&size=5&scientificname=Macrocystis+pyrifera), [Zalophus californianus · 2,930](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-122.01+36.54%2C-121.81+36.54%2C-121.81+36.74%2C-122.01+36.74%2C-122.01+36.54%29%29&size=5&scientificname=Zalophus+californianus) | Kelp monitoring warrants a date audit. These totals cannot size a rendered forest or establish a sea lion route. |
| Baffin Bay · −65, 73 | [2](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-65.10+72.90%2C-64.90+72.90%2C-64.90+73.10%2C-65.10+73.10%2C-65.10+72.90%29%29&size=5) | [Delphinapterus leucas · 0](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-65.10+72.90%2C-64.90+72.90%2C-64.90+73.10%2C-65.10+73.10%2C-65.10+72.90%29%29&size=5&scientificname=Delphinapterus+leucas) | Both returned taxa were birds, Alle alle and Fulmarus glacialis. Keep the beluga illustrative. Seek a seasonal survey with spatial disclosure controls. |
| East Pacific Rise · −104.29, 9.83 | [9,611](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-104.39+9.73%2C-104.19+9.73%2C-104.19+9.93%2C-104.39+9.93%2C-104.39+9.73%29%29&size=5) | [Riftia pachyptila · 25](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-104.39+9.73%2C-104.19+9.73%2C-104.19+9.93%2C-104.39+9.93%2C-104.39+9.73%29%29&size=5&scientificname=Riftia+pachyptila) | Two preserved-specimen records with bounded depths led to a verifiable primary archive. |
| North Pacific · −141, 13 | [0](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-141.10+12.90%2C-140.90+12.90%2C-140.90+13.10%2C-141.10+13.10%2C-141.10+12.90%29%29&size=5) | [Cnidaria · 0](https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%28-141.10+12.90%2C-140.90+12.90%2C-140.90+13.10%2C-141.10+13.10%2C-141.10+12.90%29%29&size=5&scientificname=Cnidaria) | No matching OBIS rows in this window. This does not establish an empty seabed or an absence of scientific expeditions. |

Each linked count is a live request. To repeat the larger screens change `size=5` to `size=2000` for Maldives and `size=100` for the *Riftia* query. Require the number of unique OBIS IDs to equal the reported total before calling a pull complete. Where totals exceed the page size, paginate or label the page a sample. Preserve original query, date, checksum, flags and provider attribution. See [OBIS citation guidance](https://manual.obis.org/citing).

### Maldives · a real regional lead with a hard limit

The full pull returned 1,274 unique OBIS IDs. None supplied minimum or maximum depth. The ten octopus and twelve manta IDs are subsets of the same pull. They must not be added again. Source response SHA-256 `208cd768a2c33d359289e166691f6443db3a35d90f415462d21956bdb6f30a4d`.

| Dataset checked in OBIS | Rows | Reuse decision for this audit |
| --- | --- | --- |
| [iNaturalist marine subset v2](https://doi.org/10.17031/0bbcjx) · [metadata](https://api.obis.org/v3/dataset/eaea291a-1e1d-4382-b86f-ac3cc15b8d5a) | 1,269 | Dataset CC BY-NC 4.0. Row labels include CC0 and CC BY. Hold for scope review. All 1,269 occurrenceStatus values start with a taxonomic URN. Review the mapping before interpreting presence. |
| [Observation.org marine subset](https://api.obis.org/v3/dataset/ae3aa69a-bbb1-4951-8d4d-dd8938f0a8be) | 4 | Dataset CC BY-NC 4.0. Outside the existing attribution-only filter. |
| [Australian Museum malacology collection](https://api.obis.org/v3/dataset/58bb5aa2-2939-48d5-9015-b18706e26425) | 1 | Dataset CC BY 4.0. A 1991 Tambja record at genus level with no depth. Neither a mantle colour reference nor an octopus. |

Across these datasets the record-level fields showed 1,001 BY-NC, 168 CC0, 104 BY and one missing. The existing [regional importer](../pipelines/seawatch/life.py) checks dataset rights. A new mixed-source adapter should retain both levels and review exceptions before bundling. No commercial intent is assumed. Media require independent permission.

- All ten octopus results were *Octopus cyanea*. [WoRMS 210788](https://www.marinespecies.org/rest/AphiaRecordByAphiaID/210788) returned accepted. Nine rows carried BY-NC. The one CC0 row carried both NO_DEPTH and ON_LAND with 316 m reported uncertainty. Five of ten were flagged ON_LAND. Do not snap these positions to a convenient reef.
- All twelve *Mobula alfredi* rows were BY-NC with NO_DEPTH and stated coordinate uncertainty of 31,384–31,389 m. This exceeds the half-width of the window. An animal crossing in the scene is a reconstruction.
- **Design consequence.** A pattern-matching animation can cite [field experiments](https://pubmed.ncbi.nlm.nih.gov/22649542/). A change in the reef community after dark can cite [day–night research](https://doi.org/10.1002/ecy.4477). Neither source specifies a local den, a nightly octopus arrival, a luminous event or an exact fish count.

### Monterey · a time mismatch worth catching

All five sampled kelp records from [Carr and colleagues](https://doi.org/10.25494/P6/MLPA_kelpforest.9) share eventDate 2023-11-30. Their event identifiers contain strings resembling dates in 2001, 2010, 2011, 2012 and 2019. One had NO_DEPTH. The first had 8.2 m depth and 250 m positional uncertainty. This is a question for the [dataset provider](https://api.obis.org/v3/dataset/a6155d3d-48b8-4778-83aa-776b459a75d1), not proof of an error. Verify actual field dates and sampling effort before seasonal playback. Do not parse a replacement date out of an ID.

### East Pacific Rise · the strongest new candidate

The full *Riftia* pull returned 25 unique IDs from four datasets. Twenty-two had NO_DEPTH. One [Ocean Genome Legacy](https://api.obis.org/v3/dataset/9d629feb-ba03-4a83-908c-794d94d30531) row supplied only the minimum, 2,615 m. It must remain one-sided. Two preserved-specimen rows linked to the [WHOI event archive](https://ipt-obis.gbif.us/resource?r=whoi_epr_deepseavents_speciescounts). The primary archive includes the zeros that are missing from this species query.

**Primary evidence.** Lauren Mullineaux and Susan Mills, WHOI, with metadata by Stace Beaulieu, East Pacific Rise colonization surfaces, 1998–2017, Darwin Core archive v1.1. [Metadata and CC BY 4.0 terms](https://ipt-obis.gbif.us/eml.do?r=whoi_epr_deepseavents_speciescounts) · [original counts](https://doi.org/10.26008/1912/bco-dmo.733173.2) · [sampling events](https://doi.org/10.26008/1912/bco-dmo.733210.3). The OBIS dataset citation field was null. Retain the primary attribution and confirm the preferred citation before distribution.

- **Reconciliation.** 52 unique events, 3,536 unique occurrence IDs = 851 present + 2,685 absent. All 260 measurement rows joined. Zero orphan rows, zero event-date disagreements and zero mismatches between reported absence and count zero. There are 66 scientific-name strings. Polynoidae and Polychaeta each recur twice per event. Never use name alone as an occurrence key or call this 66 identified species.
- **Two matching records.** For *Riftia pachyptila* there are two positive rows and 50 sample-specific non-detections. Both positives report 2,500–2,510 m and 50 m horizontal uncertainty. Event Pre-H-187-3.1 on 15 May 1998 recorded one individual and 3.1 °C recovery temperature. Event 22-H-96-10 on 18 November 2007 recorded two and 10 °C. These measurements belong to sampler recovery, not vent-fluid temperature or regional means.
- **Interpretation.** Recovery events span multiple locations and different sampler designs before and after the eruption. Retain the actual sites, methods, measurement dates and the literal “Pre” category. Do not infer a before/after causal effect, an adult colony, density per square metre or abundance from one collection. The 25 indexed rows and the archive overlap. Use the archive as the event source.

To reproduce the archive check without changing the app, run this from the repository root. Inspect a changed hash before accepting a new archive.

```sh
mkdir -p data/audits
curl -fsSL 'https://ipt-obis.gbif.us/archive.do?r=whoi_epr_deepseavents_speciescounts' -o data/audits/vent-check.zip
python3 - <<'PY'
from collections import Counter
import csv, hashlib, io, pathlib, zipfile
path = pathlib.Path('data/audits/vent-check.zip')
assert hashlib.sha256(path.read_bytes()).hexdigest() == 'aed6e032d95e3ec3e8938c032e52f92758674db391ea0c10e719371aef33fb22'
archive = zipfile.ZipFile(path)
def rows(name):
    with io.TextIOWrapper(archive.open(name+'.txt'), encoding='utf8') as f:
        return list(csv.DictReader(f, delimiter='\t'))
events, occ, measures = map(rows, ['event','occurrence','extendedmeasurementorfact'])
by_id = {r['id']:r for r in events}
assert len(events) == len(by_id) == 52 and len(measures) == 260
assert len(occ) == len({r['occurrenceID'] for r in occ}) == 3536
assert all(r['id'] in by_id for r in occ + measures)
assert all(r['eventDate'] == by_id[r['id']]['eventDate'] for r in occ)
assert all((int(r['individualCount']) == 0) == (r['occurrenceStatus']=='absent') for r in occ)
for group in [occ, [r for r in occ if r['scientificName']=='Riftia pachyptila']]:
    print(Counter(r['occurrenceStatus'] for r in group))
PY
```

### Other access tests

- Dryad returned a CC0 dataset record and a file index for [Garrigue et al.](https://doi.org/10.5061/dryad.hh205). Version 11179 lists a 73,744-byte CSV and a README. The file API returned HTTP 401 and the public file links returned 403 here. No tracking positions were validated. The [alternative Antarctic metadata](https://doi.org/10.4225/15/5ae67dbd96e55) describe CC BY 4.0 tracks. The track files remain untested.
- [Arctic sperm whale telemetry](https://zenodo.org/records/13879843) returned restricted access and no downloadable files through the public metadata request despite a CC BY licence label. Access and reuse are separate decisions.
- The [InterRidge metadata](https://api.datacite.org/dois/10.1594/PANGAEA.917894) returned CC BY-NC-SA 4.0. Keep it as a reference pending compatibility review. A NOAA CoastWatch ERDDAP discovery query for heat stress timed out after 25 seconds. The Coral Reef Watch product is documented, but no local cell was validated.
