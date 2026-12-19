# 026 · Underwater photography

A visitor should be able to catch a passing creature with one action and take time to compose the picture afterwards. In the 3D reef, free swim or canyon descent, tap the camera or press **P**. The shutter redraws the current scene without advancing the simulation, immediately copying the WebGL canvas. This works while paused and avoids retaining a drawing buffer throughout the dive. Menus and controls stay outside the capture.

## The photograph

Use the full frame, 3:2, portrait 4:5 or square format. Zoom up to 3× and drag the image or focus it and use the arrow keys. The grid is a composition aid. Only the crop and a visible illustration or synthetic demo label appear in the JPEG. Zoom crops the rendered pixels, so a tighter crop leaves fewer pixels. Reset crop restores the original while editing. Saving keeps only the framed image.

The album keeps the visit time, scene, light setting, release revision and any active moment alongside the image. Previews and spontaneous events carry distinct labels. These describe what was active when the shutter fired. A subject may be outside the crop. Neither the timestamp nor the subject is a survey observation. Taking a photo never unlocks a discovery or changes a research record.

## Personal collection

Open **Expedition album** from Journey. The newest favourite becomes the cover, falling back to the newest photo. Browse all photos, favourites or moments. Open a shot to edit its caption and heart, download it or confirm deletion. Close the editor to discard unsaved changes.

IndexedDB stores JPEG blobs and metadata locally per browser profile and origin, including the port. No account or upload is involved. A version check inside the write transaction rejects stale edits or deletes from another tab. Storage can be cleared or evicted. Download important images individually while editing or later in the album. JPEG downloads omit private captions and album metadata. If storage is unavailable or full, keep the editor open to download the picture.

## Verification

- Run `pnpm check` for centring, drag direction and odd-sized crop bounds.
- Run `pnpm test:e2e` with synthetic fixtures for keyboard capture, a nonblank square crop, persistence across reload, filtering, edits, deletion and download when IndexedDB is blocked.
- After preparing pilot and Life data, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` for narrow touch capture in the deep canyon and a Blue tide preview in free swim.
- Local Chromium walkthrough covered desktop, a 320 px album, portrait framing, a simulated spontaneous Blue tide and JPEG downloads. Next check on physical mobile Safari covers touch panning, saving a JPEG to Files and reopening the album after a browser restart.
