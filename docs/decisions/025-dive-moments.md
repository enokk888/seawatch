# 025 · Dive moments

## Experience

In the reef or free swim, watch the open water above the animals. A broad shadow passes, glassy bells drift up, or a blue wave ripples across the water. Each passage lasts 9 to 13 seconds. **Dive moments** opens the local list. Preview any of the three scenes, including ones you missed. **Clear scene** ends a passage. Paused visitors can preview a still at the midpoint. The dialog also works with the keyboard.

## What counts

All three scenes are invented, independent of the survey records. Blue tide is a decorative light effect. The [Sea sparkle link](020-meadow.md) still requires its own eligible record. The [free swim](019-free-swim.md) route, inspection markers and research notebook remain separate.

Each reef visit draws a seed. Under the lamp the first passage begins after 9–21 seconds of active exploration. Later gaps last 32–85 seconds. Darkness advances the clock faster and favours Blue tide. In light the meadow favours the bells and the canyon favours the silhouette. Spontaneous events never repeat consecutively. Previewing a scene spends no time on the next draw. Hidden tabs, dialogs, paused motion, close inspection and automatic guidance suspend scheduling.

The list counts distinct spontaneous moments that reached one fifth of their duration. This tracks appearances only. A diver may look away, or terrain may hide the event. Previewing a scene never marks it as found. Changing subject or entering or exiting free swim clears the current passage. Leaving the reef resets the list. There is no storage, telemetry or new import.

## Rendering and checks

The camera places a group in the water once per passage. Subsequent camera motion changes the viewing angle. Transparent meshes and particles respect terrain depth. The renderer reuses geometry and uniforms and disposes resources with the reef.

Run the README pilot and Life imports and `pnpm check` for repeatable sequences, timing, light preferences, preview isolation and pause. Run `pnpm test:e2e` and `pnpm build`, then with the local packs run `python3 tools/preview.py && node tools/check-preview.mjs` for the touch and keyboard previews, shader diagnostics and discovery routes.

Next check first-time discovery, legibility and sustained rendering on physical phones, including Safari.
