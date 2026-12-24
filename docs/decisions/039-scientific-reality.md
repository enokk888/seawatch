# SeaWatch scientific reality audit

20 December 2026 UTC · Application revision [eb46da9](https://github.com/enokk888/seawatch/commit/eb46da9da547b6428198a7f1bff596641ffe1b98) · Local preview · Audit only

**Keep every experience. Give each scientific claim its own evidence.** The most promising new habitat is the East Pacific Rise. For the Maldives, build the coral garden as an illustration informed by habitat maps and field studies. Keep the octopus encounter. The records examined cannot locate its den, establish its depth or predict when it emerges.

Read the [field checks](../scientific-field-checks.md) for counts, reproducible queries and caveats, and the [source register](../scientific-sources.md) for data access, rights and integration priorities. This review covers the current app and a selected set of public data products. It is neither an exhaustive catalogue of the ocean nor a release clearance. No layers, credits, data pointers, baselines, stories or controls were changed.

## What surprised us

- **Two kinds of free swim already exist.** The canyon and meadow connect to real records. The five destination dives share invented routes and encounters. Users can reasonably mistake one for the other.
- **The best first study is small.** A vent archive lets us connect one animal to a dated sample, a depth interval, a temperature measurement and a method. We can also show where that method returned a zero.
- **A plausible animal can have weak location evidence.** All ten octopus records found near the Maldives waypoint lack reported depth. Five carry an on-land flag. All twelve reef manta records have roughly 31 km of stated positional uncertainty.
- **The largest scientific risk is joining unrelated facts.** A real sound, a historical sighting and a model temperature can each be accurate and still tell a false story together. Keep their clocks, spatial footprints and origins separate.
- **The current local release remains the reference.** The first run found two changed aggregate grids and one changed rendered map. In a second run, NOAA returned 404 and blocked a clean Life build. The local Monterey CSV still matches its pinned checksum. No evidence of ecological change follows from this comparison.

## What the visitor actually sees

Each link points to the implementation or its decision record. “Observed” includes documented historical samples. “Derived” means SeaWatch or a provider calculated something from inputs. “Modelled” includes estimated fields. “Illustrated” describes an authored reconstruction or animation. “Fiction” indicates an invented event or story. “Unknown” qualifies a particular missing claim. Multiple descriptions can apply in the same frame.

| Experience | Evidence today | Keep the experience and close this gap |
| --- | --- | --- |
| [Survey atlas](001-regional-preview.md) and [time machine](009-time-machine.md) | Historical SEANOE survey points, grouped rows, dated subsets and review flags. | Expose the original rows and sampling design alongside playback. Never animate between years as population change. |
| [Coverage and Frontier Finder](012-frontier.md) | Derived rankings of eligible surveyed cells. Non-detections count as visits. Empty cells cannot win. | Let a visitor distinguish an old visit, no supplied survey, an uncertain record, a masked cell and a failed fetch. “Least recently surveyed in this extract” is defensible. “Unexplored by humanity” is not. |
| [World and terrain](010-world.md) | GEBCO numeric elevation plus source type, shaded images, representative gazetteer locations. The shipped global grid is sampled at 0.25°. | Keep the globe. Show grid spacing and method at zoom limits. A TID class does not give vertical uncertainty or date. A name pin cannot locate a deepest point. |
| [Orbit](017-orbit.md) and [opening scene](016-ocean-journey.md) | Geographic pins, separately rendered map images and a real canyon anchor. Flight, underwater artwork, marker alignment and camera are authored. | Mark the transition from mapped surface to illustrated view. Keep the selected row accessible throughout. |
| [Life field guides](003-field-guides.md) | Gulf of Lion OBIS subset, NOAA Monterey subset and WoRMS names. EUSeaMap and confidence are rendered model layers. | Keep dataset filters distinct. Never read a class from a coloured WMS pixel. Preserve name at collection and accepted identity. |
| [Encyclopedia](028-encyclopedia.md) | Seven worldwide OBIS grids, regional subsets, original drawings and personal finds. Global cells are 1.40625° wide. | Say “records in this cell”. A cell centre, depth extrema or encounter counter cannot establish habitat suitability, local density or full range. Expose flagged-record policy. |
| [Dive](004-dive.md) and [section descent](005-descent.md) | Three dated Argo profiles and model slices. Survey offsets and time differences can be inspected. Lighting, interpolation and viewpoint are illustrative. | Preserve source level, nearest cell, mask, adjusted quality flag and temperature definition. Give unsupported depths an explicit gap. |
| [3D reef](018-encounters.md), [canyon swim](019-free-swim.md) and [meadow](020-meadow.md) | Selected SEANOE and OBIS records anchor individual models. Distant relief uses GEBCO. Foreground, proximity, neighbouring animals and movement are designed. | Show each encounter's date and source on focus. Squid, hake and coral from different years do not document one community survey. |
| [Deep spotlight](021-deep.md) | Survey rows selected by depth and description. The 421 and 506 m stops in the reviewed release need review. The vehicle path is invented. | Show review status before discovery and in saved captions. Never count those descriptions as confirmed living coral. |
| [Five ecosystems](029-ecosystems.md), [manual swim](030-free-water.md), [Watch](037-watch.md) | Regional coordinates and reading links. Local rocks, plants, animals, ice, stops, camera and swim units are authored. | Offer a regional evidence drawer. Keep unregistered scenery separate from geographic coordinates. See the five window tests below. |
| [Passage](031-passage.md) and [night returns](032-night.md) | Shared fictional geography, invented wrecks and current. Four-minute artistic cycle and journal-dependent visitors. | Retain shortcuts and night dives. Label accelerated time and remembered game state. Route travel cannot establish connectivity or tides. |
| [Light](023-underwater-lighting.md), [reactions](024-animal-behaviour.md), [moments](025-dive-moments.md) and [models](038-animals.md) | Procedural effects, scripted curiosity, glowing encounters, jointed meshes and skin shading. | Use behavioural references per species. Label light response, swim speed, blinking, body movement and event frequency as animation. Preserve artistic darkness without implying a measured visibility. |
| [Great migrations](033-migrations.md) | Timed procession, whale family, bait ball, dolphins, roll and calls. Same excursion from all regions. | Keep cinematic replay. Offer a separate track view only when fixes, gaps, times, animal IDs and reuse terms have been checked. |
| [Midnight](034-midnight.md) and [abyssal frontier](035-abyssal.md) | Real organism types inspire animations. The final shadow, whale fall placement, lander and transmission are invented. | Identify the shadow as story fiction even if its identity stays secret. Link a documented whale fall separately. |
| [Lost expeditions](036-lost.md) versus [CALADU log](007-expedition-log.md) | The wrecks, station, tapes and response form fiction. The research log links historical cruise evidence. | Keep both. A dramatic reel must retain its fiction tag in transcripts, shares and replay. Historical video needs independent rights and time alignment. |
| [Journey audio](022-ocean-sound.md) versus [Sound Map](011-sound.md) | Local synthesis versus three credited hydrophone excerpts and a metadata-only deployment. | Give recorded clips their own station, clock and edit notes. Never associate an unidentified call with an animated animal by proximity. |
| [Photos](026-photography.md), [journal](027-journal.md), [notebook](008-notebook.md) and exports | Personal screenshots, chapter events and private annotations. Research exports can reference real source rows. | Preserve the distinction in downloaded images, captions, CSV and restored snapshots. A game discovery is not a new occurrence. |
| [Fallbacks and offline preview](014-release-hardening.md) | Local versioned packs and separately labelled synthetic fixtures. | Test that a missing layer stays unavailable. Preserve stale dates and origin labels across reloads, reduced motion and WebGL loss. |

## How to keep the illusion without misleading people

Give the diver a quiet, readable label when crossing a boundary. Select it to reveal **What was recorded?**, **What did we calculate?** and **What did we imagine?** Keep the immersive camera running unless the visitor pauses. Provide keyboard and touch access, text alongside colour, and a return to the same pose. Save those distinctions with the frame. A separate mode switch alone cannot explain a mixed scene.

Example for the vent garden, pending review of the proposed import

> **Illustrated vent garden · View sample**
>
> Researchers recovered a sampling surface on 18 November 2007. It held two specimens identified as *Riftia pachyptila*. The event depth was 2,500–2,510 m. The colony you see is an artist's interpretation.
>
> **What else was sampled?** Compare all 52 recovery events.

Example for the lagoon

> **Maldives · Illustrated reef**
>
> Look for a change in texture along the rock. Researchers have studied how day octopuses match nearby objects. The animal, its hiding place and the timing here are imagined.
>
> [Background matching study](https://pubmed.ncbi.nlm.nih.gov/22649542/)

## Suggested work order

No additional features or policies have been activated. The following are proposed, independently testable changes.

1. **Restore reproducible access and review the three changed assets.** Recheck the NOAA endpoint and locate a version-matched archive if needed. Require a clean build with the same counts, dataset version, field meanings and hash or a separately reviewed migration. Reproduce the [comparison](../scientific-field-checks.md), record versions, provider changes and reviewer disposition. Keep the reviewed release selectable. Acceptance requires a reason for accepting or rejecting each difference and no silent changes.
2. **Make evidence travel with the viewer.** Start with one existing coral row, the spotlight review row, an unsupported depth, an illustrated lagoon photo and a fictional tape. In the scene, journal, offline restoration and export, require the same origin, date precision and review status. Keep lab samples, models, visualizations and personal annotations separate.
3. **Prototype one vent sample offline.** Use the matched archive described in the field checks. Preserve all events, measurements and source identities. Verify a positive, a zero, repeated higher taxa, missing temperature and the two independent dates of deployment and recovery. No additional import from OBIS for the same events.
4. **Return to the living reef.** Choose a mapped shallow polygon after checking access and licence. Show actual habitat class, classification year and uncertainty separately from rendered corals. Keep the octopus, night transition and fish choreography illustrated. Offer accelerated and date-based light only where the distinction is visible. Test a dry pixel, an unclassified reef, an uncertain occurrence and missing depth. No GPS pin at a camera position.
5. **Add regional context incrementally.** Reconcile Monterey dates with the original survey, check Arctic ice by season, seek suitable abyssal survey evidence. For each, demonstrate an unsupported match visibly falling back to “No matching evidence in this release”. Never change the size of the search window silently.
6. **Bring in tracks, recordings and expedition media individually.** Validate one telemetry study and one separately credited clip before offering playback. Test a gap, an impossible jump, a withdrawn file, mismatched dates and an unlicensed asset. Require expert review before a public scientific release.

## Proposed data contract

Keep the existing static pack architecture. In ingestion, store a source citation and persistent identifier, version, retrieval time, query and raw hash, row or event key, rights scope, original units, method and quality metadata. Publish only validated derived assets. Retain the transformation, excluded counts and an immutable release pointer. No live provider dependency during a dive.

- **Each claim** has a type, source IDs, review state, explanation and scope. Attach independent claims to geography, identity, occurrence, time, depth, abundance, behaviour, sound and image. A modelled field cannot raise the confidence of an unrelated animal claim.
- **Space and time** retain geometry, horizontal uncertainty, vertical reference and interval, observation window and precision, model bounds and camera time. Store simulation time separately. An unknown coordinate error is never zero. Preserve a lone depth bound as one-sided. No universal distance threshold across taxa.
- **Identity and counts** retain the original name and ID, accepted name and authority, measurement method and effort. Deduplicate using dataset plus record or event identity and crosswalks. Two mirrors of the same sample are one source lineage. Explicit absence applies only to the searched target and method.
- **Rights** track data, imagery, audio, derivative and export permissions separately. Restrict exact locations for sensitive species and heritage sites. Fail closed on unresolved conflicts. Preserve credits even when metadata are openly accessible.
- **Verification** uses tiny synthetic fixtures in CI. A human new to SeaWatch should be able to identify which statements came from a sample, which are simulated and which are unknown without reading the documentation. Check that the same answers remain possible on phones and with sound off.
