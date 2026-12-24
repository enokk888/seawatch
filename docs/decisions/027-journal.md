# 027 · Expedition journal

## What counts as a dive

Open the book in Journey. A chapter begins on entry into a working 3D reef or on arrival at the first deep station. Switching between guided encounters, meadow and free swim within the reef keeps one chapter. Leaving and returning, reloading or switching to the other 3D scene starts another. Opening the book elsewhere reads the collection. Deleting the current chapter ends recording for this visit.

The first visit to each location, each discovery by inspection or free swim, and each type of spontaneous moment and preview appear in order. A replay never counts as a spontaneous sighting. The short recap uses only these events. The title defaults to a spontaneous encounter, a discovery or a place until edited. A favourite saved during the chapter becomes its cover, falling back to the latest photo or illustrative artwork.

The route sketch shows first visits in sequence. Horizontal spacing is schematic. The descent uses reached station depths, including the modelled grid centre when the visitor reaches the survey gap. Unlit stops retain a depth until illuminated. The reef has no measured diver depth, so the chapter omits a maximum depth there. No GPS positions, continuous track or animal detections are inferred. Demo chapters retain their synthetic label. The visit time belongs to the reader. These personal illustrations are separate from the CALADU record log and research notebook.

## Keeping a copy

Each chapter has a random identifier, release revision and its own versioned localStorage key. Titles and notes save on edit. The album holds JPEGs in IndexedDB and new photos reference the current chapter. Older photos stay unassigned. Editing or removing an album photo affects the next reading. Deleting a chapter leaves the album intact. An old tab checks its last read before saving or deleting. Avoid simultaneous edits across tabs.

Storage belongs to this site, port and browser profile. Clearing site data removes the collection. A storage warning leaves the current draft available for download. **Download chapter** creates a standalone HTML page with the recap, route, personal notes, captions and embedded JPEGs. Treat this file as private. It is a reading copy with no import or cloud sync.

## Checks

- `pnpm check` covers stop deduplication, illumination and distinct spontaneous and preview events.
- `pnpm test:e2e` exercises two synthetic visits, keyboard access, notes, escaped export text, embedded images and deletion without losing the album photo.
- With pilot and Life artifacts prepared, run `pnpm build && python3 tools/preview.py && node tools/check-preview.mjs` to check the packaged six-stop route through 705 m at touch width.
- Desktop and 320 px Chromium walkthroughs cover chapter framing and reading. Next check on physical mobile Safari covers typing with the on-screen keyboard, reopening a dive and viewing the saved HTML offline.
