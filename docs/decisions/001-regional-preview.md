# 001 · A bounded regional preview

The first deliverable tests the whole canyon interaction with a narrow, verified source pair. The longer-term architecture remains the target for larger regions.

## Evidence and tradeoffs

- A standard-library Python build fits both source extracts into a 648,416-byte gzipped JSON pack on the development machine. The browser checks the decompressed SHA-256 before parsing. The full regional download avoids partial-shard ambiguity and leaves every point locally selectable. Tests use an isolated three-point fixture.
- Use Canvas 2D with a local equirectangular view centred near 42.54° N for the one-degree window. Coverage bins are computed in UTM 31N. Display contours and shading use cubic interpolation. The inspector reads the native 240 × 144 cell arrays with no smoothing. Scale is approximate. Use a geospatial renderer and tiled data before widening the extent.
- Exact repeats remain addressable by member rows. Of 39,609 input rows, 688 extra repeats leave 38,921 display records comprising 1,562 positive, 37,156 source-reported absence and 203 review records. One point can carry both coral flags. Review rows contribute no visits. Survey density cannot establish a probability of occurrence.
- Working local checks include the frozen lockfile install, real import, 4 TypeScript tests, 4 Python tests, 3 Chromium journeys and production build. Check the latest CI run for Linux results.

## Initial follow-ups

See [decision 002](002-release-checks.md) for current status. This table records the initial review.

| Ticket | Remaining work |
| --- | --- |
| A02 | Align compact Zod representation with shared versioned schemas, multi-source references and full coverage vectors |
| A03 | Confirm field interpretation against study methods, including zero flags, and persist the QC report and snapshot metadata |
| A04 | Formalize five independent native probes and masked-cell tests. The pinned window currently validates both hashes, dimensions and coordinate axes |
| A05 | Add semantic clustering beyond screen thinning and test screen-reader navigation with real users |
| A06 | Move aggregation to a cancellable worker, expose depth exclusions, differentiate review-only cells on the grid and test edge conditions |
| A07 | Add standalone citation manifest and richer invalid-link recovery. Current CSV embeds the survey citation |
| A08 | Measure frame time, heap and cold start under controlled conditions, review sensitive-site handling before public hosting and rehearse rollback |

Downloads and generated packs stay local. Keep source and sampling limitations visible in any demonstration.
