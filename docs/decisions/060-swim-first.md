# 060 · Start on Earth and swim in one action

A visitor could reach the film, research atlas and introductory lesson without ever discovering free movement. The main test is whether a new visitor can swim, check a record and keep swimming from the same view.

## Entry and return

- Open `/` or `/#earth` on the Gulf of Lion. The globe, next destination and Places select the same six destinations. The list also works without the globe.
- Use `#earth-{id}` for a selected place and `#swim-{id}` for direct movement. The IDs are reef, lagoon, kelp, arctic, vents and abyss. Keep the existing inspection, film, lesson and research links. Menu groups optional activities and Research opens the map choices.
- A discovery opens the existing science dialog over the mounted swim. Escape, browser Back and Back to swimming dismiss it. The latest primary swim keeps its pose, lamp, motion preference and journal chapter in memory through a return to Earth. Starting another swim or reloading discards this position. Side trips have their own scene state. Saved chapters and photos continue to use local storage.
- Still mode offers illustrated stops and a way to re-enable 3D. A failed layer must never select sample observations.

## Evidence boundary

The ocean is an illustration. The depth gauge describes simulated movement, while the record depth and date belong to the source. The canyon starts beside the coral so a visitor can open the pinned SEANOE observation without a lesson. The other five starting views offer habitat context labelled Illustrated. Neither proximity nor saving to the journal creates an occurrence. The synthetic release labels its exercise Practice. There are no new imports or changes to release contracts.

## Reproduce

Run `pnpm check`, `pnpm build` and `pnpm test:e2e` from the root. The Earth tests cover keyboard entry, the automated accessibility scan, browser Back and rapid reopening, camera retention, saving, touch controls, research search, failed globe data and still mode. The older documentary checks start at `/#ocean`.

With the verified releases and the production preview on port 4195, run `node tools/check-swimming.mjs`, `node tools/check-preview.mjs` and `node tools/check-stills.mjs 1`. The first checks all six destinations, touch input, the opening evidence labels, the dated coral record and the return to Earth.

The next check is the [unassisted walkthrough](../pilot-walkthrough.md) on a physical phone and desktop. Browser emulation cannot establish whether the controls are discoverable or comfortable. Record any hesitation before adding more controls.
