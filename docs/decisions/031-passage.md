# 031 · Beyond the cave mouths

Each [free swim](030-free-water.md) opens onto the same fictional passage. From any stop, follow the animal into its cave and choose **Ride current**, or swim straight through the lights. The three lanes meet among the kelp. Follow the descending floor into Lantern Canyon, through Anchor Sound and the vent field, then down to Midnight Ridge. The current pauses at two wreck overlooks. Choose **Ride current** again to continue. Move or turn to take control. Home returns to the departure channel. Escape restores the original guided stop.

The five real regional waypoints remain separate. The passage is an illustrated sequence of ecosystems with invented locations and staged shipwrecks. No connection between real oceans, survey record, animal track, navigable route or measured depth is implied. The journal and photos retain an illustration label. This feature adds no external requests or data imports.

## Movement and rendering

The existing habitat canvas and clock stay active throughout. The passage is constructed on first swim and split into six groups so distant geometry can be hidden. The bed descends twice. Swimmer height and clearance are relative to that bed. A downstream current affects active forward and reverse strokes. Idle divers stay put. Pausing, steering, opening a dialog or losing focus disengages automatic travel.

The dive lamp, fog, ambient colour and audio mix adapt along the route. Two original weathered hulls share a procedural construction with different scale, paint, damage, mast position and list. Collision shapes approximate the exterior. Wreck interiors are inaccessible and small details or fish may intersect nearby geometry. The fixed passage ends beyond the second wreck. Upstream swimming is possible at every stage. Automatic travel can stop at an obstruction if engaged off the main course.

## Verification

Run `pnpm check` to test the generated obstacles from all three channels, both wrecks, the upstream swim, bed orientation and interrupted travel. Run `pnpm test:e2e` to exercise a narrow-screen crossing, camera labels and journal discovery with synthetic data. After preparing the real packs, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` to check the packaged atlas. Next check sustained performance and touch steering on a physical phone and Safari.
