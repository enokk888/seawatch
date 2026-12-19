# 033 · Great migrations

From any illustrated ecosystem, enter **Free swim → Migrations**. Choose **Sound → Play sound** before **Begin crossing** to hear the approaching family. Sound is optional and synthesized. A caption identifies the first call on the left. The excursion waits for explicit playback, including with reduced motion.

Two adults and a calf cross the light. A school of 1,400 fish forms a rotating bait ball. The camera joins a pod of seven dolphins. **Join dolphins** skips to that leg after playback starts. Move relative to the pod with the swim pad or WASD and E/Q. Drag or use arrows to look. Home centres the camera. Pause to hold a pose, press P to frame a photo, or choose Replay. A dolphin occasionally rolls. Enter from a night dive to see luminous wakes.

Escape or **Back to swim** returns to the departure position, lamp and motion setting. Automatic animal or current guidance stops when leaving the habitat. The simulated day clock continues during playback. Like the passage, this is a staged excursion available from every region. The animals, call, path, timing and fish counts are artistic choices and have no corresponding survey records.

## Implementation and checks

The habitat renderer lazily builds a separate open-water scene on the same canvas. Captures use the last rendered scene. Procedural body sections, swept fins and deforming flukes use the same local animation clock as the encounter cues. The audio worklet follows the reported phase with smoothed gain. The journal records framed moments once per chapter. Framing uses the animal or school centre and distance, so partial visibility or occlusion may differ from the label.

Run `pnpm check` for call timing, channel energy, pause, camera framing, roll and movement. Use `pnpm test:e2e` to check touch entry, sound opt-in, photography, journal and keyboard exit. With real packs prepared, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` to check the packaged atlas. Next assess pacing, stereo playback and controls on physical phones and Safari.
