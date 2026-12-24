# 041 · Science in the dive

Implements the second step of [the scientific reality review](039-scientific-reality.md). The acceptance case is a diver asking what supports a particular scene, leaving it, then getting the same answer when reopening a saved memory.

## Reading a scene

Use **Science** (the microscope, or **I** in Journey). A native dialog holds one snapshot. The existing render loops pause while a dialog is open. Close it with Escape, the close control or **Back to my view**. In the research water column the microscope sits inside the descent controls. Closing the sheet must preserve the parent dive.

The short answer appears first. Source details hold the record key, credits and revision where available. Pinned links open the corresponding atlas or Life snapshot separately. Provider pages and background reading require a connection. Reading the stored explanation does not.

- Survey encounters keep the displayed release, row key, observation day and nullable depth. The light must reveal a stop before it gives away its evidence. A review stays a review. Negative reports apply to the surveyed point and targets. Travel between sites is illustrated.
- A 500 m cell without records is a coverage gap. On the deep route the grid depth belongs to terrain. It has no observation date. The water column reports the actual model level and day, including unavailable values and depths outside supported bands. There is no temperature extrapolation.
- Regional encounters retain the eligible OBIS row chosen by the guide, the original date precision or undated marker, depth interval, event, uncertainty when supplied, source credits and independent Life revision. Creature motion and the positions of neighbours are simulated.
- The five habitat readings use the existing regional references for [manta identification](https://www.mantatrust.org/6000th-reef-manta-ray), [kelp structure](https://www.montereybayaquarium.org/animals-the-ocean/ecosystems/kelp-forest), [beluga anatomy](https://www.fisheries.noaa.gov/species/beluga-whale), [vent chimneys](https://oceanservice.noaa.gov/facts/vents.html) and [abyssal plains](https://oceanexplorer.noaa.gov/ocean-fact/what-are-abyssal-plains/). None identifies a specimen at the camera. The migration study is background only. Fictional tapes, wrecks, the final shadow and scripted rare events carry no observation key. See the [source inventory](../scientific-sources.md) for the comparison links.

## Persistence and limits

A note is a small, version-independent copy of the explanation available at capture. Each new album frame and journal event stores its own note with the original synthetic flag on the photo or chapter. The photo timestamp and user captions remain separate. Existing saves without notes stay readable without retroactive attribution. Restored notes pass a schema check before rendering. An invalid note leaves its parent entry readable. A saved note is a local copy, not a signed record.

The JPEG carries a short origin line with source date and depth when available. The HTML chapter contains the full notes and credits, with local app routes removed and details expanded. No online API call, sample fallback, new provider pack or network cache was added. Offline reading assumes the app has loaded or the HTML has been downloaded. Browser storage can be cleared. The research water column has no album or diary capture.

## Checks

Run `pnpm check` and `pnpm test:e2e`. Tests exercise date precision, nullable depth, zero temperature, unsafe links, synthetic rows, review status, gaps, fictional tape playback, phone and keyboard return, offline photo reopening and chapter export. Use the README data commands before the packaged preview checks.

The reviewed local release showed the 258 m observation on 2008-11-06, row #1236 at 421 m on 2021-07-17 still needing review after offline photo reopening, and a 705 m terrain estimate without a survey row. The hake record showed 160–200 m on 1986-06-27. The Life build used the verified offline backup following the earlier NOAA access failure. Live recovery and physical device review remain open.

Next, prototype the single vent archive offline under step 3. Preserve sample identities, multiple events, zeros and both deployment and recovery dates before attaching a measurement to a scene.
