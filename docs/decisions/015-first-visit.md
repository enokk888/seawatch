# First visit to the canyon

The developer walkthrough found three barriers. The opening map hid the point key below the filters, the phone view omitted the place name, and looking up original row 57 unexpectedly opened observation 56. Comparing evidence also required finding two suitable squares manually.

**Decision.** Keep the map immediately usable. Put an optional Start here guide in the map key. It uses the active filters when opening a detection and explains which results come from surveys, the seafloor grid and habitat predictions. Short screens keep the full symbol list inside the guide. Explain identical source rows beside the representative observation. Offer a comparison only after the complete grid loads with all records available and no existing selection. Choose an accepted detection and an adjacent study square with no records at the current resolution. The pair illustrates a gap in this snapshot. It carries no claim about unexplored water or species absence.

## Developer verification

Ran `pnpm data:pilot`, `pnpm data:life`, `pnpm check`, `pnpm test:e2e`, `pnpm build`, `python3 tools/preview.py` and `node tools/check-preview.mjs` with the retained Dive and Sound packs. The synthetic tests exercise keyboard focus and Escape, an accessibility scan, a review-only filter and touch emulation at 320 × 640. Reviewed the local build in Chromium at that size, 375 × 750 and 1280 × 800.

- [SEANOE](https://doi.org/10.17882/105454) rows 56 and 57 led to the same observation. Both identifiers remained visible and Escape returned to the list.
- The example pair retained both cells when filtering by dive. The surveyed cell reported hidden records while its neighbour still had no release records.
- A saved Frontier Finder question reopened the same snapshot and ranked site. The latest accepted observation was dated 2008-11-06.
- Searching “bathyal” in the reviewed Gulf of Lion legend returned nine entries. The selection stayed at 1,447 OBIS records across the key search and confidence layer.

## Open acceptance

This was an internal walkthrough and automated regression run. No independent participant, screen reader user, physical phone or data steward has signed off. Next run the [first-visit session](../pilot-walkthrough.md) without coaching and record barriers and interpretations. Keep precise-location review, a hosted rollback rehearsal and the [remaining release gates](014-release-hardening.md) open. No public deployment.
