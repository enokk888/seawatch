# 010 · World terrain and undersea names

B04 expands the [field guides](003-field-guides.md) in three steps. The importer validates numeric samples and a gazetteer, the World map links a selected position across layers, and a local mesh shows contours and optional vertical exaggeration. The regional observation packs still load only after following an expedition link. No biological coverage is implied elsewhere.

## Source and release checks

The [GEBCO Bathymetric Compilation Group 2026 grid](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) and its companion [TID grid](https://www.gebco.net/gebco-tid-grid) supply signed ice-surface elevation in metres and the source identifier. See the [terms](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use). The rendered WMS colours are never converted to heights. The overview samples every 60th native cell with CEDA DAP indices `[30:60:43199][30:60:86399]`. The first sample is 30.5/240 degrees north and east of the southwest corner. Both coordinate vectors must match before pairing.

Each input returned 1,036,800 samples. All 720 × 1,440 pairs were retained. Signed values ranged from −10,747 to 7,213 m. Independent single-cell CEDA queries returned the following values. Recheck these before accepting a revised source. Indices start at zero in the native grid.

| Latitude index | Longitude index | Elevation (m) | TID |
| ---: | ---: | ---: | ---: |
| 30 | 30 | 2849 | 70 |
| 43170 | 86370 | −4215 | 41 |
| 21570 | 43170 | −4950 | 40 |
| 30030 | 60690 | 2258 | 0 |
| 16950 | 1950 | −5594 | 44 |

The [IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net](https://www.gebco.net/data-products/undersea-feature-names) supplies the search index. The [feature service](https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/Undersea_Features/FeatureServer) returned 2,646 point, 1,136 line and 1,695 polygon geometries. Grouping by FEATURE_ID preserved 5,358 distinct features and collapsed 119 additional geometries. Conflicting names fail validation. For each feature use the middle vertex in the first available geometry, preferring points, then lines, then polygons. For multipart lines and rings use the part with the most vertices. The service simplifies coordinates to 0.01° tolerance. A name locates an area of interest and does not establish a summit, centroid or deepest point.

The importer checks six SHA-256 digests in `pipelines/seawatch/world.py`. Preserve the original responses in the ignored cache. The optional world section in the Life manifest references two hashed gzip assets. The grid contains south-first little-endian signed int16 elevations followed by uint8 TIDs. The second file contains validated JSON names and representative coordinates. The browser verifies hashes before decompression. Older manifests retain the previous globe and expedition links. A failed world asset leaves the imagery available with an explicit error. The verified Life snapshot is `64804339b0eb47ba3153dfc70dce6262c25627055806f52ace07393a99972e47`.

## Interpretation and navigation

The globe is orthographic. Flat relief and Origins use the global latitude/longitude extent. Terrain uses a local spherical azimuthal equidistant patch centred on the chosen coordinate, including through the poles. The sampling grid wraps at the dateline and clamps at the last available latitude. The readout shows the nearest sampled cell in grid coordinates. The 8°, 14° and 22° windows change extent at a fixed 0.25° step. Finer details can be missed or aliased. The terrain is an overview, unsuitable for navigation.

Contours interpolate each triangle at sea level and every 1,000 m below it. A tilted projection uses 27,799 m per step and defaults to 20× vertical exaggeration. The scale changes only geometry. Lighting and the side walls are illustrative. Tap the surface to recenter at the nearest vertex of the visible triangle. The marker identifies the centre even if intervening slopes obscure it. The URL stores the snapshot, point, feature ID when applicable, active layer and terrain settings. The flat overview's pan and zoom reset on re-entry.

## Verification

Run the README imports, `pnpm check`, `pnpm test:e2e`, `pnpm build`, `python3 tools/preview.py` and `node tools/check-preview.mjs`. The real ZIP check finds Challenger Deep and verifies its nearest sample of −10,719 m with TID 11. Synthetic checks cover invalid registration, signed data, dateline reload, both poles, contour interpolation, layer transitions, on-demand requests, keyboard, touch and unavailable packs. Visual checks used Chromium on desktop and emulated phones. Other browsers and physical phones remain unverified. No production publication is included.
