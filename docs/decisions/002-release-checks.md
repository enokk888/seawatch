# 002 · Evidence and coverage verification

## Data boundary

The regional v2 payload embeds a two-source register, explicit survey and terrain references, synthetic status and QC totals. The Python builder calls the TypeScript validator before advancing latest.json. The browser checks the decompressed bytes and validates the same contract. Input hashes identify the CSV, elevation and TID extracts in that order. Retrieval and publication dates remain separate concerns. The pilot has no retrieval history for the original cached extracts.

Rebuilding from the verified cache twice produced the same revision, b598fdd939666c2e19f97ff1b71b75ce46a34e601a7edbf85ac0c2ac6e02baf8. The new pack is 649,451 bytes compressed locally. An older pinned v1 link also loaded with the original 770 records from 300 up to 400 m. Preserve the old binary on hosts that serve those links.

[Fabri et al. (2025), methods](https://doi.org/10.12681/mms.40914) describe coral non-detections on video when the bottom was visible. The authors excluded descent and ascent. This supports interpreting explicit absence labels only at sampled points. The study describes 42 dives in the analysis and the downloadable file has 51 distinct dive labels, including 2008 records. We report the archive counts and make no claim to reproduce the study's model inputs. The 204 ambiguous raw rows remain in review. Every explicit absence lacks depth. A depth range excludes 37,156 distinct records for missing depth when all other filters are clear.

## Implementation and limits

- A02 and A03 now validate the regional schema and cross-references, exact membership and QC totals. Multi-region artifacts, dated fetch metadata and broader contracts for undated evidence, taxon scope and predictions remain future work.
- A04 checks five fixed source probes, both grid axes and checksums. The current extracts have no internal missing-cell sentinel. Add real mask handling before accepting grids with internal holes.
- A05 groups symbols by class, with keyboard paging and CSV export for nearby records. This is a screen distance, independent of the metric coverage grid. Screen-reader evaluation with users is outstanding.
- A06 computes both the grid and cell summaries from a worker. Rapid changes terminate superseded workers. Empty, review-only, loading and unavailable states are distinct. Comparisons use accepted survey dates. The latest date cannot describe observations outside the selected filters. Numeric depth filters exclude unknowns and show their count. A simultaneous unknown-depth overlay remains open.
- A07 offers standalone citation JSON and same-snapshot recovery for invalid filters. The JSON describes the region-wide filtered CSV. The single-record and nearby CSV files retain individual source IDs. Links restore the selected record, while nearby group membership depends on the screen.
- A08 still needs a sensitive-data review before public hosting, real-user accessibility feedback and a deployed rollback drill. Keep the preview local.

## Local benchmark

One Chromium 149 headless run on the development Mac used the production build at 1440 × 900. With simulated 10 Mbps and 80 ms latency, two animation frames after the canvas appeared took 2,178 ms cold and 1,063 ms on a second navigation. Resource timing reported 855,197 transferred bytes excluding the document. The 95th percentile of 30 alternating depth changes was 33 ms. The highest main-thread JS heap sample after a filter change was 56 MB. The scripted 90-frame keyboard pan averaged 60 animation callbacks per second. These samples exclude worker memory, GPU allocations and transient peaks. Repeat on other devices before generalizing.
