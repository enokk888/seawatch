# 042 · Life on a vent sampler

Step 3 of the [scientific reality audit](039-scientific-reality.md) connects an illustrated destination to an independently collected series of physical samples. Visit `/#vents` and choose **View samples**. Alternatively press **I** and select **Explore vent samples**. The underlying scene pauses. Closing the archive returns to the previous view.

## What to try

1. Start at P Vent, event `22-H-96-10`. The hot-zone sandwich sampler was deployed on 2006-12-17 and recovered on 2007-11-18. It held two preserved specimens identified as *Riftia pachyptila*. The temperature at recovery was 10 °C.
2. Choose **Next positive**. The East Wall block `Pre-H-187-3.1` was deployed on 1995-04-05 and recovered on 1998-05-15. It held one specimen, with 3.1 °C recorded at recovery. Both events give a depth interval of 2,500–2,510 m and 50 m horizontal uncertainty.
3. Choose **Next zero** and **Missing °C**. A zero applies only to that category on that surface. The five missing temperatures remain unreported. The eruption reference is January 2006. Months since eruption and elapsed deployment time are different concepts.
4. Choose another organism or group. The dots follow recovery date, then event key, with one dot per surface. Filled dots mark positive counts. The arrow keys, Home and End work on the focused dot. The event picker also exposes every sample. Open **All 68 counts** to compare categories on the same surface.
5. Save a sample, close the panel and open the expedition journal. Download a chapter. The entry records the historical count, dates, depth interval, uncertainty, source IDs, credit and snapshot independently of the camera or an illustrated discovery. A zero has an explicit sample-specific scope. No coordinates are attached to a simulated animal.

## Lineage and limits

Mullineaux L, Mills S, Beaulieu S (2021). [Macrofauna collected on colonization surfaces at the East Pacific Rise 9 50 N hydrothermal vent field in 1998–2017](https://doi.org/10.15468/g5bwb9). WHOI, published by USGS, version 1.1, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [provider metadata](https://ipt-obis.gbif.us/resource?r=whoi_epr_deepseavents_speciescounts), [original counts](https://doi.org/10.26008/1912/bco-dmo.733173.2) and [sampling events](https://doi.org/10.26008/1912/bco-dmo.733210.3) describe one lineage. No OBIS species-query rows are added. [Mullineaux’s chapter on vent communities](https://www2.whoi.edu/site/mullineauxlab/wp-content/uploads/sites/97/2019/10/Mullineaux_2014_MCEC_17.pdf) supplies the adult tubeworm background only.

The archive was rechecked on 2026-12-20 at 15:11:09 UTC. Its SHA-256 matched the [field check](../scientific-field-checks.md). The adapter groups rows by event ID, retaining original occurrence and taxon IDs, basis, source names, location, depth and all five original measurement rows with units, IDs and determination dates. It derives deployment from the habitat-zone determination date and recovery from the event date. It keeps the literal Pre category and interprets nd as missing only for recovery temperature. The source methods support the block versus sandwich labels. The raw archive remains local.

- 52 events × 68 categories = 3,536 preserved-specimen count rows. All 851 positives and 2,685 zeros reconciled. No rejected rows, duplicate occurrence IDs or orphan joins. All 260 measurements joined.
- There are 66 scientific-name strings. The suffix of the occurrence ID after the exact event prefix identifies the study category across surfaces. Polynoidae and Polychaeta each occur twice per event. Name and taxon ID alone would collapse different groups.
- *Riftia* had two positive and 50 zero rows. The archive provides neither animal age nor a census of the depicted colony. Sites, sampling surfaces and deployment durations vary. Direct comparisons cannot isolate the effect of the eruption or establish regional density.
- The lab opens only the separately pinned, digest-checked local asset. It never requests an upstream API during a dive. A failed asset can be retried. Reading a saved note needs no archive request. External reading links require connectivity.

## Verification and next step

Follow the [README import](../../README.md#add-the-vent-study). Run `pnpm check`, `pnpm test:e2e`, `pnpm build`, `python3 tools/preview.py` and `node tools/check-preview.mjs`. Synthetic tests cover reconciliation, rejection, missing versus zero, grouped names, corrupted bytes, keyboard return and touch journal export. The packaged check exercises the real archive on a phone viewport. Public distribution and physical-device review remain open.

Next, check the licence, classification dates and uncertainty for one shallow reef polygon under step 4 before displaying any habitat match.
