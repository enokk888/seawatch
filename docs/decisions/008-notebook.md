# 008 · Local research notebook

D03 starts with the canyon atlas and CALADU log. The user explicitly adds evidence and saves an investigation. Each selection retains its release digest, source credits, date of capture, camera, filters, coverage cells and a summary. A selected observation keeps its original member IDs, date, reported status, position and nullable depth. The log captures the whole dated dive. Other SeaWatch views have different data contracts and cannot yet add selections.

## Scientific scope

The atlas uses its rendering projection to clip the visible rectangle to the regional grid. The saved rectangle and count stay fixed when the window size changes. Reopening restores the camera, so a different screen may show a different extent. All other totals use the full filter result. A dash in the area row means no saved rectangle. Reported absence, missing depth and review status remain distinct. Comparing 15 and 16 July 2021 gives 562 and 5,287 filtered observations respectively, of which 382 and 5,180 lack depth. Sampling effort differs. Counts do not establish population trends.

## Persistence and exchange

IndexedDB stores version 2 documents in a per-origin library. A write or deletion checks the last modification timestamp within the same transaction. A stale tab can export its work before reloading. The single-view v1 compatibility fixture migrates to one entry with empty hypothesis and annotation and no inferred bounds. Strict validation rejects unexpected navigation fields, unsupported versions and inconsistent totals. Imports get a fresh local ID. Files are unsigned. Treat imported notes, citations and summaries as author-supplied. Opening the pinned map verifies the release digest and checks the requested view without silently switching releases.

No account, upload or cloud recovery is involved. Device access and downloaded files can expose notes. Default exports omit the three writing fields' contents but keep user-defined names and exact locations. Opt-in resets after export. Writing never enters map URLs.

The production service worker keeps the built application shell and hashed program assets on localhost or HTTPS. It intercepts notebook navigation and those assets only. It leaves release pointers and research data out of its cache. A browser can evict storage. Back up important work with private writing enabled.

## Reproduction

Run `pnpm check`, `pnpm test:e2e` and `pnpm build`. Synthetic tests cover migration, bounds, disabled layers, explicit export consent, malformed imports, stale tabs, keyboard return, accessibility, comparison, pinned restoration and missing data. With the README real imports built, run `python3 tools/preview.py` and `node tools/check-preview.mjs`. The latter opens the log at 320 px with touch, saves the July 15 dive, disconnects Chromium, navigates to the notebook in a new tab, edits, saves and reloads. This checks offline persistence in Chromium. Other browser engines and physical devices remain unverified.
