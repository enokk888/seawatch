# Free swimming in the illustrated canyon

## Navigation

The existing [encounter view](018-encounters.md) offers a second camera mode. The same renderer, lighting, models and verified records are used throughout. The swim starts facing the selected animal. Rotate by dragging or with the arrow keys. Swim with WASD, rise with E and dive with Q. The touch pad supports held movements. Home resets position, Escape returns to encounters and Enter inspects a nearby discovery with the canvas focused.

The central signal points towards the next unseen encounter. Move forward when aligned. Guide me steers to a viewing position and Next signal continues the route. Stop, manual steering, hiding the tab or opening the menu cancels the guide. Automatic guidance cuts directly to the destination with motion paused or reduced. Returning from inspection restores the swimmer's position and orientation. Checkmarks and position last only within this visit to the encounter view.

## Meaning and limits

Scene coordinates and camera speeds are arbitrary. A discovery requires proximity and facing the scene target. The swimming volume has bounds and a floor clearance rule. These are simple camera constraints, without detailed collision physics. Nearby rock formations, including the shelf behind the starting point, are procedural. The distant surveyed relief and encounter provenance follow decision 018. The separate sightings share an illustrated space for exploration. The recorded depths belong to the observations and cannot be inferred from the camera height.

An absent regional guide leaves the coral survey available and hides unsupported swimming animals. Return to Encounters to retry the guide. No provider downloads, new observations, persisted game state or device permissions are introduced by this mode.

## Checks and next review

Run `pnpm check` for frame-rate independence, facing, travel bounds and guide interruption. Run `pnpm test:e2e` for manual keyboard discovery and the return from inspection with an unavailable guide. With the full data packs, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` for the touch route through all three records in the packaged app.

Next include free swim in the independent pilot on a physical phone and Safari. Observe whether a first-time visitor can find a signal, stop, inspect a record and return unaided. Check motion comfort and whether visitors understand the separate sightings.
