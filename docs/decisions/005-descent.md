# 005 · Optional canyon descent

C04 uses the same validated pilot and water releases as [Dive](004-dive.md). Launch at the current transect station. The original section, evidence list and CSV remain available. No extra provider calls, graphics dependencies or automatic motion are required.

## Interpretation

- Depth ranges from zero to the native GEBCO grid bed at the cursor. A land or missing bed disables launch. The north-facing perspective uses a local east/north approximation and bilinear display smoothing. Omit patches with a missing or dry corner. The virtual viewpoint is offset 18 m above the selected depth for visibility. Terrain shading, light falloff, suspended particles and perspective are illustrative. They cannot establish actual visibility, habitat or water conditions.
- Copernicus daily potential temperature is sampled at the nearest horizontal cell. Retain the section's midpoint depth bands, clipped at the local bed and last selected model level. Show a gap for a masked bin, an unsupported depth or a level below the bed. The independent metre slider can reach the bed even in a model gap. On exit, select the matching model level if one exists. Otherwise preserve the prior selection.
- Use the selected corridor and ±500 m along the line. Count missing depths and records deeper than the local bed separately. Amber ticks represent reachable depths rounded to metres. Within ±25 m of current depth show the closest depth and the band count. Break ties by shallower depth, lateral offset and row ID. Show the reported depth, absolute offsets, survey date and calendar-day difference from the model. A row represents historical survey evidence. No claim is made about present coral or visibility at the cursor.

## Verification

Run the README pilot and Dive imports followed by `pnpm check`, `pnpm build` and `pnpm test:e2e`. Tests exercise missing bathymetry, bounds, missing model values, survey offsets, touch width, keyboard navigation, scroll and Escape focus return. The default real station sampled a 620 m bed. At 325 m the nearest row was #1464, 827 m lateral and 416 days after the model date. The bed was outside sampled model bands.

Before implementing the renderer, 12 Chromium keyboard steps on the production section took 32–52 ms each including two animation frames. The immersive slider took 31–40 ms in the same local smoke check at 1440 × 900. These are interaction checks with browser automation overhead. Both layouts were inspected at desktop and 390 × 844. Physical devices, screen-reader review and broader pilot checks remain under A08. Complete those checks ahead of D01 expedition replay.
