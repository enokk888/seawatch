# 024 · Responsive marine encounters

## What to try

At `/#reef` select **Squid**, switch the dive light off and stay still for a few seconds. Switch it back on and follow the retreat and recovery. In **Meadow** watch the wrasse turn towards a stationary observer. Swim forward among the salema, then wait for the school to close ranks. The on-screen light controls work in both modes. Pause motion freezes the responses. Reduced motion starts paused.

## Design and boundaries

The four swimmers use local rules and short-term memory. Each considers the diver's distance, movement, closing speed and the change in exposure to the lamp. The dock uses zoom to normalise apparent distance across desktop and phone framing. In free swim the actual position and direction drive the response. A cooldown limits repeated startles. A session seed varies the timing and size of glances. Tests supply fixed seeds.

The formation passes pressure through adjacent lanes and rows using the previous frame. Fish peel to opposite sides, turn and accelerate their tails. Pressure dissipates when the diver leaves. The squid contracts its mantle and changes arm speed. A soft highlight limit keeps colour visible up close. Inspection damps displacement, and guidance and discovery still refer to stable viewing sites. A moving animal can temporarily leave the centre of its site.

These reactions and individual differences are illustrations. The [encounter](018-encounters.md) and [meadow](020-meadow.md) rules still control which animals can appear. OBIS records support occurrences only. They provide no behavioural measurements. No data downloads beyond the existing packs are required.

## Verification

Run the README pilot and Life imports and `pnpm check` for repeated encounters, illumination, differing frame rates, school separation and recovery, camera framing and pause. Run `pnpm test:e2e` and `pnpm build`, then with the local packs run `python3 tools/preview.py && node tools/check-preview.mjs` for keyboard light cues, inspection, guide routes, reduced motion and record links.

Next check whether first-time visitors can elicit a response and recover the same animal using touch on a physical phone. Include sustained free swimming in Safari.
