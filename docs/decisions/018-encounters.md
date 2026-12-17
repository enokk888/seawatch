# Underwater encounters

## Experience

The ocean journey now has an optional 3D stop at `/#reef`. Life, the end of either descent and the directory lead there. A visitor can orbit a colony, swim up to another encounter, inspect a named feature and open the observation. The camera moves between separate scenes. Its timing, heights and lighting are artistic choices. The encounters have different dates and locations. Nothing establishes that these animals shared a dive, or that the selected depth is typical of their species.

Choose **Look closer** or tap the scene. The label follows a point on the moving model. Checkmarks remember inspected models until the visitor leaves this view. Drag or use arrow keys on the canvas to orbit, pinch or use the wheel or plus and minus to zoom. Enter toggles inspection, Home or Escape resets framing. Reduced motion starts paused and cuts directly between models. The light and motion can be toggled separately.

## Evidence and limits

- Coral uses the same positive [SEANOE](https://doi.org/10.17882/105454) survey row as Life. In the reviewed release that is ACH_P02 on 6 November 2008 at 258 m. The existing [GEBCO terrain sampler](017-orbit.md) supplies the distant relief, retaining holes. It is horizontally compressed and vertically exaggerated. Foreground rocks, sand, marine snow, anatomy, colours and movement are original procedural illustrations. The numerical viewer remains the place to inspect elevations.
- Swimming encounters use the verified Gulf of Lion [Life pack](003-field-guides.md). For WoRMS 126484 and 140271, choose the unflagged OBIS row with both depth bounds whose interval centre is closest to the illustrative target of 180 or 85 m respectively. Break ties by record ID. The display preserves the recorded bounds, including equal bounds. The count covers all regional rows for that taxon, including rows without depths. It measures records only.
- In Life snapshot `1e28b1f627f97992f24662fb4ac1d52fd13356ac3e416b284ef7c3fdde04c763` the selections are European hake at 160–200 m (27 June 1986) and European squid at 86 m (18 June 1985). View record carries the snapshot, taxon and record ID into the guide with its position, uncertainty and dataset attribution. No new imports or changes to source rows.
- A missing eligible record omits the corresponding stop. A failed or mismatched guide offers retry and keeps the coral. A failed 3D context keeps the evidence and navigation available. The optional Three.js renderer loads on demand outside the notebook precache. Repeated geometry uses instances and sustained slow frames lower the drawing resolution.

## Verification

Run the README data commands, `pnpm check`, `pnpm test:e2e`, `pnpm build` and with all real packs `python3 tools/preview.py && node tools/check-preview.mjs`. Fixtures cover selection, missing bounds, keyboard access, motion preferences, guide failure and simulated context loss on a narrow touch layout. The isolated package check follows both pinned OBIS links. Browser inspection included portrait and landscape layouts.

Next run the [independent walkthrough](../pilot-walkthrough.md) on physical devices including Safari and a low-power phone. Ask visitors to find the original observations and explain whether the scenes describe one dive. Review motion comfort and model interpretation before any public release.
