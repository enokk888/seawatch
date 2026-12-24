# 054 · The living ocean

The first visit now opens a one-minute interactive introduction at `/` or `/#ocean`. This replaces the entry choice in [016](016-ocean-journey.md). The coral story remains at `/#life`. The SeaWatch wordmark and directory lead back to the introduction. Explore opens the existing geographic globe.

## What the visitor sees

The film waits for an explicit start. Chapter buttons select a paused frame, the slider seeks in tenths of a second and Escape closes the film. The final frame remains available for exploration or replay. Explore here stores the playback second in the current browser history entry. Back restores a paused frame. A fresh visit starts from the title. No account or persistent viewing history is required.

| Time | Setting | Visual and evidence boundary |
| --- | --- | --- |
| 0–10 s | Earth | The [globe](017-orbit.md) uses verified GEBCO relief. The cloud pattern, daylight and camera approach to the Maldives are generated. The research globe retains its own shading. |
| 10–20 s | Maldives | A moving reef manta in the illustrated coral garden. [Regional data](043-reef-map.md) cannot place this individual. |
| 20–30 s | Gulf of Lion | An editorial cut changes region. The [descent](016-ocean-journey.md) uses illustrated light, particles and a simulated depth clock ending at the selected survey depth. |
| 30–40 s | Lacaze-Duthiers | The first [canyon station](021-deep.md) uses the selected observation and its reported depth. The branches, fractured ledge, water and lamp are reconstructed. |
| 40–50 s | East Pacific Rise | A separate illustrated vent field. Explore here leads to the [sampler study](042-vent-samples.md) through the vents view. |
| 50–60 s | North Pacific | Imagined glowing drifters over an abyssal plain. The [regional depth grid](044-regional-evidence.md) provides no evidence of a sighting. |

The film uses on-screen captions and the existing opt-in [synthesized sound](022-ocean-sound.md). There is no recorded narration or continuous vehicle track. The separate [NOAA cinema](051-pacific.md) retains its original recordings and instrument timing. The introduction never logs a new observation or awards a discovery for watching.

## Rendering and checks

Only the active shot owns a canvas renderer. The timeline waits for the shot to load and suspends while the tab is hidden or a dialog or popover is open. Loading and slow frames can extend wall-clock playback. A failed scene offers retry and the other chapter selectors remain available. Reduced-motion mode supports still chapter navigation and explicit playback. The detailed 3D scenes need WebGL 2.

Run the README imports then `pnpm check && pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` and `pnpm test:e2e`. Unit tests cover cut times, the end hold and geographic approach. Synthetic browser checks cover keyboard playback, science, missing Earth data, history return and accessibility. The packaged check opens all six scenes and verifies the 258 m reading. Also review continuous playback and both phone orientations. Physical-device, Safari and independent human review remain open.

Next, unify navigation between free exploration, evidence and the journal while preserving source context and the visitor's place.
