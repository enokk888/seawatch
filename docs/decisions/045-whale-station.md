# 045 · Whale field station

[Scientific reality, step 6](039-scientific-reality.md) · Local research preview. Expert review remains open.

Enter through **Menu → Whale field station**, **Free swim → Migrations → Whale field station** or `/?study=fin`. The dialog pauses the illustrated world and turns off its synthesized sound. A tag selector, next and previous buttons, range control and playback step through an individual’s selected satellite estimates. The journal stores a regional evidence note with the tag, source time, class, rounded coordinates, uncertainty and release hash. Returning from the hydrophone preserves the selected position.

## Satellite fixes

Herr, H., Hickmott, L., Viquerat, S. & Panigada, S. (2022), [Fin whale tracks Elephant Island](https://doi.org/10.5061/dryad.4qrfj6qcg), Dryad, CC0. [Study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9490345/) and [open file mirror](https://zenodo.org/records/7045906). Checked the record, README and CSV on 20 December 2026 at 22:57 UTC. The importer pins both file digests, requires the reviewed DOI, file set and open CC0 status and retains the original inputs under ignored data/tag. The alternate [Garrigue et al. CSV](https://zenodo.org/records/5024511) lacks row timestamps, so it remains excluded from chronological playback.

Read the semicolon-delimited UTF-8 table with BOM. Preserve each Mk10 Argos PTT identifier and the source calendar minute. No time zone appears in the supplied file guide, so the interface makes no UTC claim. Validate study dates, geographic bounds and quality codes. Keep classes 1–3, which have bounded estimated errors in the README. Use the best class in each tag’s six-hour block starting at 00, 06, 12 or 18 on the source clock. Prefer earlier times on ties and preserve source order for identical times. This selection serves the preview and does not reproduce the paper’s analytical filters.

| PTT | Source | A, B or 0 excluded | Additional fixes in block | Displayed |
| --- | ---: | ---: | ---: | ---: |
| 198905 | 715 | 446 | 208 | 61 |
| 198915 | 298 | 227 | 53 | 18 |
| 198909 | 257 | 234 | 10 | 13 |
| 198904 | 54 | 27 | 23 | 4 |
| Total | 1,324 | 934 | 294 | 96 |

Reject nonpositive elapsed time or apparent displacement above 25 km/h between retained positions, calculated on original coordinates with a 6,371 km sphere. This is a conservative review trigger for this release. It is not a physiological speed limit. Round to 0.1° before publishing, omit raw coordinates and never infer speed from rounded dots. Positions can coincide. The original error ranges apply before rounding.

Playback spends 850 ms at each selected point and stops for intervals over 18 hours. This threshold flags gaps in the displayed sequence. A gap can result from quality filtering, sampling or intermittent transmissions. No interpolated locations, social ties, animal sounds, final destinations or reasons for transmission ending are inferred. Some tags only show local movements. The first tag shows a passage from waters near Elephant Island toward the southeast Pacific. The backdrop uses the [existing GEBCO 2026 samples](010-world.md) in a north-up linear longitude/latitude frame with bilinear shading, unsuitable for navigation. Missing relief leaves a labelled coordinate plot.

## Listening in a different place and year

Use the [Folger Deep deployment](https://doi.org/10.34943/8aa1dc24-2e86-45ad-a46b-6ed1c9a3e0df), Ocean Networks Canada, recorded off Vancouver Island on 9 March 2020, beginning at 18:15:13.239 UTC. The 15-second excerpt from icListen HF 1266 at 95 m comes from [DORI-ONC](https://huggingface.co/datasets/DORI-SRKW/DORI-ONC/tree/0abd944798351c1e251dd4c37c25e5c86ee13d71), Nestor, Yao, Moore & Kanes (2026), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [decision 011](011-sound.md) for all 59,442 source rows, instrument checks, offsets, filtering, gain, fades and resampling.

The new view reuses one existing excerpt. Check the reviewed release pointer, manifest hash, schema, licence, deployment, start, file, offset, WAV digest and PCM header before playback. The waveform shows peaks over successive 2,000-sample blocks. The player starts paused and muted. Changing views or closing stops playback. A missing file leaves the player unavailable, with retry. Offline packs cannot detect subsequent upstream withdrawals without a new release review. No species identification or link to a tagged animal is supported.

## Checks and next work

Run `pnpm data:tracks`, then `pnpm data:tracks --offline`. Run `pnpm data:sound` and the other README imports before `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs`. The packaged check plays muted audio, exercises a 410 and retries. Run `pnpm check` and `pnpm test:e2e` with tiny fixtures. The synthetic station never loads a field recording.

Next, review one expedition media asset against its original cruise, dive, timestamp, camera, licence and credit before connecting it to a site. Physical device, listening and expert scientific review remain outstanding before public release.
