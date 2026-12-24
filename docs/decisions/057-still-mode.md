# 057 · Still mode

The software-rendered lagoon in [056](056-rendering.md) remained slow. **Menu → Still mode** offers a lower-cost way to follow the [film](054-living-ocean.md), visit illustrated stops, read the science and keep a journal. The setting is optional. It applies to Journey, not the separate atlas or research tools. The detailed coverage and voyage views retain their existing graphics requirements and recovery paths.

## Choosing a view

- An explicit choice is saved in this browser when local storage permits. Switch off in the menu to try live graphics again. Turning on Still mode exits free swim and returns to a guided stop. It preserves the current chapter, selected stop and film time. It does not preserve a roaming camera pose. Swimming, lighting controls, live encounters and taking new photos require live graphics. The existing album remains available.
- When the film or a dive cannot create a WebGL 2 context, use stills for this Journey session. This does not overwrite the visitor’s preference. A running dive losing its context retains the existing retry control and shows an illustration while the visitor reads the record. The ordinary globe and ecosystem picker use the basic globe in Still mode.
- The film stops its clock while the page is hidden. In Still mode a timer updates the running film roughly nine times per second. Habitat stops do not need a continuous render loop. The interactive descent starts paused in Still mode.
- Unavailable global relief, missing illustrations and missing source packs remain explicit failures. Available text and other chapters remain accessible. Selecting a still records a visit, without asserting a discovery or sighting.

## Art and evidence

The 25 WebP illustrations in `apps/web/src/journey/stills` are original SeaWatch scene renders, 1440 × 900. They add about 2 MiB to the preview archive. The browser requests the selected image on demand. These pictures contain no survey labels, sample values or external footage.

The habitat frames use the five existing `biomeSea` scenes, one per guided stop. The five canyon frames use the branch, wall, cups, shell and gap models in `canyonDeep`. The coral encounter reuses the branch. Hake, squid, salema, wrasse and seagrass use the existing encounter models with the survey shelf hidden. These illustrations are independent of release selection. The film’s Earth is drawn from the verified GEBCO image using the basic globe projection. Evidence, review status, depth, journal entries and links are derived from the active release through the existing code paths.

## Verification

Run `pnpm check` and `pnpm test:e2e`. Synthetic browser tests cover blocked WebGL, evidence, retained notes, keyboard and touch, absent imagery and a two-hour simulated clock advance while hidden. For real data, follow the README imports and run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs`.

Serve the production build on port 4195. With Playwright Chromium and WebKit installed, run `node tools/check-stills.mjs 30`. Each browser uses an isolated 390 × 844 touch viewport with WebGL 2 blocked, revisits all six film chapters and enters the Maldives, canyon, vent and abyss scenes each round. It also checks the remaining habitats and reef encounters, all 25 distinct images, the 258 m reading and the absence of the live 3D imports. This is a repeated navigation check. The hidden-tab simulation does not establish real battery endurance.

Next, measure energy, thermal behaviour and recovery after operating system suspension on physical phones, including Safari and Android Chrome. WebKit automation alone cannot verify these.
