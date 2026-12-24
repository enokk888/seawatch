# 037 · Watching a habitat

## Controls

Choose **Watch** at the bottom of a guided habitat or press F. On a small screen use the film icon. This centres the scene and replaces the field panel with short captions from the existing habitat notes. The dive stays illustrated and the same stops, sources, journal entries and photo subjects apply. Use the caption button to keep only the location and stop count. Camera and sound remain available. No recorded narration is included.

When motion is playing, the camera lingers for 12 seconds before gliding to the next stop. The tour stays at the third stop. Drag to look, use the arrows to change stops, or pause to study a detail. P frames a photo. Escape, F or the close button returns to the guide. Reduced motion starts paused and selecting a stop while paused cuts directly there. A hidden tab or open dialog suspends the tour.

## Rendering

The habitat renderer builds a small repeating texture with separate channels for mineral grain, wave distortion, fine detail and cellular light. A second map shades the sand around existing obstacles. Standard materials share water colour attenuation, procedural texture and edge lighting. A light cone, distance haze, animated shafts and drifting particles approximate scattering. These are artistic effects. Shadows approximate contact on the original habitat floor. They do not trace the outlines of moving animals.

Geometry changes include flexible grass, branching sea fans, ruffled table corals, rippling kelp, forked fish tails, a marked manta, smoother mammal profiles and translucent jelly folds. Lighting and texture also apply to standard materials in the optional excursion scenes. The camera drift and framing are part of the five habitat guides. Geographic and research views are unchanged.

## Verification

Run `pnpm check` for deterministic texture, floor, portrait framing and glide checks. Run `pnpm exec playwright test -g 'watch mode|touch swimming and safe exit at lagoon'` for keyboard and touch, photography and return. Both focused journeys passed locally. Compare the five illustrated stops at desktop width and the narrow phone view with reduced motion. For the release run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` with real packs prepared, followed by `pnpm test:e2e`.

Next review frame pacing, composition and heat on physical phones, including Safari. Manual zoom and steering can still move a subject outside the shot.
