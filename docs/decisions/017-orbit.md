# Orbit to the canyon floor

## Navigation

The new Explore view at `/#world` replaces the screenshot enlargement described in [016](016-ocean-journey.md). The root still opens the coral story. A WebGL 2 orthographic Earth and the geographic pins share a north-up camera, longitude wrapping and a screen-space radius. The flight takes the short longitude arc and pulls out before reorienting from distant close-ups. The globe, basin, gulf and canyon are blended at the projected position. The atmospheric rim, dawn light, colours and stars are illustrative. No physical time of day is implied.

Drag or use arrows to rotate, tap a point to centre, pinch, scroll or use plus and minus to zoom. Home resets the view. Free zoom tapers near the limits of finer regional imagery. Inspect terrain opens the existing world terrain viewer with the coordinate and Life snapshot. The Monterey pin opens the regional guide. Only the Gulf of Lion has a complete flight and descent.

Fly to canyon ends on the coral story. Full descent continues into the water. Use the flight slider, chapter buttons, pause, skip or cancel. With reduced motion the flight starts paused at the canyon, and the water descent waits for user input. The original globe and a direct link to the coral story remain available on older packs or when advanced rendering fails. A missing globe is reported separately.

## Data review

The Life importer adds two display layers from the [GEBCO WMS](https://wms.gebco.net/mapserv?service=WMS&request=GetCapabilities) using GEBCO_LATEST, WMS 1.1.1, EPSG:4326 and JPEG. Both are cached and verified by content hash. Older manifests remain readable. The provider can change these renderings.

| Layer | West, south, east, north | Pixels | SHA-256 |
| --- | --- | --- | --- |
| Western Mediterranean | −10, 34, 18, 50 | 2800 × 1600 | d897466663a10f0d6051540a440ac3e439a8ac20098b7c6ee86289e29a877383 |
| Gulf | 1.5, 41.3, 5.5, 43.7 | 1200 × 720 | 84a172874c636c5404f4ef5d832b8f90570f3422316d0193ddb3ed427586dd98 |

Inspected the coastline and orientation of the new images and compared the staged manifest with the previously reviewed one. Removing only these two keys gave an identical manifest. No survey, habitat, confidence, gazetteer or numerical grid asset changed. The import added zero observation rows. The regional extracts retained 1,447 and 20,656 records respectively. Promoted the reviewed local snapshot `1e28b1f627f97992f24662fb4ac1d52fd13356ac3e416b284ef7c3fdde04c763.json` using the existing review mechanism. Raw downloads and release artifacts stay outside Git.

The final approach uses the pinned [GEBCO 2026](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) regional relief. At the [SEANOE](https://doi.org/10.17882/105454) observation, survey depth is 258 m and the containing GEBCO cell has elevation −326 m, TID 17. Full descent pauses at the observation and continues to an illustrative perspective of the grid. The mesh interpolates nearby water cells, omits gaps and uses a camera offset for visibility. Its lines depict facets. The difference between the two sources cannot establish coral height or distance above bottom. An absent, masked or shallower grid cell never extends a survey descent. The WMS colours are display only.

## Verification

Run `pnpm data:pilot` and `pnpm data:life`. Review staged layers before changing an existing snapshot. Run `pnpm check`, `pnpm test:e2e`, `pnpm build`, then with complete real packs `python3 tools/preview.py && node tools/check-preview.mjs`. The latter exercises the WebGL route, selected pin, both depths and original evidence. An uninterrupted Chromium playback took about 22 seconds from Full descent to the floor. This is presentation timing. The atlas benchmark remains separate.

Next validate flight controls and motion comfort in the [independent walkthrough](../pilot-walkthrough.md) on physical devices, including Safari and low-power phones. Hosted rollback, location review and media permissions remain open.
