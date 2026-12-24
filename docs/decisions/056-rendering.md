# 056 · Rendering over repeated dives

The opening [film](054-living-ocean.md) now uploads only the verified global relief image. Its path approaches the Maldives. The Mediterranean, Gulf of Lion and interpolated canyon textures remain on the interactive globe. The opening skips generating the 2880 × 1728 canyon relief canvas. Changing destinations cancels pending globe manifest and image requests. No provider, observation or release selection changed.

## Keeping the journey responsive

- Retire a detached canvas with the optional WebGL context loss extension after scene disposal. Leave connected canvases alone when an effect restarts. A lost context on a live scene still follows its existing recovery path.
- Keep one resize observer through the descent. Update the depth readout and beam coordinates only when they change. Compare poses for redundant draws only when motion is paused.
- Group dense fixed formations into spatial patches. Three.js can skip patches outside the view. Instance transforms, colours and collision geometry stay intact. Retain one seeded 256 KiB pattern in memory, with independent GPU textures per scene.
- The reef, habitat and canyon renderers measure the interval between draws. Sustained intervals over 46 ms step the drawing scale down. Frames of 120 ms or more count more heavily. Gaps over 1.5 s reset the measurement window. Five seconds of steady intervals of 37 ms or less allow one step back up. Scene resolution can fall to 55% on each axis, subject to a target floor of 540,000 pixels or the original limit on smaller screens. Text stays at native resolution. The camera redraws at the original scene limit before copying a photo.

## Reproduce locally

After the README data imports, run `pnpm check && pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` and `pnpm test:e2e`. Synthetic tests cover slow frames, recovery, photo dimensions, spatial grouping, texture requests and context retirement. Serve the production build on port 4195. Run the following separately from other GPU workloads.

- `node tools/measure-journey.mjs 60` opens a fresh browser, switches between five film shots and explores the canyon with reduced motion. It returns to orbit and samples the JavaScript heap after forced garbage collection on each round. The script checks that one context remains active at the end in Chromium with the loss extension. Each visit creates a real journal entry in the disposable browser.
- `node tools/measure-journey.mjs motion` samples animation callbacks in the moving lagoon at 1600 × 900 for eleven seconds after four seconds of warmup. These timings include browser scheduling and do not measure displayed GPU frames directly.

## Development measurements

Compared with commit `2a4deae` on this machine in local headless Chromium. Opening Life image bodies fell from 2,012,108 to 860,272 bytes. One 1366 × 768 cold browser run reached the visible Earth check in 435 ms versus 719 ms. Over four rounds, 28 of 29 created contexts reported retirement with the last Earth view still open. Previously no retirement events were observed. This does not establish a prior GPU leak, since the browser can collect contexts without sending an event. The post-collection heap was approximately 15.3 MiB in both runs.

In the software-rendered lagoon, the median animation callback interval fell from 517 to 285 ms. The latter run finished at a 979 × 551 drawing buffer. This is still slow. These measurements are sensitive to hardware, warm caches and other workloads. They establish neither a universal frame rate nor multi-hour stability.

Next, profile sustained motion, heat and memory on physical mobile devices and Safari, including camera capture and repeated dives. Review a lower-cost rendering path for devices without usable hardware acceleration.
