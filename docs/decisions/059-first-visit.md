# 059 · First-visit release review

## Local findings

The local walkthrough used a fresh Chromium session, the pinned canyon release and the [first dive](058-first-dive.md). No independent participant or physical phone was available. The [pilot script](../pilot-walkthrough.md) now separates a first visit to the ocean from an atlas investigation.

| Finding | Change | Check |
| --- | --- | --- |
| At 768 × 1024 the text sat over the branches and both actions wrapped. | Use the upper part of the portrait view for the coral and the lower part for the guide. Match the still illustration to the live composition. | Rotate between portrait and landscape, inspect the tips and read the action labels. |
| Shrinking a 320 × 568 view to 320 × 300 hid the active note. Changing the header height on focus could move a button during a tap. | Fit the journal to the visual viewport at normal zoom, keep the header stable and bring the focused field back into view. | Check the field itself receives hits below the header. Recover the note after leaving the guide. |
| The end screen gave no cue for finding a chapter later. | Show the same book symbol as the toolbar and name the expedition journal. Keep storage warnings in place. | Ask a visitor to find their note after exploring. |
| The paused reef continued requesting frames. | Render a paused inspection on demand, suspend work behind dialogs and resume after dismissal. Free swim still checks held movement keys. | Start with reduced motion, turn the camera, resize with Science open and check that the marker moves on return. |

In a 600 ms local sample with reduced motion, the settled reef requested 36 animation callbacks before this change and zero afterward. In the production build at 820 × 1180 with motion on, three 950 ms samples counted 57 requests before Science, zero with the panel open and 57 after closing it. These counts describe scheduling. They cannot establish GPU frame rate, battery savings or performance on another device.

## Reproduction

- Run `pnpm check` and `pnpm test:e2e`. For a focused pass use `pnpm test:e2e -g "first dive|paused reef sleeps"`. The synthetic suite includes keyboard, touch and axe scans of the introduction, Science and journal.
- After the README imports, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs`. Serve the preview on port 4195. Run `node tools/check-stills.mjs 1` for Chromium and WebKit with WebGL 2 blocked, including a 390 × 320 editing viewport. Run `node tools/measure-journey.mjs 4` for repeated film and dive navigation.

## Remaining release checks

The next step is an uncoached [first-visit session](../pilot-walkthrough.md). Record the first interpretation of the illustration, source date and uncertainty. Repeat on iOS Safari and Android Chrome with a native keyboard and assistive technology. Check suspension and return, repeated camera use, thermal behaviour and battery over a sustained session. Retest any lost work, inaccessible controls or mistaken scientific interpretations with a fresh visitor. Keep the preview local pending the [publishing checks](002-release-checks.md).

## Photo save follow-up

Two PR checks on `f06acb5` timed out after five seconds with the editor open after Save. Five local repeats succeeded. The original trace summary does not distinguish an encoding delay, a storage delay or a missed input. The journal check now reports the operation in progress before checking that the dialog closed.

During a save, lock the crop and caption and show the encoding and writing stages separately. If the normal canvas callback has not arrived after 1.5 seconds, browsers with an offscreen encoder can encode the same locked frame once more. One promise feeds one transaction. Other browsers keep the original encoding path. Downloads leave the editor interactive and use the original path. The browser test holds the first callback and the database open result, then releases both and verifies one square photo with its caption. Reproduce with `pnpm test:e2e -g "delayed photo|expedition journal links only"`.
