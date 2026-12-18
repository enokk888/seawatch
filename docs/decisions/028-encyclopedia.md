# 028 · Ocean encyclopedia

Open **Menu → Ocean encyclopedia** or the fish in **Expedition journal**. In the 3D reef the scientific name opens that species directly. Select the highlight to locate one identifying feature. Illustrations are original SVG drawings and deliberately omit scale. The full guide is open to read. **My discoveries** follows discovery entries in local journal chapters, including encounters found before this update. Removing a chapter removes its contribution. Guided photos match the subject selected when the shutter fired, even if cropped. No subject is inferred from free-swim photos. Practice entries stay separate.

## Scientific boundaries

WoRMS names, authority, year, family and citations come from the Life snapshot. The Gulf of Lion profile counts the regional OBIS sample, including flagged rows. Depth extrema require two known bounds and no review flags. Years skip unknown dates. The link opens that taxon on the same Life snapshot. The SEANOE anchor stays a separate survey record.

Worldwide data are independent OBIS counts. Gold cells show recorded presence in the grid response. Tap to choose the nearest marked cell or step through them by count. Cell centres describe the aggregation, never a specimen location. The map uses the existing GEBCO world display image. Sampling bias, misidentifications and survey intensity can affect the pattern. No range boundary, abundance estimate or absence is inferred. The worldwide response does not carry the regional extract’s record-by-record filters. The two totals must never be added.

## Reconciliation

Each grid link below is a live upstream query and may change. The local release is pinned by its Life manifest. All 2,614 taxon-cell rows were kept once, with 794,383 summed provider counts across the seven responses. No individual records were imported from the grids. The adapter rejects malformed geometry, duplicates, misplaced corners and invalid counts. The degree grid is 256 by 128 from the southwest, with a step of 1.40625°. Raw response hashes accompany each series. Audit signatures use the sorted validated triples. The two previously missing image signatures match the exact basin and gulf hashes reviewed in [017](017-orbit.md).

| Illustrated account | OBIS query | Cells | Sum of counts |
| --- | --- | ---: | ---: |
| [Cold-water coral · Frontiers](https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2022.867656/full) | [135209](https://api.obis.org/v3/occurrence/grid/3?taxonid=135209) | 433 | 5,305 |
| [European squid · MarLIN](https://www.marlin.ac.uk/species/detail/1111) | [140271](https://api.obis.org/v3/occurrence/grid/3?taxonid=140271) | 190 | 12,186 |
| [European hake · MarLIN](https://www.marlin.ac.uk/species/detail/98) | [126484](https://api.obis.org/v3/occurrence/grid/3?taxonid=126484) | 319 | 226,828 |
| [Salema · DORIS](https://doris.ffessm.fr/Especes/Sarpa-salpa-Saupe-431) | [127064](https://api.obis.org/v3/occurrence/grid/3?taxonid=127064) | 187 | 11,866 |
| [Rainbow wrasse · DORIS](https://doris.ffessm.fr/Especes/Coris-julis-Girelle-commune-651) | [126963](https://api.obis.org/v3/occurrence/grid/3?taxonid=126963) | 178 | 467,096 |
| [Neptune grass · DORIS](https://doris.ffessm.fr/Especes/Posidonia-oceanica-Posidonie-265) | [145794](https://api.obis.org/v3/occurrence/grid/3?taxonid=145794) | 123 | 11,703 |
| [Sea sparkle · ARTIS](https://www.artis.nl/en/artis-micropia/featured-at-artis-micropia/sea-sparkle) | [109921](https://api.obis.org/v3/occurrence/grid/3?taxonid=109921) | 1,184 | 59,399 |

## Verification

Run `pnpm data:pilot` and `pnpm data:life` for the real preview. Older Life manifests still open and report missing grids explicitly. Run `pnpm check` and `pnpm test:e2e` with synthetic fixtures. With all preview packs present run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` to test the packaged map and its keyboard navigation. The separate full upstream readiness audit is opt-in. The local Life signature was compared with the baseline. All seven profiles were exercised at 320 px in Chromium. Next check on physical Safari covers the map target, reading controls and returning to a dive.
