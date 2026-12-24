# Living meadow

## What the visitor can discover

Choose Meadow from the encounter dock or after completing the canyon swim. The meadow uses a separate swimming volume with a lower ceiling. Guide me moves between three viewing positions. If more than one subject is within reach, the one nearest the centre of the view takes priority. The school, individual fish, seagrass and light are animated in place even while the camera is stationary. Switch off the dive light to reveal a fourth record. This extra is optional for route completion. The canyon remains available from the dock and after the meadow swim.

## Data

The existing [Life guide](003-field-guides.md) and [encounter selection rule](018-encounters.md) supply the labels, dates, depth intervals and pinned OBIS record links. The three daylight targets use 6 m as a curatorial preference. Sea sparkle uses 27 m. The reviewed Gulf of Lion snapshot `1e28b1f627f97992f24662fb4ac1d52fd13356ac3e416b284ef7c3fdde04c763` yields the following records.

| Illustration | WoRMS ID | Source taxon | Date | Recorded depth |
| --- | ---: | --- | --- | --- |
| Salema | 127064 | Sarpa salpa | 2020-10-06 | 5–10 m |
| Rainbow wrasse | 126963 | Coris julis | 2020-10-06 | 5–10 m |
| Neptune grass | 145794 | Posidonia oceanica | 2021-07-30 | 4–6 m |
| Sea sparkle | 109921 | Noctiluca scintillans | 2021-12-09 | 27 m |

Each model requires its own eligible record. Missing or flagged depths cannot activate it. With no daylight stops the meadow stays hidden. No new imports or row changes. Matching dates do not establish that the fish shared a survey event. The sea sparkle material sample supports occurrence only. It supplies no measurements of brightness or response to a diver.

## Illustration and limits

The meadow is a procedural scene. It illustrates separate sightings and makes no claims about local abundance, co-occurrence, habitat extent or food webs. The 42 schooling fish follow a looping formation with staggered turns and local displacement around the camera. The two feature fish stay near their inspection targets. Vertex shaders animate tail beats and 3,600 instanced grass blades. Particle drift, light patterns on sand, the glow and its response to movement are artistic effects. Neither the currents nor the bathymetry in this scene represent a field measurement.

The engine builds the meadow on first entry. It reuses the encounter renderer and pauses its animation clock for reduced motion, explicit pause, hidden tabs and open menus. The [swim controls](019-free-swim.md) remain available.

## Verification and next step

Run `pnpm check` for motion, independent record eligibility and steering fixtures, then `pnpm test:e2e`. With the full preview packs run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs`. The latter follows both swim routes on a touch viewport, inspects the grass, toggles the light and checks all four pinned records.

Next test discovery of the habitat switch and the sea sparkle clue with first-time visitors on physical devices. Check frame pacing on low-power phones and Safari, and ask whether visitors distinguish illustrated animal behaviour from survey observations.
