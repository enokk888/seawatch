# 065 — Sunlight and the illustrated descent

## Acceptance

Enter the Maldives swim, drag down to look up, return Home, follow the manta through Pearl grotto and ride the current. The sun should stay in one world direction as the camera turns. The surface should move in perspective. A nearby fin should interrupt the shafts. Light should soften in the ribbon forest and disappear before the first wreck. Swimming back should restore the shallows. In portrait and landscape, the simulated gauge should include both changes in swimmer height and the drop in the floor.

## Implementation

The main habitat sky reconstructs viewing rays from the camera rotation and inverse projection. A repeating four-channel tile supplies two fields of surface slopes. A lit scene uploads its own texture from shared deterministic bytes and releases it on disposal. The vents and abyss skip this allocation. Projected waves, glints and a refracted sky window use the existing simulation clock.

Opaque standard materials and open water evaluate the same directional scattering. The distance to the first surface limits the veil, with warmer colours attenuated more quickly. Shadow direction, caustics and shafts share a sun vector. Shelter, simulated dusk and route progress reduce sunlight. The lamp contributes a soft cone in dark water. This replaces the additive shaft overlay without a second scene render or a full-screen blur. The Gulf of Lion keeps its separate palette and lighting, using the same camera projection for its directional sky and distance haze.

The route compresses different habitats into a short swim. Depth, clarity, colours, the sun angle and the rate of light loss are artistic choices in an illustrated environment. The gauge uses the entry depth and camera elevation without breathing motion. Independent migration and frontier coordinates skip the route floor. No station values, provider records or evidence labels change.

## Verification

Run `pnpm check`, `pnpm build`, `python3 tools/preview.py` and `pnpm test:e2e`. With the verified preview on port 4195 run `node tools/check-swimming.mjs`, `node tools/check-preview.mjs` and `node tools/check-stills.mjs 1`. Compare `node tools/measure-swim.mjs 4195 --headed` with and without `--hover` on the same GPU. Callback timing and render submissions do not measure display presentation or battery use.

The next review is a sustained portrait dive on a physical phone, including heat, glare, touch steering and recovery after backgrounding. Live provider availability is outside this rendering change.
