# 032 · Night returns

In **Free swim**, use **Night dive** to skip to darkness with the lamp off or **Day dive** to restore daylight and the lamp. The simulated clock runs for four minutes from day through dusk, night and dawn. Opening a dialog or pausing motion freezes it. The time of day is independent of the computer clock and real local conditions. It is an artistic lighting cue even at the deepest wreck.

## A familiar place

Reach either wreck in the [passage](031-passage.md), then press Home to find **Revisit at night**. The same shortcuts appear when entering free swim on a later visit. Only discovered wrecks are offered. At the Marigold, wait by the wheelhouse with the lamp off. At the Petrel, watch for the drifting bells. Rising, swimming or turning on the lamp causes the animals to withdraw. Paused and reduced-motion views show the resulting pose immediately. Photos keep the simulated time and lamp setting.

The journal is the only persistent memory. A visit is one distinct chapter with that wreck discovery. Repeated passes in the current chapter unlock the shortcut without increasing the count. Free swim reads saved chapters on entry and separates synthetic from real-pack sessions. Deleting a chapter takes effect on the next entry to free swim. With site storage blocked, only in-memory progress is available. There is no account, tracking service or cross-device sync.

A quiet encounter earns one journal moment per animal per chapter when a resident projects into the camera frame. The framing test checks the centre of a resident and does not resolve partial occlusion by geometry. Earlier visits and calm encounters reduce the wait on later dives. An independent seed per swim changes movement, current strength and encounter timing. Daytime schools disperse after dusk, the night plankton pulse in waves and the optional synthesized calls change pitch and cadence. These are illustrated behaviors with no new species records.

## Verification

Run `pnpm check` for the cycle, memory isolation and response to movement and light. Run `pnpm test:e2e` for the narrow-screen crossing, reload, keyboard night return, lamp, photo and journal. After preparing the real packs, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs`. Next assess sustained night rendering and simultaneous touch gestures on physical mobile hardware and Safari.
