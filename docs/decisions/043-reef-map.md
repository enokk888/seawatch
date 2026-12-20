# 043 · A shallow reef window in the Maldives

Phase 4 of the [scientific audit](039-scientific-reality.md) adds an independent map to the illustrated lagoon. In `/#lagoon`, choose **Maldives · Reef map** or press **I** and open the map. The scene pauses while you inspect it. The selection is never the swimmer’s position.

## Field walkthrough

- Start at the reviewed patch near 5.18973° N, 73.14090° E. The bottom is **Coral/Algae** and the shape is **Outer Reef Flat**. The first label includes algae. It gives no percentage of live coral.
- Pick a patch, use arrows or Shift + arrows, switch layers and zoom around the ring. Legend buttons jump to examples. The scale is approximate at the centre of this north-up window. The thin white outline follows the selected source feature on the display grid.
- Compare unclassified water with land and shoreline conflict. Save a reading and open the journal. Only the map reading carries a cell reference. The journal preserves the two classes, release and limitations independently of personal sightings. A closed source feature or map gap never gives a survey absence.
- From the guided lagoon or local free swim, open **Free swim lighting**. Compare a fixed civil time with a four-minute accelerated day. The [NOAA solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) estimate solar elevation at 5.185° N, 73.135° E with UTC+5. Twilight between −6° and +6° is mapped onto the existing artistic cycle. No measured irradiance, tide, water clarity or historic animal behaviour is implied. A manual day/night change or leaving this habitat for an invented passage ends fixed lighting.

## Sources and reconciliation

[Allen Coral Atlas public map service](https://storage.googleapis.com/coral-atlas-static-files/resources-page-materials/Geoserver_Tips.pdf) · [terms, mapping limits and attribution](https://allencoralatlas.org/resources/) · [2022 map update](https://www.allencoralatlas.org/blog/geomorphic-and-benthic-maps-2022-update/). Allen Coral Atlas maps, bathymetry and map statistics © 2018–2023 Allen Coral Atlas Partnership and Arizona State University. The imagery years and map publication date are distinct. Neither service layer specifies a local classification year, pixel confidence or a depth measurement. The [5 m product description](https://developers.google.com/earth-engine/datasets/catalog/ACA_reef_habitat_v2_0) is context. The service response has no explicit version tag. No Planet imagery was imported.

[ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221), Zanaga et al. · [data access](https://esa-worldcover.org/en/data-access). Both classification products use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). SeaWatch clips, rasterizes, combines and recolours them. Only WorldCover class 80 allows marine readings. Other classes with marine polygons are conflicts. Without marine polygons, class 90 remains uncertain and 10, 30, 50 and 60 are mapped land. This is a conservative screen because dates, scale and shoreline conditions differ.

The adapter queries the [bottom](https://allencoralatlas.org/geoserver/ows?service=wms&version=2.0.0&request=GetMap&layers=coral-atlas:benthic_data_verbose&crs=EPSG:4326&styles=polygon&bbox=73.120,5.170,73.150,5.200&width=512&height=512&format=geojson) and [shape](https://allencoralatlas.org/geoserver/ows?service=wms&version=2.0.0&request=GetMap&layers=coral-atlas:geomorphic_data_verbose&crs=EPSG:4326&styles=polygon&bbox=73.120,5.170,73.150,5.200&width=512&height=512&format=geojson) once per empty cache. It retains the whole responses and [WorldCover tile](https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N03E072_Map.tif) outside git. Two downloads produced different temporary GeoServer IDs and matching sorted geometry/property multisets, including holes and duplicate multiplicity. Map feature numbers are local to the digest. The reviewed download began 2026-12-20 20:45:02 UTC.

| Input | Raw SHA-256 |
| --- | --- |
| Benthic | `f1b7e907127865fddea8bcff31e89825989a120f44e3c463dc5877f18958c0a2` |
| Geomorphic | `88f8b39336e11df975ce66de73c9f417f3651f5e8acc9dfb83676e3bffa1b13c` |
| WorldCover | `37cd6176c97b192c761295b31b87c262bcad300ba4aabff692d7025a64040a09` |

- Bounds are 73.120–73.150° E and 5.170–5.200° N. All 249 benthic and 71 geomorphic features entered the rasterizer. 245 and 71 respectively were represented at cell centres. Four benthic features had no surviving cell centre in the window. No inference about their habitat area is made.
- The 720 × 720 display has 518,400 cells. The 360 × 360 WorldCover crop uses nearest-neighbour expansion. Display resolution cannot increase source precision.
- There are 100,177 cells with both classes, 268 bottom only, 5,477 shape only, 397,238 unclassified water, 14,782 mapped land, 260 uncertain shoreline and 198 conflicts. These are display counts, not independent samples.
- The [regional OBIS audit](../scientific-field-checks.md) supplies the qualitative limits and aggregate counts. No animal points, media or occurrence rows were imported. Manta position errors exceed the map width and neither target group has depth. Animated octopus behaviour, fish and lighting remain illustrations.

## Checks and next work

Use the [README instructions](../../README.md#add-the-maldives-map) before the complete build. Run `pnpm check`, `pnpm test:e2e`, `pnpm build`, `python3 tools/preview.py` and `node tools/check-preview.mjs`. Synthetic tests require no raster dependencies. Review again before updating either the canonical source hashes or the derived digest. Keep the release local pending expert and physical-device review.

Step 5 starts with the Monterey survey dates, then seasonal Arctic ice and evidence for the abyssal plain. The mapped Maldives window must not be used as evidence in those scenes.
