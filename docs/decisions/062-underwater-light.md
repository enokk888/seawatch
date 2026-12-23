# 062 · Underwater light and habitat detail

## Acceptance

Enter a free swim from Earth, look across the surface and then down at the bed. The surface and the sun stay in the same world direction as you turn, the beam follows the pointer through suspended particles, and the guide remains visible on a narrow phone. Swimming, following, photographing, and opening and leaving evidence retain the existing controls.

## Rendering choices

- In the five habitat dives, reconstruct the viewing ray from the current camera rotation and inverse projection. Project the ripples onto that direction and fade scattered light with shelter, depth and dusk. A shared, seeded texture supplies water structure, moving light patterns and surface detail. The deep sites skip the sunlit caustic samples.
- Attenuate warm colours faster with distance and compress highlights without clipping individual channels. The canyon keeps its own water model and survey geometry. Its stone shading now follows world coordinates across adjoining faces.
- Share vertices across outcrop seams and split static batches into spatial patches for frustum culling. A cupped coral plate uses 320 triangles instead of 384 in three overlapping cylinders. Each jelly uses a single indexed line draw for its tentacles. Bell markings replace separate rib and rim meshes.
- The illustrated manta approaches face first and turns down the existing route. Its opening scale adapts to portrait framing. The vent guide moves aside to expose the chimney. No swim paths, obstacle records, provider data or evidence classifications change.

These are artistic approximations. The colours, visibility, bioluminescence, plume movement and animal poses are simulated. The observed canyon record describes the survey encounter only. The rendering does not reconstruct survey imagery or predict what a diver would see at a particular depth.

## Verification

Run `pnpm check`, `pnpm build` and `pnpm test:e2e`. Geometry tests exercise closed edges, facing normals, triangle count and tentacle attachment through contraction. Use the verified local release on port 4195 for `node tools/check-swimming.mjs`, `node tools/check-preview.mjs` and `node tools/check-stills.mjs 1`. The swim check catches WebGL shader errors as well as navigation failures.

For a matched desktop comparison, run `node tools/measure-swim.mjs 4195 --headed` and repeat without `--headed` for the headless driver. Use the same viewport and driver for each build. This runs the lagoon, abyss and canyon at 1280 × 800 with W held for 16 seconds per site. The first four seconds are warm-up. The tool records animation callback intervals, scene clears and final buffer size. These timings do not measure display presentation or guarantee performance on other devices.

The next unblocked review is a sustained swim on a physical phone, checking heat, battery use, portrait framing and resuming after backgrounding. Live archive providers are outside this renderer check.
