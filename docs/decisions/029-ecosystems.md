# 029 · Five illustrated ecosystems

Open **Explore → Ocean ecosystems** or choose the destination from the Journey menu. Each region has a shareable hash, an orbit waypoint and three stops on a short local route. Selecting a region turns the globe by the short longitude arc. Enter with the pin or the dive button. Returning to the selector retains the region. The previous canyon flight and field guides remain available on the globe.

## What is real

The five coordinates are editorial regional waypoints. **Inspect terrain** opens the numeric world viewer at that coordinate, preserving an explicit Life snapshot. The table gives the nearest samples from the local GEBCO grid solely to check that the waypoints fall over water. They do not measure habitat or camera depth. The quarter-degree spacing can miss whole reefs. See [010](010-world.md) and [017](017-orbit.md) for grid provenance.

| Route | Regional waypoint | Nearest sampled elevation and TID | Field reading |
| --- | --- | --- | --- |
| `#lagoon` | 5.17° N, 73.14° E | −298 m · 11 | [Maldives reef mantas](https://www.mantatrust.org/6000th-reef-manta-ray) |
| `#kelp` | 36.64° N, 121.91° W | −40 m · 40 | [Monterey Bay Aquarium on kelp forests](https://www.montereybayaquarium.org/animals-the-ocean/ecosystems/kelp-forest) |
| `#arctic` | 73° N, 65° W | −2,303 m · 41 | [NOAA Fisheries on belugas](https://www.fisheries.noaa.gov/species/beluga-whale) |
| `#vents` | 9.83° N, 104.29° W | −2,810 m · 11 | [NOAA on hydrothermal vents](https://oceanservice.noaa.gov/facts/vents.html) |
| `#abyss` | 13° N, 141° W | −4,812 m · 40 | [NOAA Ocean Exploration on abyssal plains](https://oceanexplorer.noaa.gov/ocean-fact/what-are-abyssal-plains/) |

The WebGL scenes use original procedural meshes, art-directed lighting and opt-in synthesized audio. Camera paths, animal presence, ice cover, colours and the luminous drifters are illustrative. No biological records, modelled distributions or survey counts are generated. Field readings are outbound links. The browser does not request them during a dive.

## Controls and storage

Drag or use arrow keys to orbit and tilt. Plus, minus and Home zoom and reset. The numbered buttons glide to a stop. A paused or reduced-motion visit jumps there directly. Each route starts a new chapter on the first rendered arrival. Reaching a stop records its name once. The journal sketch is ordered by first arrival. No depth is assigned. Press **P** to freeze a scene and save a labelled photograph. Photos taken in transit keep that label. Both the journal and album stay local. The encyclopedia retains its seven species from the Gulf of Lion.

## Verification

Run `pnpm check` and `pnpm test:e2e` with synthetic fixtures. Prepare the real pilot and Life artifacts using the README, then run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` with the full preview packs. Check five regional selections, three stops per route, camera labels and shader errors. The keyboard test covers a reduced-motion ice dive, context loss and retry. Desktop and narrow Chromium walkthroughs include the selector at 320 px and saving a vent photograph to a chapter.

Next validate frame pacing, memory after repeated destination switches, audio and touch controls on a physical low-power phone and Safari. No production release is included.
