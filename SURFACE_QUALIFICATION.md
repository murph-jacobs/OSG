# UX10B.1 · Cape Cod surface qualification

Use the nine-well linear TIN for a bounded 2D research preview of 27 September 1995. Keep the sixteen-well fit for sensitivity testing. Neither qualifies for unrestricted mapping. See [model comparison](GROUNDWATER_MODEL.md), [qualification](WELL_QUALIFICATION.md) and [vertical positioning](VERTICAL.md).

## Spatial tests

Repeat the matched primary-well test after removing all observations within each radius. Mean absolute errors are in ft NGVD 29. Only targets inside both refitted hulls count.

| Radius in meters | Shared targets | Nine | Sixteen |
|---:|---:|---:|---:|
| 0 | 4 | 0.0466 | 0.0295 |
| 100 | 4 | 0.1093 | 0.0578 |
| 150 | 4 | 0.1124 | 0.0917 |
| 200 | 3 | 0.1272 | 0.1241 |
| 250 | 2 | 0.1272 | 0.1272 |
| 300 | 2 | 0.0963 | 0.0969 |

The expanded model helps locally. The shrinking test set precludes a regional ranking. Both models use the same eastern triangle. With seven less certain elevations, only 3.6% added area and no eastern improvement, retain the smaller reference fit.

## Well evidence

The seven review sites retain 0.5 ft land-altitude accuracy metadata. Reconstructed land elevations from the archive match USGS values at all 16 sites, but may share a source. Six review interval bottoms match reported well depth. FSW 424 ends at 19.2 ft versus a 20 ft well. FSW 231 has a 20 ft interval. SDW 316 lacks aquifer type. SDW 316 and FSW 230 extend just 0.57 and 0.38 ft below the measured head respectively. FSW 232, SDW 314 and SDW 317 also lack improved survey evidence. No new independent completion logs were verified.

Four eastern unconfined wells have 0.01 ft altitude accuracy metadata and bottoms 4.14–4.71 ft below water. Screen tops are missing. Both fits predict SDW 381, 439 and 397 within 0.054 ft of their measured heads. These are provisional comparisons only. [SDW 380-0056](https://waterdata.usgs.gov/monitoring-location/USGS-413824070323201/) lies outside both hulls. Adding its coordinates alone in a geometry test shortens the longest edge from 810 to 643 m. Prioritize this completion log. None entered the fits.

FSW 570-0056 has a proxy screen top 1.15 ft below water. Both fits overpredict by about 0.38 ft. A diagnostic TIN of nine other same-event wells within 200 m, mixing depths and qualification tiers, underpredicts by 0.054 ft. The difference from FSW 381-0056 ranges from −0.28 to −0.23 ft across four shared dates including −0.25 ft this event. Sparse geometry is plausible. Neither a bad reading nor a vertical gradient is established. Keep it excluded.

## Vertical reconciliation

Rechecked all 71 approved static USGS field visits against cached parameters 62610 and 62611 by station and visit ID. NAVD 88 minus NGVD 29 ranges from −1.13 to −1.11 ft. Preserve both values separately.

At the 16 model sites [NOAA NCAT](https://geodesy.noaa.gov/api/ncat/llh?lat=41.64&lon=-70.544&inDatum=NAD83(2011)&outDatum=NAD83(2011)&inVertDatum=NGVD29&outVertDatum=NAVD88&orthoHt=10) VERTCON 3.0 shifts are −0.343 to −0.340 m using NAD83(2011) as a lookup approximation. Agreement with the USGS shifts is within 0.0015 m at reported precision. NOAA reports 0.028–0.030 m uncertainty. This checks conversion consistency, not survey accuracy.

SiteLens uses the [older grid](https://cdn.proj.org/us_noaa_vertcone.tif) whose downloaded checksum matches scripts/terrain.py. At corresponding archive coordinates the cached shifts are −0.2605 to −0.2601 m. Applying these to historical heads would place them 0.081–0.084 m above the paired USGS elevations. Before 3D release, reconcile legacy screen and land placement with paired NAVD 88 heads, test geoid application once and regression-test both datasets. Avoid a constant correction.

## Preview limits

Aerial comparison using Esri World Imagery shows five one-foot levels including a short 47 ft fragment. Start with 44 and 46 ft NGVD 29. Clip to the hull and omit triangles above 500 m maximum edge for exploratory display only. Show measured points and date. No extrapolation, gap filling or inferred flow arrows. The cutoff lacks independent validation. Require completion evidence and spatial checks across gaps before broader use. No production change.
