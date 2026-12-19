# Technical design

## Decision and boundaries

Build a static, versioned regional atlas first. One browser request for a release manifest selects a consistent set of assets. All provider access runs outside the browser. Add a query service only once a regional pack cannot support a real analysis. This lets a developer reproduce the pilot on a laptop with no database or provider tokens.

```mermaid
flowchart LR
  P[Provider files and APIs] --> R[Immutable raw cache]
  R --> N[Python adapters and QC]
  N --> C[Normalized Parquet and numeric rasters]
  C --> B[Release builder and validation]
  B --> O[Versioned object storage or local HTTP]
  O --> W[Browser worker and spatial index]
  O --> M[MapLibre map]
  W --> U[Inspector, dive, notebook]
  W --> M
  C -. global scale .-> D[PostGIS and query API]
  D -. bounded results .-> W
```

## Target tree and ownership

| Path | Responsibility |
| --- | --- |
| apps/web/src/app | Routes, URL codec, selected release and filters, feature flags |
| apps/web/src/map | MapLibre lifecycle, style, accessible list equivalent, overlays, picking |
| apps/web/src/features | atlas, life, dive, frontiers, research and expedition views |
| apps/web/src/workers | Decoding, spatial index, filtering, aggregation, transects, cancellation |
| packages/contracts | Versioned JSON Schemas, generated TypeScript, shared valid and invalid examples |
| packages/science | Pure deterministic reference functions for spatial and evidence rules |
| pipelines/seawatch | Python fetch, adapters, normalizers, checks, release builder and CLI |
| fixtures | Synthetic inputs, expected normalized outputs and a tiny test region |
| tests/e2e | Playwright journeys against a local release with external requests blocked |
| data/ | Ignored raw, staging, releases and local reports |
| services/query, crates | Deferred server and Rust compute modules |

Use pnpm workspaces, TypeScript strict, Vite, React, MapLibre GL JS, Vitest and Playwright. Start with React state and a typed reducer. Keep map instances, typed arrays and high-frequency pointer events outside React state. Use Python 3.12 with a lockfile via uv for the pipeline, rasterio, pyproj and PyArrow as their tickets need them. Add xarray for profile and grid adapters. Pin tested versions in A01. The inspected machine had Node 22.11, pnpm 10.31 and Python 3.15, without uv or Docker. Provision a project-local compatible Node LTS and Python before installing packages. Avoid a dependency on Docker in the pilot.

## Pipeline and release protocol

1. Read a provider spec and region. Fetch to a temporary file with bounded retries for timeouts, 429 and 5xx, honour Retry-After. Cache by SHA-256, store URL without secrets, retrieval UTC, headers, provider revision, rights and byte count. Resume from cache when pinned. Log schema drift and stop the affected build.
2. Validate columns, coordinates, CRS, units, timestamps, quality flags and licences. Preserve source row identity and all rejected rows locally with reason codes. Reconcile input = accepted + review + rejected before deduplication. Reconcile accepted = displayed representatives + extra repeats. Report collisions and cross-source overlaps separately.
3. Write partitioned Parquet by source/revision/region, GeoParquet for spatial exchange, native numeric rasters plus masks for terrain. Sort deterministically. Build compact compressed JSON point shards and a low-zoom summary for the pilot. Use stable IDs to lazy-load detail shards. Include bounds, counts, checksums and credits in the manifest.
4. Stage all artifacts under an immutable release prefix. Validate schemas, hashes, geographic overlap, row totals, source credits, links and static serving. Publish by replacing one latest.json pointer only after checks pass. Keep past releases addressable for shared links. Roll back by changing the pointer. On missing pinned release show an explicit recovery choice.
5. Serve the app and data from one origin initially. Give hashed assets immutable caching and revalidate the pointer. Never emit secrets into URLs, logs or source maps. Render provider strings as text and allow only validated HTTP(S) links. Escape formula-like CSV cells on export. Respect location obscuring and review sensitive records before serving any detail tiles.

## Rendering and query strategy

- Start in Web Mercator with a local style, bathymetric tint, subtle hillshade, contours and scale. Explicitly show the polar cutoff. Add globe and polar views with separate projection tests in B04. Never infer depths from rendered colours.
- Precompute aligned shaded XYZ tiles and numeric windows. Pilot numeric format is a JSON header with pixel-edge transform, width, height, CRS, nodata mask reference and little-endian float32 elevation payload plus integer TID payload. Use pixel centres, nearest native cell for inspection and categorical TID, nearest valid-only sampling without bridging nodata. Decode off-thread. Shade continuously resampled relief separately. Keep numeric resolution visible during overzoom.
- At larger extents use [PMTiles with MapLibre](https://docs.protomaps.com/pmtiles/maplibre) for display tiles. Check HTTP 206 and Content-Range, CORS and cache behaviour on the hosted origin. Keep numerical data independently queryable. Evaluate [raster DEM](https://maplibre.org/maplibre-style-spec/sources/) against known negative elevations before enabling 3D. A failed 3D test leaves 2D available.
- Index points in a worker using a packed bounding-box index. Filter by region, target, time and depth before binning. Return cluster summaries at low zoom, individual points and paginated lists at high zoom. Use one query result for counts, map and table. Avoid DOM markers. Cancel fetches and discard stale worker responses via a monotonically increasing request ID.
- Pilot coverage uses a 500 m grid aligned to multiples of 500 in EPSG:32631. Use floor division and half-open cells. Count unique survey events, raw and displayed records separately. Clip to the declared study window and mask land. Only cells with valid loaded coverage can be labelled “no matching records”. A second resolution of 1 km tests sensitivity. No extrapolation across a whole cell from a single point.
- For a transect densify a WGS84 geodesic at roughly one native grid spacing, cap at 2,048 samples, show actual spacing and gaps. Plot positive-down depth against cumulative distance. Project observations within a user-visible corridor onto the line, reporting lateral offset. Give unlocated depths a separate list. Never snap to the seabed.
- Deep links encode release, region, camera, selected ID, mode, filters and grid size. Validate on decode. Replace history during motion, push on deliberate selection. Store private notes in IndexedDB with schema version and export/import. No notes in links by default.

## Scaling decisions

Measure on a representative pack before adding each component. Record input size, device, timing and memory in a decision log.

| Trigger | Next step | Fallback |
| --- | --- | --- |
| Initial payload exceeds budget | Spatial shards, precomputed summaries and demand loading | Smaller default viewport |
| Point drawing misses frame budget after clustering | Benchmark deck.gl binary layers | MapLibre clusters and table |
| Many local analytical scans | Trial DuckDB-Wasm in a worker over selected Parquet columns | Existing typed-array filters |
| CPU-bound transects or bins miss latency budget | Compare Rust/Wasm to TypeScript on identical fixtures including transfer time | TypeScript reference implementation |
| Browser cannot hold bounded working set or needs global joins | FastAPI + PostGIS with GiST geometry and indexed taxon/time fields, tile summaries and cursor pagination | Downloadable regional packs |
| 3D dive requires custom lighting and particles | Lazy-load Three.js in a separate route | Accessible depth chart |

Proposed global endpoints: GET /v1/records with release, bbox, taxon, dates, depth and cursor, GET /v1/records/{id}, POST /v1/coverage with bounded polygon and resolution, POST /v1/transect with line and corridor. Return the same contract as the worker. Validate geometry complexity, split dateline queries, use parameterized SQL, cap pages at 500, rate-limit and set query timeouts. Avoid operating a public arbitrary SQL endpoint.

## Release quality targets

Use a documented reference laptop, Chromium, 1440×900, 10 Mbps and 80 ms latency plus a 390×844 touch viewport. Record cold and warm runs. Initial goals: first usable pilot map within 4 s cold, ≤3 MB compressed through first interaction, cached filter-to-paint p95 ≤250 ms over 30 changes, ≥30 fps during a scripted pan, peak JS heap ≤200 MB on the pilot. Treat them as targets until measured. If a target fails, record a trace and optimize the bottleneck before scaling.

Test offline with deterministic fixtures on each change. Run live probes separately on schedule, report schema drift, failed pulls, stale sources, row deltas and missing credits. A failed refresh keeps the last verified release with its date. Maintain source-level kill switches. Before public launch estimate storage and egress from measured tile bytes × projected sessions, set budget alerts, rehearse rollback and verify attribution at mobile widths. Display “For exploration and research only. Unsuitable for navigation.”
