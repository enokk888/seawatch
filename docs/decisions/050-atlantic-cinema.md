# 050 · Two Atlantic dives

Choose a chapter at Stetson Mesa South and one at Vega Baja on the globe. Compare vehicle depths at the two nominal clip starts. Thumbnails show second 16. The dives have different dates and separate clocks. The globe locates the general study area, rounded to 18.8° N, 66.4° W for Vega Baja. It does not show the vehicle track. Each release has its own digest so an unavailable comparison site can be retried independently. Existing Stetson links keep their chapter numbering.

## NOAA EX1811 Dive 11

On 21 December 2026 we checked the [dive summary](https://oer.hpc.msstate.edu/okeanos/ex1811/EX1811_DIVE11_20181111_ROVDiveSummary_Final.pdf), [ancillary data](https://oer.hpc.msstate.edu/okeanos/ex1811/ex1811-DIVE11-ancillary-data.zip), [video](https://oer.hpc.msstate.edu/okeanos/ex1811/ex1811-DIVE11-videos.zip) and [images](https://oer.hpc.msstate.edu/okeanos/ex1811/ex1811-DIVE11-images.zip). See [source and credit](../sources.md#atlantic-cinema--vega-baja-landslide). The adapter pins the source bytes and the final profile including media hashes.

Of 30,576 rows in `EX1811_DIVE11_RovTrack1Hz.csv`, 593 precede the report's in-water time. The remaining 29,983 consecutive seconds run from 12:20:21.292 to 20:40:03.292 UTC on 11 November 2018. Negate signed depths to give metres below the surface. Maximum vehicle depth is 3,342 m. Keep 13,355 missing altitudes null. The track ends at 23.6 m about 73 seconds before recovery. Do not extrapolate or use the suspect salinity readings. The film covers 90 samples by containing UTC second, leaving 29,893 profile-only samples.

| Chapter | ROVHD file start UTC and offset | Clip start UTC | Vehicle depth | Still times UTC | Best matches in source (s) |
| --- | --- | --- | --- | --- | --- |
| A pale fin | 14:40:00 + 220 s | 14:43:40 | 3,318.4 m | 14:43:43, 14:44:07 | 223.604, 247.528 |
| Under the ledge | 16:45:00 + 150 s | 16:47:30 | 3,093.9 m | 16:47:34, 16:47:58 | 154.571, 178.829 |
| A star on stone | 18:00:00 + 40 s | 18:00:40 | 3,035.6 m | 18:00:44, 18:01:09 | 44.204, 69.296 |

Each silent VP9 excerpt lasts 30 seconds. The cuts omit 2 h 3 min 20 s and 1 h 12 min 40 s. The MP4s lack embedded timecode. Using the [Stetson checks](049-stetson-sequence.md), each still matched within one second of its filename time. This cannot exclude a shared clock error. We excluded a sponge sequence because the 17:07:53 image had ambiguous matches. The films cannot establish animal depth, abundance, a parasite diagnosis or the identity of a collected specimen.

## Reproduction and acceptance

Follow the README through `pnpm data:vega`. Repeat with `pnpm data:vega --offline` for cached inputs. Run `pnpm check && pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` and `pnpm test:e2e`. CI uses synthetic fixtures. On the packaged preview, compare Golden branches with Under the ledge (2,366.3 m deeper at Vega Baja), play the footage, inspect a still and reopen a saved second. Withhold the Vega Baja release and confirm Stetson remains available.

Physical-device testing and independent scientific review remain open. Next, screen a third expedition for a comparable track and independently identifiable frames before adding it to the globe.
