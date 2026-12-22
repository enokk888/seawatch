# 055 · Returning from exploration

When a viewer leaves [The living ocean](054-living-ocean.md) through **Explore here**, the upper left corner shows a clapperboard and the departure time. **Return to film** brings the viewer back paused. The label shows whole seconds while playback retains the fractional second. This shortcut belongs to the mounted Journey and survives visiting other destinations within it. Closing the film clears the shortcut. Browser Back continues to use the original history entry. Reloading a dive or leaving Journey can lose the shortcut.

## Following one photograph

1. Save a picture in the [album](026-photography.md). From a saved photo, **Open dive chapter** looks up the original visit in the [journal](027-journal.md). A match requires the same chapter ID, release and synthetic flag. Older photos without a chapter have no shortcut. A deleted or inaccessible chapter leaves the album open with a message.
2. Select a journal photo to see the full frame. Arrow keys or the previous and next buttons move through just that chapter. Expand the saved evidence to see the original source and limits where available. A photograph of the simulation stays an illustration even when a survey record informs the scene. The viewer reads the saved note without querying a newer release.
3. Escape backs out one dialog at a time. The journal and album stay mounted underneath. Their scroll position, notes and unsaved caption are retained. The viewer is read-only. Caption edits and deletion remain in the album. Chapter downloads still embed the images and omit interactive buttons.

The link changes neither the dive route nor the stored data format. Notes and photos remain local to the same browser and origin. This does not restore a historical 3D camera position.

## Checks

Run `pnpm check` and `pnpm test:e2e`. The synthetic journeys exercise a paused return at 34.5 seconds, a 320 px layout, keyboard focus, separate dives, evidence, photo paging, edits, export and a missing chapter. With the README imports, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` to follow the Blue tide preview by touch through the packaged album, journal and back. Its fiction label must survive the round trip.

Physical phones and Safari still need review. The next task is to measure startup, rendering and memory across repeated transitions between the film and interactive dives.
