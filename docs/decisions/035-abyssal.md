# 035 · Abyssal frontier

## The dive

Open **Free swim → Abyssal frontier** from any ecosystem. Use the touch pad or WASD and E/Q to follow the blue trail. **Ride to bones** guides the swimmer between the vent columns and stops facing the open jaws. **Side view** moves to an overlook. **Trace the cable** carries the swimmer through the ribs and on to a survey lander. Steering cancels guidance, and selecting a guided leg starts motion even when the trip began paused. Home returns to the vents. Escape or **Back to swim** restores the original position, lamp and motion setting.

Near the lander, turn off the dive light. A moving striped projection appears above the instrument. Enable ocean sound to hear a synthesized phrase. Turn the light on or swim away and the projection disappears. Press P to photograph it. The journal records framed subjects once per chapter.

## Design and limits

This is an illustrated story. The skeleton, vent community, scale, proximity, path, lander and transmission are invented. The excursion adds no research observations or recordings. The animation reuses the whale geometry from Great migrations. The audio is generated locally. A single scene loads on demand and shares the existing canvas, capture and disposal paths. Instancing groups the rock crusts, worms, plume particles, fish and vertebrae.

Movement uses local scene coordinates. Manual steering checks the floor, vent cores and lander body. Individual ribs, animals, rubble and cable are scenery and can be crossed. Guidance eases back to the middle of the trail. The frame check uses projected positions within range, so partial visibility and occlusion are approximate.

## Checks and next review

Run `pnpm check` for the route, manual takeover, camera framing in two orientations, proximity, lamp and audio. Run `pnpm exec playwright test -g 'abyssal trail'` for the 320 × 568 touch and keyboard journey, photo, journal and return. The focused walkthrough passed locally. With the real packs prepared, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` and `pnpm test:e2e`. Next assess guidance, GPU performance and sound on physical phones and Safari.
