# 052 · Ocean evidence on the globe

Open `/#coverage` on a fresh page. The initial crosshair sits at the centre of Atlantic cell (107, 91). A visitor who rotated Earth before entering keeps the selected view. The camera controls remain available with either colour layer hidden. On a basic globe, inspect the textual readings without the overlays. A missing or corrupt grid leaves the other source readable. Retry verifies the files again.

## Two scales

- [OBIS grid 3](028-encyclopedia.md) covers seven selected species in the reviewed Life snapshot. The 2,614 taxon-cell rows contain 794,383 provider counts across the seven responses. Gold means one or more records in a 1.40625° cell. The grid begins at the southwest corner. West and south edges are inclusive. Wrap 180° to −180° and clamp the north pole to the last row. A centre can fall on land even if the cell contains marine records. Counts cannot establish abundance, effort, specimen position or a range boundary. The live query may differ from the saved response.
- [GEBCO 2026](010-world.md) contributes 1,036,800 paired samples at 0.25° spacing. Keep the 30.5 native-cell offset from the southwest corner, including in the shader. Use nearest-neighbour sampling for categories. The overview skips 59 native cells per axis between samples. These values cannot resolve individual ship tracks. The source method at the crosshair does not describe the whole OBIS cell.

The [release-specific GEBCO table](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid) groups TID 10–17 as direct (209,375 samples), 40–48 as indirect (479,400), and 70–72 as mixed or unknown (102,373). Code 0 identifies land (245,652). These counts reconcile the reviewed grid. They are unsuitable for estimating percentages of ocean area. Code 44 blends measured and derived depths with gravity-guided interpolation. This corrects the former sounding label in the regional and world views, including the 17 amber North Pacific cells.

## Comparisons

Find records and Find a gap skip the current cell and compare spherical distances to other centres. For a gap, require both an unlisted cell in a valid species response and a negative, non-land GEBCO sample at its centre. No global survey-effort layer is available. The comparison retains the previous position for a return jump. Changing species recalculates both readings. The [500 m canyon survey](012-frontier.md) has different eligibility, review and non-detection rules. No global cell is assigned a canyon survey status.

## Verification and follow-up

Use the reviewed README imports including Life. Run `pnpm check && pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` and `pnpm test:e2e`. Synthetic tests cover polar and dateline boundaries, missing species, keyboard inspection and classification. The packaged check corrupts the species response, verifies terrain survives, retries, compares 28 cold-water coral records with an unlisted cell over multibeam terrain, returns, switches to sea sparkle and opens the local survey.

No new provider release was promoted. The next scientific review should trace the illustrated animals to individual records where available and show unresolved location, timing and identification limits. Independent scientific review, sensitive-location review and physical-device tests remain open.
