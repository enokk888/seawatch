# 011 · Ocean sound map

D02 links four historical hydrophone deployments to a regional [GEBCO_2026](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) WMS overview of Vancouver Island. Pins locate instruments. The map uses the same west, south, east and north bounds as the source image (−128, 47.65, −122.4, 50). This is an archive with no live feeds. A station's deployment date differs from a recording's timestamp.

## Access and provenance

The [Oceans 3.0 API](https://oceannetworkscanada.github.io/Oceans3.0-API/Home.html) requires a personal token. No account or API credentials were used. This release pairs public DataCite metadata registered by Ocean Networks Canada Society with ONC recordings in [DORI-ONC](https://huggingface.co/datasets/DORI-SRKW/DORI-ONC/tree/0abd944798351c1e251dd4c37c25e5c86ee13d71). Credit Ocean Networks Canada and Bret Nestor, Bohan Yao, Jasmine Moore and Jasper Kanes (2026), [Positive-Unlabelled Active Learning to Curate a Dataset for Orca Resident Interpretation](https://arxiv.org/abs/2602.09295). The pinned dataset card and the three selected rows specify [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [ONC policy](https://www.oceannetworks.ca/data/data-policy/) distinguishes partner data, so a dataset landing page alone never enables playback. No audio from the multimedia gallery is included.

| ONC deployment | Instrument | Depth in DORI | Excerpt UTC | Original sampling | Status |
| --- | --- | ---: | --- | ---: | --- |
| [Folger Deep](https://doi.org/10.34943/8aa1dc24-2e86-45ad-a46b-6ed1c9a3e0df) | icListen HF 1266 | 95 m | 2020-03-09 18:15:13.239 | 128 kHz | +13 s |
| [ODP 1364A](https://doi.org/10.34943/6cfdfb5a-b8d1-43e3-8bb1-bf2ae31947e6) | icListen HF 1353 | 1,315 m | 2017-06-17 02:14:02.000 | 64 kHz | +192 s |
| [Strait of Georgia Central](https://doi.org/10.34943/a86c7a96-c71f-42ef-9292-54e8d3d9ebed) | icListen AF 2548 | 297 m | 2020-03-08 16:11:19.000 | 32 kHz | +74 s |
| [Upper Slope South](https://doi.org/10.34943/f29986c9-d95e-42bf-9270-4529de53f41f) | icListen HF 1251 | Unknown | Unknown | Unknown | Metadata only |

The pinned DORI.csv contains 59,442 rows. Exactly three unique filenames matched the shortlist. The remaining 59,439 rows were outside the selection. The fourth deployment is a separate DOI record with no selected audio. Locations match the three selected rows within 0.00001° on each axis. Numeric precision does not establish accuracy. The three 15-second windows were chosen for contrasting spectra. DORI's provisional biological annotations are omitted. No links to sightings or individual animals are inferred.

## Processing

- Verify SHA-256 for the input index, each source FLAC and the map. Validate the publisher, device, deployment date, position, DOI and per-file licence. Derive time from the UTC filename and offset. Check the index time to the second.
- Verify 24-bit mono FLAC, continuous packet timestamps and 300 seconds of decoded samples. Use FFmpeg to attenuate frequencies below 25 Hz and resample to 24 kHz. Extract 360,000 samples, apply 10 ms edge fades, normalize peak amplitude to 0.5 and convert to 16-bit mono PCM. Reject all-zero 100 ms blocks. Timing checks cannot establish whether anything was missing before archiving.
- Plot a 512-sample Hann transform with a 240-sample hop and zero-padded edges. Each image spans 0–12 kHz and −80 to 0 dB relative to its own peak. Each audio file plays at 1×. Gain and filtering preclude comparisons of absolute sound pressure. The original source link and digest remain available.
- Validate the metadata before updating the sound pointer. Validate all asset hashes and WAV headers in the browser. The player starts paused and muted, stops on station change and keeps credits readable on failure. Shared links pin the release and station. No listening state is shared.

## Verification

Run the README imports, including `pnpm data:sound`, then `pnpm check`, `pnpm test:e2e`, `pnpm build`, `python3 tools/preview.py` and `node tools/check-preview.mjs`. The real ZIP rehearsal exercises all three recordings with playback muted and reloads the metadata-only station. CI generates silent PCM fixtures for keyboard, unmute, seek, corrupt assets, missing images, pinned links and phone tests. The local release used FFmpeg 7.1.1 and NumPy 2.5.5. Decoder or encoder versions can change the derived asset digests. The sound snapshot was `3a766342202a87ba66f975d870e79561dbd03991466256f87dc47f2d569abf6d`. Other browser engines, physical audio output and the authenticated product API remain untested.
