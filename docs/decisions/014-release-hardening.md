# 014 · Release hardening · 16 December 2026

**Keep the preview local and retain Life snapshot `64804339…`.** The latest public habitat rendering differed again. The verified application remains usable with the retained files. This follows the [provider ledger](013-source-readiness.md).

## Recovery and evidence

- Route code and canyon data load in parallel. Verified files reject HTTP failures, partial responses, checksum mismatches and timeouts. Pointers have a 10 second deadline, reduced to 3 seconds when checking for a newer canyon release alongside a pinned one. Assets and coverage workers have a 30 second deadline. Empty snapshot IDs and incompatible selected records fail visibly. Try again reloads the same URL.
- Layer requests cancel on changes. Stale images and object URLs are released. A missing overlay hides its interpretation key. A retry preserves the field guide filters, snapshot, camera and timeline. On narrow screens the guide keeps focus away from the hidden map. Escape returns to the opener.
- The notebook worker serves the installed static application files from its versioned cache. Its scope for navigation remains the notebook. Map data, provider responses and private notes stay out of that cache. The packaged check exercises an HTTP 503 with the notebook installed, offline editing and a reload.
- Coverage compares filtered counts with a separate unfiltered aggregation only when needed. Empty cells distinguish records hidden by filters from no records in the release. A failed worker cannot assert an empty cell. The GEBCO TID at the cell centre describes one seabed sample, independent of biological surveys.
- Rechecked [SEANOE v1](https://doi.org/10.17882/105454). The 204 raw review rows comprise 11 descriptions across 16 cruise/dive pairs. They include 163 boulder colony descriptions, 13 rubble descriptions, 15 descriptions of colonies or framework naming a target coral, six solitary caryophyllid descriptions, four markers and three other descriptions. One duplicate leaves 203 review representatives. No status was inferred from free text. All 37,810 explicit non-detections lack depth. All 1,595 positive rows have depth. This imbalance precludes a depth-based detection rate.

## Habitat display review

The [EMODnet](https://emodnet.ec.europa.eu/en/seabed-habitats) key is checked by SHA-256 before use. The searchable text transcribes all 30 entries in the reviewed key (`e6192f4f…`), including two identical labels with different patterns. The original verified image supplies the swatches and remains available at native size. A different key uses only its own original image. The key covers the model and does not assign habitats to observations.

Reran the same 1,500 × 900 WMS request for `eusm2025_msfd_full` and its confidence layer. Confidence retained its hash. Compare an identically requested PNG with the release using `python3 -m tools.review_habitat PATH_TO_PNG` after the pilot and Life imports. This offline tool requires FFmpeg. Use only matching bounds, dimensions and layers. The PNG cannot prove its own geographic extent.

| Candidate against retained 70742fad | Changed RGBA pixels | Alpha changed | OBIS records on changed pixels | SEANOE records on changed pixels |
| --- | ---: | ---: | ---: | ---: |
| e4902ffc | 1,015 | 84 | 60 | 0 |
| febc34c2 | 1,314 | 70 | 17 | 0 |
| ebaac27b | 1,551 | 104 | 60 | 19 |

The comparison uses north-first pixels and floor division at the source image resolution. It checks display stability across 1,447 retained OBIS and 38,921 SEANOE coordinates separately. Repeated positions may share a pixel. These results establish neither a habitat transition nor the cause of the variation. Analytical class assignment requires a separate licensed categorical source.

A new Life build writes the content-addressed candidate first. When replacing an existing pointer, a changed image blocks the switch until a reviewer supplies that exact manifest filename. An isolated rehearsal with the new rendering left the old pointer byte-identical. An initial build in an empty directory has no previous snapshot to protect. Always run the separate source audit before distributing a new build.

The [WoRMS coral page](https://www.marinespecies.org/aphia.php?p=taxdetails&id=1245747) and its REST record returned HTTP 200 on this retry. Other failed detail pages were not retested. The [methods DOI](https://doi.org/10.12681/mms.40914) again reached a journal page returning HTTP 403 to curl. The Sources panel also links the [Crossref metadata](https://api.crossref.org/works/10.12681/mms.40914), verified with HTTP 200.

## Checks and limitations

Run the four README imports, `pnpm check`, `pnpm test:e2e`, `pnpm build`, `python3 tools/preview.py`, `node tools/check-preview.mjs` and `node tools/benchmark.mjs`. Inspect the original and searchable key on the Gulf of Lion Habitat layer. Use a missing 64-digit release ID to verify recovery. The [pilot methodology](006-pilot.md) describes the emulation limits.

Local verification passed 41 TypeScript tests, 20 Python tests and 50 Chromium journeys. The offline package rehearsal tested all three retained canyon releases. The largest initial JS chunk is 321.65 kB minified. The previous unsplit entry was about 520 kB. Splitting changes request overhead and avoids loading the whole canyon interface for other views.

Final canyon benchmark on an Apple M1 with 16 GiB, Chromium 149, 10 Mbps and 80 ms simulated latency. Timings are individual runs. The first map used 874,092 transferred resource bytes excluding HTML, up from 851,885 before hardening. The measured cold loads were slightly slower and warm loads faster. Neither run establishes a general speedup.

| View | Cold before → after | Warm before → after | Final filter p95 | Pan | Sampled JS heap |
| --- | --- | --- | --- | --- | --- |
| Desktop 1440 × 900 | 1,830 → 1,847 ms | 1,115 → 699 ms | 33 ms | 60 fps | 53 MB |
| Touch emulation 390 × 844 | 1,702 → 1,864 ms | 1,115 → 813 ms | 34 ms | 60 fps | 44 MB |

## Independent walkthrough · pending

Have a pilot researcher use the local preview. Record the snapshot, browser, assistive technology or touch device, where help was needed and the user's interpretation before showing any expected outcome.

1. Find original survey row 57 and explain its relationship to record 56. Confirm both member IDs are visible.
2. Select a surveyed cell, narrow to a dive outside it, then compare with a genuinely empty cell. Ask what conclusions the evidence permits about coral absence.
3. Find a predicted habitat and its confidence layer. Ask whether the model establishes any species occurrence. Verify that changing the key search leaves observation counts untouched.
4. Save a frontier question, reopen it and inspect the latest dated evidence. Check keyboard focus, readable labels, tablet or phone controls and whether the same snapshot reopens. Keep private notes on the device.
5. Review precise-location exposure in links, screenshots, CSV and notebook exports with a qualified data steward before sharing outside the pilot.

Next unblocked work is an independent pilot walkthrough of missing evidence, accessibility and field interpretation. Sensitive-position review and a deployed rollback rehearsal remain open. Obtain verified media rights and timing before enabling D01 playback. Authenticated ONC access remains untested. No deployment, provider accounts or new external services were introduced.
