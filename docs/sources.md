# Source integration register

The [16 December 2026 readiness ledger](decisions/013-source-readiness.md) records the current live checks, remaining access gaps and changes against the [reviewed baseline](source-baseline.json). Use the [audit command](../README.md#live-source-audit) before refreshing snapshots. The register below describes provider requirements and proposed refresh schedules.

The [scientific reality audit](decisions/039-scientific-reality.md) traces the immersive scenes to their evidence. See the [five destination checks](scientific-field-checks.md) and [candidate source register](scientific-sources.md) before adding a habitat or refreshing a layer.

The [Maldives window](decisions/043-reef-map.md) combines public Allen Coral Atlas habitat and shape classifications with an independent ESA WorldCover land screen. Both are CC BY 4.0.

See [Life recovery](decisions/040-data-reliability.md) for the retained NOAA extract, repeated OBIS and habitat comparisons and the offline rebuild procedure.

## Common adapter checklist

Implement discover → fetch → validate → normalize → summarize → build assets. Produce a source card with original citation, DOI or landing link, snapshot date, method, licence, modifications, resolution, spatial and temporal scope, limitations and a raw-record locator. Preserve attribution in screenshots, exports and notebooks. Distinguish provider terms from the rights on each underlying dataset or media file. Default unverified rights to metadata and outbound links only. Review derivative and caching permissions before enabling downloads. An adapter with unavailable credentials or unverified rights remains visibly pending.

For each integration save a tiny synthetic success and failure fixture, one live smoke report outside CI, a field mapping, a pinned revision and an expected geographic example. Refresh cadences below are proposed checks for changes. Never replace a pinned snapshot in place.

## Regional pilot

**A03 · [SEANOE](https://doi.org/10.17882/105454)** — Direct [CSV](https://www.seanoe.org/data/00943/105454/data/118191.csv), v1, CC BY 4.0. Check quarterly. Feed survey, event and evidence tables following [the mapping](contracts.md#pilot-transformation). Confirm [DataCite metadata](https://api.datacite.org/dois/10.17882/105454) and methods. Study window [3.33,42.33,3.67,42.67] is a catalog bounding box, not survey coverage. Fit initial camera to actual points with padding. Assert exact audit and five cruise labels. Reject schema drift.

**A04 · [GEBCO grid](https://www.gebco.net/data-products/gridded-bathymetry-data)** — Select a single release of elevation and the companion [TID grid](https://www.gebco.net/gebco-tid-grid). Check [terms and prescribed credits](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use). Prefer a subset or OPeNDAP window with a processing halo. If unavailable, crop a matching regional tile offline. Validate equal shape, pixel registration, axis orientation and resolution. Compare five probe values against the native source, including nodata handling in fixtures. Recheck on release. Display source grid spacing at canyon zoom.

## Life and habitat

**B01 · [WoRMS](https://www.marinespecies.org/rest/)** — Resolve unique names in batches or cached name lookups, follow accepted IDs and store verbatim synonym chains. Review [service conditions](https://www.marinespecies.org/aphia.php?p=webservice). Cache successful and unresolved matches per release. Test historical Lophelia pertusa against its accepted record, plus an ambiguous name. No fuzzy auto-acceptance. Refresh quarterly.

**B04 · [IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net](https://www.gebco.net/data-products/undersea-feature-names)** — Search by name and retain FEATURE_ID. Use the first available geometry to locate a representative vertex and keep the original geometries in the local cache. Check the three feature layers and paired GEBCO overview on refresh. See [decision 010](decisions/010-world.md) for registration, attribution, source checks and limitations.

**B02 · [OBIS](https://www.ioc.unesco.org/en/obis)** — Start with a geographic extract for the Gulf of Lion. Inspect [access methods](https://github.com/iobis/manual-int-dev/blob/master/access.md) and [bulk data](https://github.com/iobis/obis-open-data) for global expansion. Preserve occurrenceID, datasetID, eventID, taxon identifiers, depth ranges, flags, coordinate uncertainty and dataset citation. Verify pagination and completeness. Treat ordinary occurrence records as presence evidence only. Test a marine plant or alga as well as an animal. Flag overlap with SEANOE before combining counts. Monthly.

**B03 · [EMODnet Seabed Habitats](https://emodnet.ec.europa.eu/en/seabed-habitats-1)** — Discover EUSeaMap and corresponding confidence products via [service documentation](https://emodnet.ec.europa.eu/en/emodnet-web-service-documentation). Use GetCapabilities to record layer names, version, CRS and axis order. WMS imagery is for display. Obtain analytical classes from licensed downloadable data. Keep survey polygons and broad-scale models separate. Verify class legends and treat missing confidence as unknown. Check quarterly.

**B05 · [NOAA Deep-Sea Coral Portal](https://deepseacoraldata.noaa.gov/data)** — Use the current CSV and data dictionary. Select a populated US regional window after profiling. Map original IDs, taxon, observation method, date precision, positional accuracy and depth. Review withheld coordinates, media rights and OBIS overlaps. Compare source row counts and a known record against the same snapshot. Quarterly.

## The water column

**C01 · [Argo GDAC](https://argo.ucsd.edu/data/)** — Subset profile index by position and date. Fetch a few NetCDF profiles. Apply the [profile guide](https://argo.ucsd.edu/data/how-to-use-argo-files/) per parameter. For the pilot prefer delayed-mode adjusted good-quality measurements, record excluded levels, position/time QC and fill values. Convert pressure to depth with TEOS-10 using latitude and preserve the original pressure. Test a profile with missing levels and no oxygen variable. Show float ID, date and distance, including when a nearby profile is unavailable. Weekly.

**C02 · [Copernicus Marine](https://marine.copernicus.eu/)** — Select a Mediterranean physics product, pin dataset ID, version, variable and units. Use [Toolbox subset](https://help.marine.copernicus.eu/en/articles/8283072-copernicus-marine-toolbox-api-subset) with [credentials](https://help.marine.copernicus.eu/en/articles/8185007-copernicus-marine-toolbox-credentials-configuration) in a private ingestion job. Start with one temperature slice and profile. Preserve model time, depth levels, grid masks and product class. Compare a native grid sample and a masked coastal point. Distinguish potential and in-situ temperature before comparing Argo. Monthly for historical packs.

## Expeditions and sound

**D01 · [Ifremer Archimer](https://archimer.ifremer.fr/doc/00837/94941/102542.pdf)** — Catalog the CALADU-2021 report, authors and documented sequences. Locate the actual footage and verify reuse separately. Link the report even if the footage is unavailable. Attach clips to a dive only with verified identifiers and timing. Manual refresh.

**D02 · [Ocean Networks Canada](https://data.oceannetworks.ca/OpenAPI)** — The [sound map](decisions/011-sound.md) uses ONC deployment DOIs and three CC BY 4.0 excerpts from [DORI-ONC](https://huggingface.co/datasets/DORI-SRKW/DORI-ONC). The authenticated Oceans discovery and product delivery path remains untested. Keep token in the ingestion environment. Start with station metadata, then a short licensed excerpt, timestamp, audio description and spectrogram. Validate sample rate, playback speed, gaps and credit. No autoplay or inferred species labels. Use an external station link until redistribution is verified. Quarterly.

### Ocean encyclopedia · Worldwide OBIS cells

[OBIS API](https://api.obis.org/) · The [European squid grid](https://api.obis.org/v3/occurrence/grid/3?taxonid=140271) illustrates the seven level 3 requests in [decision 028](decisions/028-encyclopedia.md). The Life import preserves raw responses locally, publishes validated aggregate counts by AphiaID and records the raw hash. The existing regional OBIS licensing and review filters apply only to the regional sample. These global cells retain the provider’s aggregation. Consult [OBIS access and citation guidance](https://manual.obis.org/access.html) and underlying dataset credits before redistribution. No new point locations or occurrence rows are published.

### Regional studies · Three illustrated dives

[MLPA kelp monitoring v9](https://doi.org/10.25494/P6/MLPA_kelpforest.9), [NOAA/NSIDC G02202 v6](https://doi.org/10.7265/b18j-z797) and [GEBCO 2026](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) support selected transects, one monthly ice series and a paired terrain and source grid. [Decision 044](decisions/044-regional-evidence.md) records the queries, attribution, rejected matches and fixed search bounds. Keep live OBIS and NOAA footprint responses in the local ingestion cache.

### Whale field station

[Herr et al., fin whale tracks](https://doi.org/10.5061/dryad.4qrfj6qcg) · Historical Argos location estimates, CC0. The independent [Folger Deep recording](https://doi.org/10.34943/8aa1dc24-2e86-45ad-a46b-6ed1c9a3e0df) reuses the credited DORI-ONC excerpt above. [Decision 045](decisions/045-whale-station.md) documents the source files, filtering and separate playback.

### Expedition archive · Southern Marianas

[NOAA EX1605L1 Dive 11](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1605l1/) · Deep Discoverer ROVHD footage and 1 Hz vehicle navigation on 2 May 2016 UTC. [Decision 046](decisions/046-expedition-archive.md) records the CC0 source, offsets, clock checks, row reconciliation and transformations. Keep the comparison separate from East Pacific Rise samples and CALADU.

### Expedition atlas · NOAA ROV tracks and CALADU

[EX1806 Dive 05](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1806/) and [EX1605L1 Dive 11](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1605l1/) provide one-second Deep Discoverer profiles. Cite NOAA Office of Ocean Exploration and Research, NCEI, CC0 1.0. Validate both clocks and preserve nullable altitude. The cruises use opposite depth signs. The [CALADU cruise record](https://doi.org/10.17600/18001575) identifies Thalassa. Use only the [survey release](https://doi.org/10.17882/105454) for event counts. See [047](decisions/047-expedition-atlas.md) for exclusions, time alignment and attribution.

### Atlantic documentary · Stetson Mesa South

[NOAA EX1806 Dive 05](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1806/) · 19 June 2018. Three ROVHD excerpts and six original JPEGs. [NOAA collection metadata](https://data.noaa.gov/waf/NOAA/NESDIS/ncei/oer/iso/xml/EX1806_COLLECTION.xml) specifies CC0 1.0. Credit NOAA Office of Ocean Exploration and Research. The MP4 files have no embedded timecode. [Decision 049](decisions/049-stetson-sequence.md) documents the image comparisons, approximate vehicle timing and limits of identification.

### Atlantic cinema · Vega Baja Landslide

[NOAA EX1811 Dive 11](https://www.ncei.noaa.gov/waf/okeanos-rov-cruises/ex1811/) · 11 November 2018. NOAA Office of Ocean Exploration and Research, Okeanos Explorer, Puerto Rico and U.S. Virgin Islands (ROV & Mapping), NCEI. [Collection metadata](https://data.noaa.gov/waf/NOAA/NESDIS/ncei/oer/iso/xml/EX1811_COLLECTION.xml) specifies CC0 1.0. [Decision 050](decisions/050-atlantic-cinema.md) records the source archives, timing checks and limits on interpretation.

### Mariana collections · EX1605L1 Dive 11

[NOAA report, pages 3–4](https://oer.hpc.msstate.edu/okeanos/ex1605l1/EX1605l1_Dive11_Summary_20160501_FINAL.pdf#page=3) · 2 May 2016 UTC. Two field identifications, collection times and sample depths transcribed under the expedition archive credit above. [Decision 051](decisions/051-pacific.md) compares them with the independent vehicle readings and documents the preliminary Daikoku screen.

### Ocean evidence globe

[Decision 052](decisions/052-ocean-evidence.md) combines the seven [reviewed OBIS queries](decisions/028-encyclopedia.md) with the [numeric overview](decisions/010-world.md). Use the [GEBCO 2026 definitions](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid) for the corresponding TID codes, particularly code 44. Each layer retains its own scale and meaning.

### Natural history in illustrated scenes

[Decision 053](decisions/053-animal-evidence.md) lists the MBARI, NOAA Fisheries and Monterey Bay Aquarium comparisons and separates them from geographic observations. The links supply biological context only.
