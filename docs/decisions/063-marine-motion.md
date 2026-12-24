# 063 · Marine animal motion

## Encounter

Open `#swim-lagoon` with motion enabled and wait through a complete pass (about 17 seconds). The manta approaches, banks and comes around again. The camera stays under the swimmer's control. Move forward along the route or choose Follow manta. The guide turns toward the cave even when the swimmer joined several laps in. Pausing freezes the animation clock. With reduced motion, manually advancing the route can still turn the guide.

## Models and references

- The reef manta has one closed disc with a thick centre, thin tips, rolled cephalic fins, a tapered tail and a dorsal fin. Shoulder patches and belly markings use undeformed coordinates. The [Manta Trust guide](https://www.mantatrust.org/mobula-alfredi) and [Australian Museum account](https://australian.museum/learn/animals/fishes/alfred-manta-manta-alfredi/) informed the markings. They do not identify a real individual.
- [Fish and colleagues](https://digitalcommons.wcupa.edu/bio_facpub/40/) describe asymmetric strokes and waves along and across the fins. The animation integrates angles over fixed span segments and delays the trailing edge. This preserves the central axis length of each fin while allowing the tips to curl inward.
- The [California sea lion foreflipper study](https://doi.org/10.1111/j.1469-7998.1987.tb05113.x) informed the stronger shoulder sweep and quieter hindquarters. The beluga has a rounded forehead and a low ridge along the back, following [NOAA Fisheries](https://www.fisheries.noaa.gov/species/beluga-whale). The front and rear blades share the existing shoulder and tail transforms.
- A per-instance bend moves schooling fish bodies with their tails. Jelly pulsation varies between animals. The existing camera, free swim, controls, photos, evidence and data releases are unchanged.

All motion, colours, scales, path choices and timings are illustrative. In particular, the opening size adapts to portrait framing. These are authored encounters without measured locomotion, animal avoidance or a fluid simulation. No field sighting or measured behaviour is inferred.

## Reproduce

Run `pnpm check`, `pnpm build` and `pnpm test:e2e`. The marine tests check closed edges, stable facial positions, fin span, repeatability, desktop and portrait framing, joining after many laps, and leaving a follow session. On a verified production preview at port 4195, run `node tools/check-swimming.mjs` and `node tools/measure-swim.mjs 4195 --headed`. Compare the same driver, viewport and route with [decision 062](062-underwater-light.md). The samples measure animation callbacks and scene clears.

The next unblocked review is a sustained session on a physical phone, including an orbit, manual approach, following, a photograph and resuming after backgrounding. Live providers and species-level expert review are outside the automated checks.
