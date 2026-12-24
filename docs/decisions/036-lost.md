# 036 · Lost expeditions

## Story and controls

From any illustrated habitat, choose **Free swim → Lost expeditions**. Swim through the open pressure hull, flooded lab and listening array. **Signals** lists all three locations. Select a row and **Go to signal** to travel directly to it, or use the suggested guided leg. Steer to take control. Home returns to the wreck. Escape closes the archive before leaving the expedition.

Choose **Recover tape** near each recorder. **Play recording** plays a four-second simulated hydrophone reel. Read the accompanying fictional crew note and compare the traces. After recovering all three, **Send reply** guides you to the listening ring. Turn on ocean sound to hear all nine notes there. The final scene also works silently. Use P for a photograph.

## Design and limits

The team, investigation, recordings, scale, structures and events are invented. The notes are written clues. No actor, provider recording, live source or geographic find is represented. Each reel is synthesized from a repeatable noise bed and three pitched pulses. The player runs only on request, separately from ocean ambience. Closing, changing the tape or hiding the page stops playback.

Recovery uses journal moments in the current browser. Any retained chapter of the same data mode contributes to the archive, including a chapter still in memory. Deleting the only chapter holding a tape removes its saved progress. The visual ending can be replayed after recovery. No account or new storage service is needed.

The route reuses the abyssal terrain and movement controls, with a separate lazy 3D scene, passage bounds and camera framing tests. The swimmer can cross small fittings, and distance to a stop determines recovery. Guidance eases to the centreline. Photo labels use projected landmarks and approximate visibility.

## Evidence

Run `pnpm check` for tone order, persistence boundaries, steering, framing and out-of-order visits. The 320 × 568 Chromium journey passed locally with `pnpm exec playwright test -g 'lost expedition tapes'`. It checks keyboard entry, playback, reload, recovery, photography and return. With the real packs prepared, use `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs`, then `pnpm test:e2e`. Next assess listening levels and wayfinding on physical phones and Safari.
