# 007 · CALADU expedition log

The first D01 viewer is a dated index. Open `/?view=expedition` or follow **CALADU expedition log** in the canyon filters. It reads the pinned canyon release, groups exact CALADU_2021 cruise rows by date and dive, and centres a relief map on their survey positions. The event remains in the URL on reload. Other dates clear the report sequences. Zoom changes the display extent only. The atlas link sets the cruise, year and dive filters. For this release each dive ID is unique within the cruise and matches a single survey date.

## What was checked

The [SEANOE archive](https://doi.org/10.17882/105454) supplies 17,186 original rows grouped into 17,184 observations across eight dives. These include 602 detections, 16,423 reported absences and 159 review records. All 16,423 records without depth remain visible in the totals. Counts reflect survey effort and overlap. Never estimate detection rates by depth from this subset.

Marie-Claire Fabri and Marie Morineaux's [Ifremer report](https://archimer.ifremer.fr/doc/00837/94941/102542.pdf), R.ODE/UL/LER-PAC 23-03, 17 May 2023, identifies CALADU-2021 dive 190-05 on 15 July 2021. This matches the cruise, date and PL190-05 identifier for 562 Ariane survey records. The manual index in `packages/contracts/expedition.ts` records the report SHA-256, page numbers and approximate times and depths for the [coral colony](https://archimer.ifremer.fr/doc/00837/94941/102542.pdf#page=13) and [pink spiny lobster](https://archimer.ifremer.fr/doc/00837/94941/102542.pdf#page=12). Neither sequence is assigned to an individual observation.

The report describes material supplied for an exhibition. Page 14 links to an exhibition introduction. No exact frame clock, time zone, synchronized position series or explicit footage reuse grant was verified. The interface links directly to the document, includes no footage or extracted frames and never connects observations in file order. A future playback implementation requires the actual media, verified rights and a time-aligned track. Leave D01's media check open.

## Verification

Run the README checks and `node tools/check-preview.mjs` after packaging. Tests cover exact matching, missing depths, date changes, keyboard zoom, accessibility labels, mobile layout, reload and return to the correct atlas release. The packaged demo checks all eight date buttons, both report links and the selected survey total. Source review is manual. Check the report hash again before changing its index. The next independent research feature is D03, a local notebook. D02 depends on B04.
