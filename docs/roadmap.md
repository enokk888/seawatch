# Delivery roadmap

Each box is an independently verifiable ticket. Dependencies appear in parentheses. Sizes estimate focused engineering time for one contributor including tests. S means 1–2 days, M 3–5 days and L 6–10 days. Split L before implementation. These are planning estimates, excluding external access, rights and scientific review. Re-estimate after the first real map. See [architecture](architecture.md), [contracts](contracts.md) and [provider register](sources.md).

[Regional preview status and remaining acceptance gates](decisions/002-release-checks.md)

## A · First expedition · roughly 18–31 engineering days

**Demo** — Open the canyon, find a coral observation, inspect its source, compare a nearby cell with no matching records, filter by cruise and send a reproducible link. This is the first usable release.

- [x] **A01 · Workspace and walking skeleton · S** (start). Create the app, contracts and science workspaces, Python package, version pins, ignore rules and CI. Provide root commands pnpm dev, pnpm check, pnpm test:e2e and pnpm build. Check includes lint, typecheck, unit tests and Python tests. Serve a local synthetic release with a labelled placeholder map and inspector. Pass clean install and build, load with third-party requests blocked, show a helpful error for missing manifest.
- [ ] **A02 · Evidence model · S** (A01). Implement the schemas, example release, runtime validators and generated types. Add the acceptance vectors from contracts.md as tests, with spatial cases enabled by A06. Reject invalid coordinates, broken source references, duplicate IDs and unknown schema major. Prove Python output loads in TypeScript.
- [ ] **A03 · Survey importer · M** (A02). Implement pinned cache and SEANOE adapter. Add pnpm data:pilot -- --source seanoe and a local file option. Reproduce the baseline, inspect all review categories and reconcile duplicates. Produce normalized data, credits, small point shards and a QC report. A second offline build from cache gives identical payload checksums. Document unresolved scope of non-detections.
- [ ] **A04 · Seafloor · M** (A02). Build paired GEBCO elevation and TID windows, display tiles, numerical lookup and codebook. Add --source gebco and combined pnpm data:pilot. Verify five native probes, correct orientation, nearest categorical sampling, transparent nodata and an explicit resolution label. A wrong release pair must fail.
- [ ] **A05 · Atlas and Life inspector · M** (A03, A04). Implement full-screen 2D map, zoom, coordinates, scale, switchable relief and TID, clustered observations, cruise and date filters, search by dive, persistent legend and source drawer. Selecting a point opens date, method, flags, depth availability and citation. Test the same selection by keyboard in a synchronized list. Small screens use a bottom sheet.
- [ ] **A06 · Frontiers · M** (A05). Implement worker grid, evidence states, comparison of two cells and filter exclusions. Let users switch grid size and compare events, recency and source types. Explain each empty cell. Exercise all contract vectors and a failed tile. A review-only cell must never appear unexplored.
- [x] **A07 · Share and export · S** (A06). Implement URL round-trip, selected-record CSV plus citation manifest and a human-readable methods panel. Reload a copied link in a new browser and compare selected ID, release, counts and filters. Invalid links recover visibly. Respect export rights and coordinate restrictions.
- [x] **A08 · Pilot gate · M** (A07). [Local evidence and outstanding human review](decisions/006-pilot.md). Run full local build, Playwright flows, accessibility and performance checks. Test reduced motion, colour-independent symbols, screen-reader list, mobile tap targets, stale data and rollback. Record timings and limitations. Verify credits and scientific wording. Bundle a static preview and reproducible build instructions. No public deployment required.

**Critical path.** A01 → A02 → A03 and A04 in either order → A05 → A06 → A07 → A08. If a provider is down, continue against fixtures and leave its live acceptance box open. Before expanding, ask a pilot user to explain the difference between measured seabed, documented coral, source-reported absence and an empty cell. Revise any confusing labels.

## B · Biodiversity and global context

[Field guide verification and open global map work](decisions/003-field-guides.md)

- [x] **B01 · Taxonomy · S** (A03). Add WoRMS matches, synonym search, original names and unmatched review queue. Two synonyms lead to the same accepted page without rewriting source labels.
- [x] **B02 · Regional biodiversity · M** (A08, B01). Add OBIS, animal and flora filters, observed depth and date ranges, dataset credits and co-occurrence by shared event. Test missing event IDs and an overlapping source. No inferred food-web relationships.
- [x] **B03 · Habitat lens · M** (A08). Pair EMODnet habitat and confidence layers, preserve class legends and distinguish predictions from sampled habitats. Toggle a model without changing observation counts.
- [x] **B04 · World atlas · L** (A08). Build global low-zoom relief and provenance, on-demand regional packs, place search, contours and optional exaggerated 3D terrain. Test dateline, poles, negative terrain, level transitions and missing regional data. Do not promise global biology from regional packs.
- [x] **B05 · Second expedition · M** (B02, B04). Import NOAA coral and sponge data in a US region. Switch between regions without stale selections, double counting or lost attribution.

**Gate** — Rebuild two regions with one command per region and no region-specific UI branches. Verify support for taxa beyond corals. Publish a coverage matrix by dataset and region.

## C · Dive and water column

[Canyon Dive preview and remaining gates](decisions/004-dive.md)

- [x] **C01 · Measured profiles · M** (A08). Ingest Argo. Plot depth versus temperature and salinity with keyboard-readable values and QC. Show distance, time offset and a no-profile state.
- [x] **C02 · Model profiles · M** (C01). Add Copernicus Marine model slices with time and depth controls. Compare compatible variables with a measured profile, preserving model labels and gaps.
- [x] **C03 · Draw a transect · M** (A08). Draw or enter two coordinates. Add a linked map and bottom chart, movable cursor, corridor width and CSV export. Test a flat synthetic seabed, a ridge, a gap and a dateline crossing.
- [x] **C04 · Descent · L** (C01–C03). Combine depth, seafloor, nearby evidence and modeled conditions in a scrollable accessible cross-section. Add optional immersive rendering after profiling. Stop at bottom, explain missing observations and distinguish illustrative effects from data.

**Gate** — A user can trace every plotted value to its source, identify its spatial and temporal offset and distinguish observed water properties from predicted ones.

## D · Expeditions and research

- [ ] **D01 · Expedition replay · M** (A08). [Dated log delivered, footage review outstanding](decisions/007-expedition-log.md). Index Ifremer report and verify clip rights and timing. Build a dated event viewer. Enable synchronized replay only with verified tracks and timestamps. Missing clips leave a useful source card.
- [x] **D02 · Sound map · M** (B04). Add ONC station, recording details and accessible opt-in playback if licensed. Verify unavailable audio and muted state. Track metadata-only access separately from playback readiness.
- [x] **D03 · Notebook · M** (A07). Save areas, hypotheses, record IDs, source versions and notes locally. Export and reimport a versioned investigation. Verify offline persistence, migration, missing release handling and explicit sharing.
- [x] **D04 · Frontier Finder · L** (B02–B05, D03). [Eligibility, map and notebook verification](decisions/012-frontier.md). Rank selected ocean cells by a user-selected metric such as time since latest survey or fewest distinct visits within a habitat. Show scope, exclusions, tie rules, grid sensitivity and record links. Save candidates as questions. Test that unavailable coverage cannot rank first.
- [x] **D05 · Time machine · M** (B02, D03). Animate accumulation of dated records and survey visits, separate publication from observation dates and expose effort changes. Test that an increase in observations is never described as population growth.
- [x] **D06 · Source readiness · M** (B05, C04, D01–D05). [Audit complete, integration gaps recorded](decisions/013-source-readiness.md). Run live smoke tests for all ten providers and Ifremer. Maintain a ledger for verified data, link-only, credentials pending, rights pending and failed integrations. Record all remaining gaps. Only claim full data integration when each intended artifact has passed its live gate.

[Local release hardening, remaining gates and independent walkthrough](decisions/014-release-hardening.md)

## E · Scale and future experiments

Prioritize from pilot feedback and measurements. Each experiment starts with a benchmark or validation dataset and ends with a recorded go/no-go decision.

| Opportunity | First experiment | Success condition |
| --- | --- | --- |
| Local Wasm laboratory | Benchmark Rust bins and DuckDB-Wasm scans separately on a dense regional pack | Equal outputs, measurable end-to-end benefit including startup, acceptable mobile memory |
| Global research queries | Replay identical regional queries through PostGIS and the browser | Matching IDs and totals, acceptable latency and operating cost |
| Living ocean | Refresh a single float feed with stale-state alerts | Repeated idempotent updates, visible QC and age |
| Environmental twins and drifting particles | Compare standardized habitat variables or validate one current trajectory against a drifter | Documented error, model assumptions and reproducible inputs |
| Microscopic life and food webs | Curate one plankton study and documented interaction edges | Traceable evidence for each relationship and licensed imagery |
| Ancient coastlines and ocean draining | Prototype a sea-level slider and separate reconstruction layer | Distinguish simple inundation from historical reconstructions |
| Discovery feed, passport and guided tours | Curate five verified stories and local bookmarks | Works without accounts and opens the exact evidence |
| Research assistant | Answer a fixed set of questions over pinned records | Cite each factual claim, abstain on unsupported questions, preserve access restrictions |

## Original kickoff prompt (completed)

> Read AGENTS.md and the linked SeaWatch plans. Implement A01 only. Start from the existing repository, preserve the canyon audit, and create the smallest locally runnable synthetic atlas shell. Pin compatible tools, provide the four root commands, prove that the browser makes no external data requests and test the missing-release state. Run the checks and report exact results, changed paths and the next ticket. Leave later providers and production infrastructure untouched.
