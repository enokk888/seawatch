# 006 · Local canyon pilot review

## Scope and evidence

A08 covers the regional pilot on localhost. No public release. The reproducible commands are in the [README](../../README.md#verify-and-build). Use the three real imports before building the full preview. CI tests stay synthetic.

- Keyboard users can move the map centre with arrows, use Shift for small steps and Enter or Space to select. Origins reads the native source type. Coverage exposes comparison results as text. Survey symbols use circles for detections, squares for reported absences and triangles for review. The labels and record list remain independent of colour.
- Observations is an ordered list with the current range and full date, status, cruise and reported depth on each button. Original row lookup respects filters and exact-repeat membership. Escape returns to the selected entry, including across pages. For example, 57 opens record 56 and lists both original IDs. Mobile panels hide underlying map controls. The label of each depth bar includes its displayed interval.
- Reviewed Chromium's accessibility tree, keyboard focus, touch targets, desktop and phone layouts with reduced motion. Automated axe checks found label mismatches and a missing mobile page heading before fixes. Retesting the real map, list, selected record and sources at widths 1440, 390 and 320 and both mobile drawers returned no automated violations. The smallest mobile navigation controls are 32 px wide, map and filter buttons at least 44 px high. Inline prose links follow their text. No accessibility conformance claim follows from these scans. Physical devices, screen-reader users and an independent pilot reader's understanding of the evidence still need review.
- Checked the [SEANOE authors and licence](https://api.datacite.org/dois/10.17882/105454), [GEBCO credit](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid) and [GEBCO grid types](https://www.gebco.net/gebco-tid-grid). A seafloor source method describes depth evidence. Only a survey record can document coral. A reported absence applies to the sampled point. An empty cell has no matching records under current filters. A review-only cell has unresolved evidence.
- The credit correction changed the canyon release to `357a5ec1975f7d5b96d7920a8c8b337bf119b6c9f41b21505deca922fc8a413a`. The 39,609 input rows still reconcile to 38,921 display records. No retrieval date is inferred from build time.

## Rollback rehearsal

The ZIP includes the built client, retained canyon binaries and the current World, Life and Dive assets. The regional pack hashes uncompressed bytes. Life hashes stored bytes. The packaging check enforces each convention and excludes the legacy uncompressed JSON copy. The local smoke test extracts a temporary copy, blocks external traffic, switches its latest pointer to each retained release by atomic rename and restores the current revision. On this run it checked the original v1 and previous v2 as well as today's build. Existing links stayed pinned, with a warning on pointer mismatch. All five other views loaded. Fresh checkouts with one snapshot report the missing rollback test. Retain the previous verified .bin before rebuilding to exercise it.

A missing latest pointer can still load an explicitly pinned and verified pack with a warning. A missing or corrupt pinned pack shows a recovery link. No unrequested release or synthetic fallback is substituted. Public hosting would require a separate deployment rehearsal and a sensitivity review of precise coordinates.

## Performance

Apple M1, 16 GiB, Chromium 149.0.7827.55, local production preview, 10 Mbps and 80 ms latency. Each viewport starts in a fresh browser context. Timings include two animation frames after the map appears. Filter p95 covers 30 depth changes. The pan counts animation callbacks over 90 keyboard steps. Heap samples exclude GPU, worker memory and transient peaks. Mobile uses Chromium touch emulation on the same laptop.

| View | Cold | Warm | Resources excluding document | Filter p95 | Pan | Sampled JS heap |
|---|---:|---:|---:|---:|---:|---:|
| 1440 × 900 | 2248 ms | 1079 ms | 861640 B | 34 ms | 60 fps | 57 MB |
| 390 × 844 | 2233 ms | 1081 ms | 861640 B | 33 ms | 60 fps | 47 MB |

These runs met the local timing targets. The main bundle still triggers Vite's 500 kB minified warning. Repeat before increasing the size of the pilot.
