# 023 · Underwater lighting

## Experience

Opening an animal in the encounter dock brings it forward from the haze over 3.6 seconds. Pause motion, reduced motion and inspection skip the entrance. Free swim keeps the original poses, guide and discovery distances. Turning the dive lamp off fades warm light first, leaving blue rims and slowly revealing glowing particles. Turning it back on restores the daylight palette.

The [living meadow](020-meadow.md) still requires a qualifying Sea sparkle record for its glow and record link. The canyon uses an independent, unnamed decorative particle field. It supplies no discovery or evidence. Light, brightness, motion and proximity effects are artistic choices. None of the illustrations establish that an animal produces light or that two species occurred together. The final [survey gap](021-deep.md) has no luminous eddies. It remains a statement about coverage.

## Rendering

The existing Three.js scenes share seeded, depth-tested point clouds. The vertex shader bends four strands in space and brightens particles near a passing subject. In the meadow, camera travel also excites nearby particles and the wake decays as movement stops. No additional frame loop or downloaded assets are required. The reef shader projects moving caustics onto upward-facing surfaces, shades silhouettes and fades distant terrain into the same water as the background.

The deep vehicle light uses eight samples per pixel to approximate scattering between the lens and the observation plane. Particles use the same offset and beam width. This is a visual approximation with no shadow map or per-pixel measurement of water clarity. The existing pixel budgets still apply.

## Verification

Run the README pilot and Life imports, then `pnpm check`, `pnpm test:e2e`, `pnpm build` and, with the real local packs, `python3 tools/preview.py && node tools/check-preview.mjs`. The tests cover the approach curve, frame-rate independent adaptation, the particle field and the packaged phone view with a brightness comparison and shader diagnostics. Check the squid by keyboard, the meadow and free swim at portrait width and the deep beam at the solitary cups. The next review is sustained motion on physical phones, including Safari and low-power graphics.
