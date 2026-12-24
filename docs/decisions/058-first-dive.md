# 058 · First dive

The opening film and globe invite exploration. A new visitor also needs a short way to answer “What did scientists actually see, and where can I find it again?” Offer **First dive** on the cover and in the menu. Leave the film and globe available immediately. The guide stores no onboarding flag.

## Walkthrough

1. Open `/#first-dive` or select **First dive**. The first step shows the canyon and the recorded depth. **Look closer** inspects the illustrated coral. In Still mode the illustration is cropped for a closer look.
2. **Read survey evidence** opens the same Science dialog as free exploration. Compare the dated observation with the illustrated details. Closing Science returns to the journal step. The release supplies the first positive survey row with a known positive depth and the first coral flag. Synthetic releases show practice labels throughout.
3. **Open dive journal** goes to the active chapter. The note is optional. Closing without finishing allows another look. **Finish first dive** offers the globe or **Keep exploring**. Notes use existing browser storage and download options. If the visitor deletes the chapter, the guide cannot resume on an older chapter.

The guide and reef share a mounted scene and diary. Exiting replaces the guide hash with `#reef`. Reloading starts a new visit. The guide advances when the visitor closes Science and makes no inference about comprehension. No new observations, artwork, provider calls or analytics are needed.

## Verification

Run `pnpm check` and `pnpm test:e2e -g "first dive"`. Synthetic tests cover keyboard focus across dialogs, one retained chapter, 320 × 640 touch, optional notes, direct entry, exit and deletion with an older saved chapter.

After the README imports, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs`. Serve the production preview on port 4195 and run `node tools/check-stills.mjs 1`. Chromium and WebKit check the 258 m observation dated 2008-11-06, the Observed label, Madrepora oculata and the saved note with WebGL 2 blocked.

Next, ask a first-time visitor on a physical phone to find an observation, describe which details were illustrated and reopen their note without coaching. Record where they hesitate and whether the keyboard obscures the controls. Automation cannot establish comprehension or real device endurance.
