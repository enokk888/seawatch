# 038 · Swimming with the whale family

Open an illustrated habitat and choose **Free swim → Migrations → Sound → Play sound**, then **Begin crossing**. Wait for the first call. Around 12–14 seconds the camera eases in on the lead animal, then widens for the school and dolphins. Use **Replay** to repeat the approach. Portrait framing keeps more of the crossing visible.

## Movement and surface

A shared eight-bone chain handles the whale, dolphin, beluga and sea lion. The face holds still relative to the body while a changing stroke travels down the spine. Each blade turns with the last joint. The offshore models have two additional flipper joints. The habitat models retain their separate flippers with shoulder pivots. Standard materials use GPU skinning. The expedition hologram applies the same transforms in its custom shader and scene teardown releases the skeleton textures.

The offshore models use a subtle chest morph, blinking eyes, a curved mouth and individual pigmentation. The large whale also has sculpted throat folds and a scalloped flipper edge. Markings use the existing shared ocean texture sampled in the undeformed model's coordinates. Light still moves in world space. These are original procedural illustrations with artistic motion and shading. No animal scans, measurements or new observation data enter the atlas.

## Reproduction

Run `pnpm exec vitest run packages/science/swimRig.test.ts packages/science/migration.test.ts` for skin weights, stable faces, moving flippers, tail attachment, repeatable poses and framing. For the browser path run `pnpm exec playwright test -g 'offshore crossing|abyssal trail'`. Inspect the head and jaw during the close pass, then check both blades as the whale turns away. The local visual check used Chromium at 1280 × 720 and 320 × 640.

Next measure frame pacing and memory through repeated crossings on physical phones, including Safari. The narrower camera angle can crop animals when the diver moves in close.
