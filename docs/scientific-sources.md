# Scientific source register

20 December 2026 UTC · [Audit conclusions](decisions/039-scientific-reality.md) · [Field checks and queries](scientific-field-checks.md)

## Reading the register

**In use** means a selected local extract or link exists. **File** means an additional source archive was examined. **Sample** means an API subset was inspected. **Metadata** means access or licensing information was checked without validating the file. **Reference** means a documented candidate or study only. **Hold** flags a specific obstacle. None of the candidates has been integrated.

“Verify” marks incomplete rights, coverage or technical work. Keep such candidates as links until checked. A public download, research article or species name grants no blanket permission for third-party media. Before release, capture the licence and credit for each selected version, data and media separately, modifications, redistribution conditions and date. Review non-commercial, derivative, sensitive and conflicting terms in the intended distribution context. These are engineering decisions for a prototype, not legal clearance.

## Current foundation

Use the [existing provider contracts](sources.md) and [earlier source ledger](decisions/013-source-readiness.md) for field mappings and previously tested access. The new [release comparison](scientific-field-checks.md) takes precedence for drift.

| Source | Check | Supported use | Limits and next step |
| --- | --- | --- | --- |
| [SEANOE canyon v1](https://doi.org/10.17882/105454) | In use | 39,609 input rows → 38,921 representatives. 1,562 positive, 37,156 reported non-detections, 203 review. | CC BY 4.0. Preserve grouping, row lineage, effort, dates and unknown depths. No global extrapolation. |
| [GEBCO 2026](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) and [TID](https://www.gebco.net/gebco-tid-grid) | In use | 34,560 regional and 1,036,800 global elevation and source pairs. Code 11 multibeam, 40 gravity-guided interpolation, 41 algorithmic interpolation. [North Pacific](decisions/044-regional-evidence.md) adds 2,304 pairs including 17 sounding-constrained cells (44). | Keep version pairs and [prescribed credit](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use). Display WMS images separately. Unsuitable for navigation. |
| [IHO-IOC GEBCO Gazetteer](https://www.gebco.net/data-products/undersea-feature-names) | In use | 5,477 geometries → 5,358 feature IDs. | Carry naming authority and attribution. Retain all geometries. Never treat a representative vertex as a habitat boundary. |
| [WoRMS](https://www.marinespecies.org/rest/) | In use | Scientific names, accepted AphiaIDs and synonyms for the selected taxa. | Use [service rules](https://www.marinespecies.org/aphia.php?p=webservice), preserve citations and unresolved names. No image rights inferred. |
| [OBIS](https://manual.obis.org/citing) | In use | Gulf of Lion 5,502 → 1,447 retained from 16 datasets, 4,054 excluded on rights, one outside selection. Separate global grids. | Dataset attribution allowlist. Inspect record terms and original [presence and absence semantics](https://manual.obis.org/darwin_core.html). Two grids need review. |
| [NOAA deep-sea corals](https://deepseacoraldata.noaa.gov/data) | In use · Hold | Monterey 80,550 → 20,656 selected records, 59,894 outside selection. | Repeat import returned 404. Retain 25 source credits and precision. Check sensitivity. The regional deep-coral selection does not describe the shallow kelp scene. |
| [EMODnet EUSeaMap](https://emodnet.ec.europa.eu/en/seabed-habitats) | In use | 2025 predicted habitat and confidence imagery. | CC BY 4.0 for the selected product. Review changed WMS pixels. Acquire categorical data plus confidence before analytical joins. |
| [Argo GDAC](https://argo.ucsd.edu/data/how-to-use-argo-files/) | In use | Three 2022 casts with 42, 502 and 40 complete levels. Measured pressure and adjusted temperature and salinity. | Keep [credit](https://argo.ucsd.edu/data/acknowledging-argo/), QC and pressure-to-depth method. No continuous coverage or oxygen in this release. |
| [Mediterranean physics](https://data.marine.copernicus.eu/product/MEDSEA_MULTIYEAR_PHY_006_004/description) | In use | Three daily mean potential-temperature slices, 18 levels, 3,342 usable and 3,858 masked samples per day. | Follow [Copernicus credits](https://help.marine.copernicus.eu/en/articles/4444611-citing-copernicus-marine-products-and-services). Keep model fields separate from in situ temperature. |
| [ONC deployments](https://data.oceannetworks.ca/OpenAPI) and [DORI-ONC](https://huggingface.co/datasets/DORI-SRKW/DORI-ONC) | In use | Three CC BY 4.0 clips from 59,442 index entries and a fourth metadata-only deployment. | Retain device, clock, edit and station credits. Full ONC API account path untested. No species assignment from ambience. |
| [Ifremer CALADU](https://archimer.ifremer.fr/doc/00837/94941/102542.pdf) | In use · Hold | Expedition chronology and report link. | Footage rights, vehicle track and clock alignment pending. Do not turn footage into synchronized observations from a report alone. |

## Reef, kelp and animal evidence

| Source | Check | Supported use | Limits and next step |
| --- | --- | --- | --- |
| [Allen Coral Atlas](https://allencoralatlas.org/resources/) | In use | [Maldives study](decisions/043-reef-map.md) from two public classification layers. 2022 map update. | CC BY 4.0. No imagery. Local classification year, confidence and depth unspecified. |
| [ESA WorldCover 2021](https://doi.org/10.5281/zenodo.7254221) | In use | 10 m v200 land screen for the Maldives study. | CC BY 4.0. Withhold marine readings on conflicting shoreline cells. |
| [NOAA Coral Reef Watch](https://coralreefwatch.noaa.gov/product/5km/index_5km_dhw.php) | Reference | Daily 5 km accumulated heat stress in °C-weeks. | Verify product credit, date and wet-cell flags. Discovery endpoint timed out. Use an optional stress layer. Bleaching requires separate observations. |
| [MERMAID](https://datamermaid.org/frequently-asked-questions) | Reference | Benthic transects, fish belts, habitat complexity and bleaching surveys. | Public, summary-only and private policies vary by project. Verify site overlap, methods and redistribution. Preserve aggregates as aggregates. |
| [Reef Life Survey and NRMN](https://portal.aodn.org.au/details/9c766140-9e72-4bfb-8f04-d51038355c59) | Reference | Structured reef fish abundance and biomass. | Legacy collection is superseded. Use the linked current NRMN collection, verify licence and sampling area, and distinguish off-transect observations. |
| [NOAA NCRMP](https://coralreef.noaa.gov/topics/national-coral-reef-monitoring-program/data) | Reference | US coral reef monitoring across biological and environmental themes. | Future US destination only. Select an actual survey footprint with its protocol, credits and year. No transfer to Maldives. |
| [AIMS long-term monitoring](https://www.aims.gov.au/research-topics/monitoring-and-discovery/monitoring-great-barrier-reef/long-term-monitoring-program) | Reference | Great Barrier Reef time comparisons. | Verify release and method changes. Select an Australian destination separately. No assumed global trends. |
| [GBIF](https://www.gbif.org/citation-guidelines) | Reference | Supplement museum and occurrence records through a DOI-backed download. | Preserve constituent licences, event IDs and withheld coordinates. Follow [sensitivity guidance](https://docs.gbif.org/sensitive-species-best-practices/en/). Resolve overlap with OBIS and iNaturalist before counting. |
| [Maldives iNaturalist subset via OBIS](https://doi.org/10.17031/0bbcjx) | Sample · Hold | Regional leads for day octopus and reef manta. | Mixed rights and mapping anomalies detailed in field checks. No embedded photographs or precise den claims. |
| [Octopus background matching](https://pubmed.ncbi.nlm.nih.gov/22649542/) | Reference | Animate a match to selected nearby features. | Behavioural reference only. Author original patterns. Unverified timing, local colour and diver reactions stay artistic. |
| [Day and night reef study](https://doi.org/10.1002/ecy.4477) | Reference | Different daytime and nighttime assemblages can inform choreography. | Check study geography, taxa and effort. No universal disappearance schedule, local census or permission for figures. |
| [Kelpwatch](https://kelpwatch.org/methodology) | Reference | Surface canopy estimates from Landsat and Planet. | Check individual layer terms, cloud and seasonal coverage. Distinguish derived canopy area from submerged biomass, 3D geometry and raw imagery. |
| [California kelp forest monitoring](https://doi.org/10.25494/P6/MLPA_kelpforest.9) | In use · Hold | [Five field dates](decisions/044-regional-evidence.md) matched to 54 size classes. | Preserve the conflicting OBIS date. Selected transects cannot establish trends. CC BY 4.0. |

## Seafloor, deep sea and boundaries

| Source | Check | Supported use | Limits and next step |
| --- | --- | --- | --- |
| [WHOI East Pacific Rise archive](https://ipt-obis.gbif.us/resource?r=whoi_epr_deepseavents_speciescounts) | In use | CC BY 4.0. [Local vent study](decisions/042-vent-samples.md) with 52 recoveries and all 3,536 count rows. | v1.1 only. Separate deployment and recovery dates. Do not combine with OBIS copies. |
| [InterRidge 3.4](https://doi.org/10.1594/PANGAEA.917894) | Metadata · Hold | Vent-field inventory with versioned site context. | CC BY-NC-SA 4.0. Check compatible use before derivation. Separate inferred from confirmed activity. A field location cannot place a chimney. |
| [OOI Axial Seamount](https://oceanobservatories.org/streaming-underwater-video/) | Reference | Instrumented vent imagery for a separate site study. | Check timestamp, camera availability and video terms. Axial footage is geographically distinct from the East Pacific Rise. |
| [USGS Monterey 2 m raster](https://data.usgs.gov/datacatalog/data/USGS%3A556f868fe4b0d9246a9fd0a6) | Reference | Test a high-resolution terrain patch with an explicit footprint. | Verify survey epoch, CRS, datum, update and attribution. A 2 m pixel does not give 2 m accuracy or kelp coverage. |
| [MBARI repeat bathymetry](https://www.mbari.org/data/monterey-bay-coordinated-canyon-experiment-cce-repeat-mapping-bathymetry/) | Reference | Compare surveyed Monterey canyon-floor surfaces. | Check file access and reuse individually. Register surveys and uncertainties before any change map. |
| [EMODnet Bathymetry](https://emodnet.ec.europa.eu/en/bathymetry) | Reference | European terrain and high-resolution areas for the canyon. | Pin DTM edition, provenance, vertical datum and reuse rules. Check overlap before resampling or blending with GEBCO. |
| [NOAA NCEI bathymetry](https://www.ncei.noaa.gov/maps/bathymetry/?layers=multibeam) | Reference | Discover cruises, survey tracks and multibeam sources. | Review contributor terms and processed soundings, then grid with quality masks. A ship track is not a sonar footprint. |
| [ISA DeepData](https://isa.org.jm/deepdata-database/about-deepdata/) | Reference | Search abyssal biological and environmental surveys around the North Pacific waypoint. | Check public subset, exact bounds, contractor restrictions, taxonomy and duplicate OBIS events. No local match established. |
| [MBARI whale falls](https://www.mbari.org/news/whale-falls-islands-of-abundance-and-diversity-in-the-deep-sea/) | Reference | Documented comparison to the fictional skeleton. | Link to the study. Verify media separately. No inference of co-location with a vent or lander. |
| [Marine Regions](https://marineregions.org/eez.php) | Reference | Optional maritime jurisdiction overlays. | Verify version, terms and disputed geometry. Keep legal boundaries distinct from survey edges, habitats and geographic names. |
| [Protected Planet](https://www.protectedplanet.net/en/legal) | Reference · Hold | Possible protected area context. | Review use and redistribution restrictions before any export or offline bundle. Never infer access permission or management effectiveness from a polygon. |

## Water, ice and light

| Source | Check | Supported use | Limits and next step |
| --- | --- | --- | --- |
| [Copernicus GLORYS12V1](https://data.marine.copernicus.eu/product/GLOBAL_MULTIYEAR_PHY_001_030/description) | Reference | Global 1/12° reanalysis, 50 vertical levels. Temperature, salinity and currents for regional context. | Verify subset access, product credit and masks. Rotate velocity into the correct scene frame. Keep the swimming current authored at cave scale. |
| [Copernicus global biogeochemistry](https://data.marine.copernicus.eu/product/GLOBAL_MULTIYEAR_BGC_001_029/description) | Reference | 1/4° hindcast on 75 levels including oxygen and chlorophyll. | Pin product and licence, units, date and grid. Nutrients and oxygen do not identify species. No local oxygen alerts. |
| [BGC-Argo](https://argo.ucsd.edu/data/data-faq/) | Reference | Selected floats with quality-controlled oxygen or optical profiles. | Check adjusted parameters, QC, units and sampling offsets. Follow Argo acknowledgement. Missing sensors stay unknown. |
| [World Ocean Atlas 2023](https://www.ncei.noaa.gov/access/world-ocean-atlas-2023/) | Reference | Long-term climatological comparisons including 1° oxygen fields. | Cite volume, reference period and statistical support. Never silently fill a missing day with climatology. |
| [CalCOFI](https://calcofi.org/data/data-usage-policy/) | Reference | Historical California hydrography and biological surveys. | CC BY 4.0 with attribution. Check station, season, methods and actual Monterey coverage before linking. |
| [NSIDC G02202 v6](https://nsidc.org/data/g02202/versions/6) | In use | [Twelve 2025 monthly values](decisions/044-regional-evidence.md) for one 25 km Baffin Bay cell. | Keep spread, flags and date. Concentration cannot locate cracks, openings or ice thickness. |
| [NASA Aqua MODIS ocean colour](https://developers.google.com/earth-engine/datasets/catalog/NASA_OCEANDATA_MODIS-Aqua_L3SMI) | Reference | Kd at 490 nm in inverse metres as an optional daylight cue. | Verify NASA product revision, credits, cloud and coastal flags. A single spectral value does not determine horizontal visibility, RGB colour or lamp reach. |
| [NOAA solar equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF) | Reference | Compute sun position for a chosen geographic point and UTC instant. | Validate longitude sign, date rollover, twilight and polar conditions against reference cases. Keep simulated time separate. No clock-derived deep-sea sunrise. |
| [NOAA CO-OPS](https://api.tidesandcurrents.noaa.gov/api/prod) | Reference | Station observations and separate predictions where available. | Verify station range, units, time zone, datum and credits. Tide height is not current speed. No extrapolation to Maldives. |

## Migration, sound and human history

| Source | Check | Supported use | Limits and next step |
| --- | --- | --- | --- |
| [Garrigue et al. South Pacific](https://doi.org/10.5061/dryad.hh205) | Metadata · Hold | CC0 humpback dataset. [Study](https://doi.org/10.1098/rsos.150489). | File requests failed. Verify raw versus fitted positions, error class, timestamp and track identity. No family relationships inferred. |
| [Australian Antarctic Data Centre](https://data.aad.gov.au/metadata/records/AAS_2941_humpback_whale_satellite_tracks_AWE_2010) | Metadata | Antarctic humpback tag study, 2009–10. | CC BY 4.0 with specified citation. Validate actual files, fix filtering and sensitive location policy. Separate migration map from cinematic pod. |
| [Movebank](https://www.movebank.org/cms/movebank-content/data-repository) | Reference | Published study releases for track exploration. | Review individual study permissions and embargoes. Public map visibility does not grant data access. |
| [IMOS acoustic telemetry](https://imos.org.au/acoustic-telemetry-data) | Reference | Tagged animal detections at receivers. | Verify project terms, citation, deployment window, false detections and receiver effort. Do not interpolate a continuous track or play detections as whale calls. |
| [Arctic sperm whales](https://zenodo.org/records/13879843) | Metadata · Hold | Study context only. | Restricted files. No simulated trajectory presented as data. |
| [NOAA NCEI passive acoustics](https://www.ncei.noaa.gov/products/passive-acoustic-data) | Reference | Potential deployment-specific sound windows. | Verify provider credits, rights, instrument response, time, calibration and detection provenance. Playback gain does not measure source level. |
| [Watkins archive](https://www.whoi.edu/press-room/news-release/historic-marine-mammal-sound-archive-now-available-online/) | Reference | Species listening references for the field guide. | Confirm clip rights and identification. Keep historical recordings separate from tagged positions. |
| [FishSounds](https://fishsounds.net/how-to-cite.js) | Reference · Hold | Fish sound catalogue and original studies. | CC BY-NC 4.0 terms and source-specific citations. Link until intended use and individual rights are resolved. |
| [NOAA Ocean Exploration](https://oceanexplorer.noaa.gov/data/access/) | Reference | Dive summaries, ROV video and expedition metadata. | Inspect each credit and timebase. Require position and depth synchronization plus edit history before replay. No blanket rights assumption for partners. |
| [FathomNet](https://www.mbari.org/data/fathomnet/) | Reference | Annotated imagery for morphology and identification review. | [Terms vary by media and annotation](https://www.fathomnet.org/terms). Resolve attribution, derivative and commercial restrictions separately. |
| [USS Monitor sanctuary](https://monitor.noaa.gov/shipwrecks/uss_monitor.html) | Reference | A documented wreck and 3D reference, separate from SeaWatch fiction. | Verify asset licence and heritage protections. Avoid precise site guidance. No borrowing of a real crew identity for invented tapes. |
| [NOAA AWOIS](https://nauticalcharts.noaa.gov/data/wrecks-and-obstructions.html) | Hold | Historical reference only. | Retired service. Do not build a new live dependency or treat a position as proof of identity, safe access or current condition. |
