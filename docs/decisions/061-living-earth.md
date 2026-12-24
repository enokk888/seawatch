# 061 · A visual home for free swimming

The welcome screen now opens on the Maldives. Choose one of six illustrated habitat cards or a globe waypoint, then enter the existing real-time 3D swim. The horizontal strip scrolls on phones and the main navigation moves to the bottom. The pinned Gulf of Lion record remains available via Coral canyon and `#swim-reef`. Older inspection, documentary and research links remain valid.

## Interaction and evidence

- The three compressed poster files use approved concept illustrations. They are navigation art only. Diving loads the Three.js renderer, terrain, animals and movement. Reduced motion keeps the camera under manual control. Still mode keeps the illustrated stop sequence.
- Pointer coordinates are projected through the active camera lens, including the offset on portrait screens. The lamp illuminates geometry while the camera turns independently. Light changes invalidate a paused frame. The quick light switch is also available on touch screens.
- The five habitat gauges use simulated starting depths from the design study and vertical displacement. The existing canyon gauge starts at the selected survey depth. No gauge is an instrument reading. Opening evidence preserves the mounted swim and the record's original depth, date and source.
- Watch reads the same verified three expedition manifests as the archive. Failure leaves an explicit retry for that collection. The synthetic release only offers a practice timeline. Research opens question cards backed by the existing tools. Journal reads the same local chapters, notes and photo store. It does not import the prototype's demonstration journal.
- Retain the most recent primary swim in memory through section changes. A different swim, a full page load or leaving the journey for a standalone research tool can discard this pose. The real archive player and expedition comparison remain separate views. Full 3D fidelity depends on device graphics support.

## Reproduce

Run `pnpm check`, `pnpm build` and `pnpm test:e2e`. The two projection tests verify pixel alignment with rotated cameras. The synthetic journeys cover the new section links, opening and returning from a film via history, touch input, the accessibility scan, still mode, and resuming a moved dive from Journal.

With the verified local release on port 4195, run `node tools/check-swimming.mjs`, `node tools/check-preview.mjs` and `node tools/check-stills.mjs 1`. The local preview is for research and exploration only. The next unblocked review is a first visit on a physical phone, including day and night lamp visibility, thumb reach, and resuming after backgrounding. No deployment is included.
