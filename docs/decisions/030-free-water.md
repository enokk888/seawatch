# 030 · Free swimming in five illustrated habitats

Open [Ocean ecosystems](029-ecosystems.md), dive at any of the five destinations and choose **Free swim**. Each of the three stops launches beside a different channel in the same scene. Swim between channels in the open water in front of or behind the arches. Each leads to its own light formation. The shapes, animal guides and names of all fifteen chambers are invented for exploration. They have no geographic coordinates, measured depth or species records.

## Swimming

- Drag or use arrow keys to look all around. W and S swim along the sight line. A and D move sideways. E rises and Q dives. Hold the equivalent on-screen controls on touch screens.
- **Follow** starts a moving guide at the selected channel, including when reduced motion starts the scene paused. Steer or choose **Take control** to break away. After swimming away, **Restart with** explicitly returns to that channel for another pass. Pausing stops the automatic trip and ambient animation. Manual input remains available.
- Home resets the swimmer. Escape or **Guided dive** returns to the selected stop. Changing stops is a shortcut to the other two caves.
- Inside the arch, switch off the lamp to see the light pattern. Press P to take a labelled picture. The local chapter records each chamber once per visit. Leaving the habitat starts a new visit on return.

## Implementation and limits

The existing habitat renderer uses a centred first-person camera in free swim. A bounded local volume keeps the observer inside the illustrated set. Short integration steps, drag and independent axis collision tests allow sliding along rock faces. The camera has clearance limits at the seabed, overhead ice, major rocks, chimneys and cave walls. Collision volumes approximate the meshes. Soft foliage, animals and small decorations can overlap the camera. The animated animal and the following camera use the same path parameter. This is a staged encounter with a manual exit at any time.

Check with `pnpm check` and `pnpm test:e2e`. Unit tests traverse all 15 passages, interrupt a guide and check obstacles and ice. Chromium tests exercise keyboard swimming, photo labels, discovery logging, touch controls and the return to stop two in all five habitats. With the README data packs prepared, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` to check the packaged atlas. Next test simultaneous drag and thrust, frame pacing and memory on physical phones, including Safari.
