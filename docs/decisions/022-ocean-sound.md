# 022 · Sound for the illustrated ocean journey

The journey uses original stereo synthesis. The [Sound Map](011-sound.md) keeps the Vancouver Island recordings, credits and station information separate. The imagined calls have no species attribution. The quiet ending represents a gap in our survey coverage. It says nothing about acoustic conditions or animal abundance.

## Listening route

1. Open the speaker at `/#world`, choose **Play sound** and close the panel with Escape or a tap outside it. Follow the flight into **Full descent**. The wash grows as the globe approaches. The depth control takes away the brightest layers and brings up the vehicle as depth changes.
2. Visit `/#reef` in the same journey. Listen for tiny pops in the meadow and try the dive light. In free swim, movement drives the motor and turning shifts the stereo balance of nearby effects. The swim heights, mix depths and heading are artistic controls in an illustrated scene.
3. At `/#deep` sweep the beam off centre, change its width and find a signal. The switch and discovery tones follow the beam. At the final empty cell the whole scene fades to a trace. Return to an observation to bring it back.

## Implementation and verification

One Web Audio context runs only after a playback gesture. The local AudioWorklet renders the seeded water noise, drifting harmonics, intermittent calls, bubbles and cross-channel delays independently of WebGL. It reads a new target mix every 50 ms, smoothing depth, movement, pan and level. The output gain controls both channels. Mute, hiding the page and leaving the journey stop the session. Returning requires a fresh playback gesture. No microphone, provider requests, stored preferences or audio-only findings are involved.

Use a current browser on HTTPS or localhost with AudioWorklet and HTML popover support. If sound startup fails the visual journey remains available. All sounds are optional, including with reduced motion.

Run `pnpm check` for spectral balance, level, panning, echoes and sample rates, then `pnpm test:e2e` for a Chromium output meter, keyboard volume and mute, and the touch failure path. After the README imports, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` to check the packaged worklet across the journey. No change to source imports.

Next, listen on physical phone speakers and headphones, including Safari. Check the lowest layers, interruptions and stereo balance during a long swim.
