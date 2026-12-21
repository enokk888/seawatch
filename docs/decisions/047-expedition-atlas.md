# 047 · Expedition atlas

Open `/#voyages` from the globe or Journey menu. The selector stays usable if the globe fails. Rotation respects reduced motion. Pins locate approximate sites rounded to 0.1°. Rotating between sites is a navigation effect. We have no ship transit path. The profile follows the ROV in time and depth, with no raw navigation coordinates in the profile release.

## Evidence and reconciliation

NOAA Office of Ocean Exploration and Research. 2016 and 2018. Okeanos Explorer, ROV and mapping, Deep Discoverer one-second tracks. NOAA National Centers for Environmental Information. Accessed 21 December 2026. [Mariana rights](https://data.noaa.gov/metaview/page?xml=NOAA/NESDIS/ncei/oer/iso/xml/EX1605L1_COLLECTION.xml&view=xml2text/xml-to-text-ISO) and [Atlantic rights](https://data.noaa.gov/metaview/page?xml=NOAA/NESDIS/ncei/oer/iso/xml/EX1806_COLLECTION.xml&view=xml2text/xml-to-text-ISO) specify CC0 1.0.

| Cruise and report | Source rows | Retained | Missing altitude | Deepest vehicle reading |
| --- | ---: | ---: | ---: | ---: |
| [EX1605L1 Dive 11 · Southern Marianas](https://oer.hpc.msstate.edu/okeanos/ex1605l1/EX1605l1_Dive11_Summary_20160501_FINAL.pdf) | 36,262 | 36,262 | 12,165 | 3,296.6 m |
| [EX1806 Dive 05 · Mid and Southeast US](https://oer.hpc.msstate.edu/okeanos/ex1806/EX1806_DIVE05_20180619_ROVDiveSummary_Final.pdf) | 30,241 | 29,533 | 8,110 | 734.0 m |

- [Mariana input](https://oer.hpc.msstate.edu/okeanos/ex1605l1/ex1605l1-DIVE11-ancillary-data.zip) reuses [046](046-expedition-archive.md). The series runs from 1 May 2016 at 20:24:54 UTC through 2 May at 06:29:15. It begins at 147.8 m and ends at 150.6 m. All three 30-second excerpts must agree with the track at every second. Preview frames come from second 16. The watch control opens the selected second. Relative camera timing remains approximate.
- [Atlantic input](https://oer.hpc.msstate.edu/okeanos/ex1806/ex1806-DIVE05-ancillary-data.zip) uses EX1806_DIVE05_RovTrack1Hz.csv. Exclude 708 samples outside the report's in-water interval. Retain 19 June 2018 at 12:23:45.738 through 20:35:57.738 UTC. Reverse negative depth to positive metres down. The report describes coral rubble and living communities across the dive. No species or scene is assigned to a particular second.
- The [Thalassa cruise](https://doi.org/10.17600/18001575) opens the [eight CALADU events](007-expedition-log.md). The rounded mean position changes with the selected survey. The survey has 17,184 grouped observations, with 16,423 missing depths. Sequence references remain links to report pages. Row order cannot establish a route or film timestamp.

The adapter compares UTC and epoch fields and rejects gaps, duplicate times, invalid measurements or changed source files. Source SHA-256 values are in `pipelines/seawatch/voyages.py`. The client checks the pinned digest and schema on entry. The 401-point chart is an overview. The cursor reads original samples. Playback at 600× pauses on the first sample at or after each reported bottom transition and at the start of each clip. Depth describes the vehicle. The seabed distance is unknown wherever altitude is missing.

## Verification and next step

After the README imports, run `pnpm data:voyages --offline && pnpm check && pnpm build && python3 tools/preview.py && node tools/check-preview.mjs`. Run `pnpm test:e2e tests/e2e/voyages.spec.ts` for the labelled practice profiles, keyboard navigation, touch and rejection of an unknown release. Real media stay outside git.

Next, review a Stetson Mesa camera excerpt against its original timecode, track and reuse terms. Keep it unlinked until those checks pass. The separate CALADU media review stays open.
