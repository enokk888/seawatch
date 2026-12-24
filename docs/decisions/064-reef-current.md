# 064 · Reef growth, currents and shadows

## Acceptance

Start in Coral gardens, look down, then swim between the sea fans. Check that the bases stay planted, the outer branches flex, and the sand darkens around the roots. In Kelp forest, watch the trailing blades, hold position and compare moving shadows to the fronds. Swim low and stop to see the disturbance subside. Check that a paused photograph holds the water still. Continue through the passage and back without switching controls.

## Scope

- A shared procedural current combines two waves in scene coordinates. The grass, fans, kelp, suspended particles and vent plumes sample it at their positions. The canyon uses the same pattern for its meadow and suspended particles. The habitat swim also displaces nearby plants and particles based on swimmer speed. Time freezes with the dive, and abrupt position or time changes clear the disturbance.
- The branching fans are flexible. The solid coral plates keep their shape. The plates use 370 triangles each and a patterned surface. Kelp blades, floats and stalks share one indexed mesh per patch. The connected forest uses the same geometry. Ground cover avoids large mapped obstacles. Extra contact shading affects the seabed texture only and never enters movement collision checks.
- Sunlit lagoon, kelp and ice dives use a filtered directional shadow map at 1024 × 768, or 640 × 480 when initialized below 600 CSS pixels wide. Larger rock formations, plates, sea fans, kelp and the animal guides cast. Thin grass, gravel and schools receive shadows. The visible and depth shaders apply the same deformation with the same clock and wake. Shadow updates fade and stop in full darkness, in shelter or beyond the lit area. The abyss, vents and separate canyon do not use this shadow pass.
- Known software rasterizers start at the existing reduced drawing scale, keep the full-resolution photo path and skip the additional shadow pass. Seabed contact shade, moving vegetation and the wake still render. Unknown drivers retain adaptive resolution and the full lighting path. The local driver string is used only for this decision.
- The kelp canopy also modulates light from the existing water texture. All current patterns, growth, light and the wake are artistic simulations. No oceanographic measurement, survey record, species claim or saved dive was added or changed. The [evidence rules](041-evidence.md) still apply.

## Reproduction

Run `pnpm check`, `pnpm build` and `pnpm test:e2e`. The new geometry and clock tests cover fixed roots, matched depth deformation, wake easing and resets, plant clearance and the distinction between contacts and obstacles. On a verified production preview on port 4195, run `node tools/check-swimming.mjs`, `node tools/check-preview.mjs` and `node tools/check-stills.mjs 1`.

Use `node tools/measure-swim.mjs 4195 --headed` for moving dives and add `--hover` with GPU acceleration to hold position under the lagoon and kelp lighting. The benchmark counts clears of the display framebuffer separately from clears of the offscreen shadow buffer. It reports animation callback intervals, not guaranteed displayed frames. Use the same hardware and viewport for comparisons.

The next unblocked review is a sustained swim on a physical phone, checking heat, battery use, portrait shadows and background recovery. Live provider availability is outside this rendering check.
