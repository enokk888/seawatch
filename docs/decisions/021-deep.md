# A light in the canyon

## Experience

Open `/#deep` from Life, the end of either descent or the menu. The beam starts on the first observation. Pointer movement, touch and arrow keys steer the spotlight. Wide beam expands the search area. Enter on the canvas or Find signal aims at the specimen. Select any depth to travel in either direction. Pause motion skips camera travel and freezes the marine snow. Reduced motion starts paused. If the graphics layer fails, the route and record links remain readable.

The camera moves between separate observations ordered by recorded depth. The depth counter between stops interpolates for storytelling. The cliffs, ledges, illumination, specimens, relative scale and travel time are illustrations. No actual vehicle track or species range is implied. The models are based on descriptions, without a photographic match to the specimens. The last station uses a mapped grid value from a different site.

## Records and limits

The release supplies the same anchor as Life. Later scenes require measured depth and a matching status and description in the [SEANOE survey](https://doi.org/10.17882/105454). Select the deepest matching Lophelia framework, first deeper solitary caryophyllid description, dead oyster description and deepest positive MADREP vertical wall encounter, retaining only increasing depths. The deepest-match rule uses the highest record ID when depths tie. Records 1452 and 1453 both report 636 m on LD_P11. Missing matches are skipped. The survey source terminology is preserved. The synthetic pack uses only its labelled practice observation.

| Depth | Record in the reviewed release | Treatment |
| --- | --- | --- |
| 258 m | 1 | Madrepora detection |
| 355 m | 212 | Lophelia framework detection |
| 421 m | 1236 | Solitary caryophyllids in the description, needs review |
| 506 m | 1221 | Dead Neopycnodonte zibrowi in the description, needs review |
| 636 m | 1453 | Madrepora detection on a vertical wall |

For the last stop, search within four 500 m grid steps on either axis of the final observation. Use the nearest valid study cell with a deeper [GEBCO](017-orbit.md) centre sample and zero rows in this release. Ties prefer shallower centres, then scan order. All rows count towards occupancy, including unresolved and depthless records. The reviewed example has a mapped depth of 705 m. This is neither a surveyed depth nor a limit on marine life. No qualifying cell means no gap stop. Check square links directly to the pinned coverage layer.

## Verification

Run the README imports and `pnpm check`, `pnpm test:e2e`, `pnpm build`, then with all real packs `python3 tools/preview.py && node tools/check-preview.mjs`. Check the record IDs and review labels, the exact empty map cell and keyboard and graphics failure paths. There are no new imports or changes to underlying observations.

Next include this route in the independent walkthrough on physical devices and Safari. Ask visitors to distinguish measured depths, descriptions under review and the final grid sample.
