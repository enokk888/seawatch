# 066 — Swimming beside a guide and over Lantern canyon

## Acceptance

From the Maldives, choose **Follow manta**. The ray crosses toward the side while the swimmer draws level, then leads through Pearl grotto. Turn to take control. **Resume with manta** continues from the same position while still on the guide path. Moving away offers a restart. Choose **Ride current** at the grotto. The swimmer slows, rises and looks down into Lantern canyon before levelling out at the Marigold.

Take control over the school and use Q or Dive to descend. The channel walls constrain lateral motion. Rise or ride the current to rejoin the path above the cleft. Home restores the start. Keyboard and touch use the same motion model.

## Design

Both swim controllers integrate velocity in world space with exponential drag. The swimmer accelerates over several frames, coasts briefly on release and brakes faster when reversing. Changing the view leaves existing momentum in its original direction. A small roll follows sideways motion. Breathing changes only the rendered camera height. The Gulf of Lion reaches five scene units per second in motion to keep its first second of travel near the previous 4.2 units. Paused manual steps retain direct positioning without inertia. Stop, blur, reset and modal entry clear momentum. Optional guided trips still require explicit activation.

The channel is cut below the existing route. Its bed and collision limits share the same profile. The simulated gauge includes vertical movement below the rim. The school uses instanced bodies and fins and shares the existing fish geometry. The canyon uses the wreck light while the wreck is distant. These are illustrated movements, animals and landforms. No provider data, geographic positions, evidence labels or observation depths change.

## Verification

Run `pnpm check`, `pnpm build`, `python3 tools/preview.py` and `pnpm test:e2e`. The deterministic glide tests cover frame intervals, steering, braking, guide interruption and resumption, canyon limits and the current returning to the wreck. With the verified preview on port 4195, run `node tools/check-swimming.mjs`, `node tools/check-preview.mjs`, `node tools/check-stills.mjs 1` and `node tools/measure-swim.mjs 4195 --headed`. Compare callback timing and submitted renders on the same hardware.

The next review is sustained touch steering and motion comfort on a physical phone, especially the guided look down and the change in field of view. Live provider availability is outside this rendering check.
