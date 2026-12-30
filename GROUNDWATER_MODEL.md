# UX10B · Cape Cod groundwater surface comparison

**27 September 1995 · Nitrate/chloride study area · Research only**

Keep the nine primary wells as the reference. Carry the expanded sixteen-well surface forward for comparison. It improves local prediction at three of four primary targets, yet adds little coverage and depends on seven elevations with weaker survey metadata. Neither surface is ready for publication.

## Matched validation

Use the [UX10A.2 screening decisions](https://github.com/murph-jacobs/OSG/blob/43f8212/WELL_QUALIFICATION.md). Fit the nine primary wells alone and then with seven review wells. Treat USGS coordinates as NAD83-compatible and project to Massachusetts Mainland (EPSG 26986, meters). Keep heads in feet NGVD 29. Chemistry intervals are screen proxies. Construction and hydraulic connectivity remain unconfirmed.

Refit after removing the target, then repeat after excluding every well within 100 m of the target. Score only locations inside both remaining convex hulls. Missing predictions are unscored. The four shared primary targets are clustered in the interior. Boundary performance remains unknown. These are repeated tests on one event.

Mean absolute error in feet at the same four primary targets

| Method | 9 wells | 16 wells | 9 with 100 m exclusion | 16 with 100 m exclusion |
|---|---:|---:|---:|---:|
| Linear Delaunay triangles (TIN) | 0.0466 | 0.0295 | 0.1093 | 0.0578 |
| Least-squares plane | 0.0662 | 0.0593 | 0.0630 | 0.0696 |
| Inverse distance squared | 0.1769 | 0.1658 | 0.3057 | 0.3056 |

TIN signed errors in feet, predicted minus observed

| Withheld well | 9 | 16 | 9 with 100 m exclusion | 16 with 100 m exclusion |
|---|---:|---:|---:|---:|
| FSW 577-0051 | +0.074 | +0.027 | +0.165 | +0.060 |
| SDW 436-0028 | −0.066 | −0.047 | −0.189 | −0.099 |
| SDW 438-0041 | −0.039 | +0.008 | −0.039 | −0.039 |
| SDW 437-0029 | −0.007 | +0.037 | −0.044 | −0.033 |

The plane beats the nine-well TIN with the buffer. Keep it as a regional trend check. At six shared review targets, TIN errors average 0.0362 and 0.0368 ft respectively, rising to 0.0920 and 0.0696 ft with the buffer. Nine comparable submerged checks give 0.0603 and 0.0735 ft without buffering. Both surfaces overpredict FSW 570-0056 by about 0.38 ft. Investigate vertical gradients and completion details. All 13 submerged candidates were excluded from fitting, as were the 42 held wells.

## Where the lines are supported

The convex hull grows from 0.2892 to 0.2995 km². Both triangulations bridge 810 m between SDW 431-0057 and FSW 564-0016. On a 2 m grid over their overlap, the mean absolute surface difference is 0.0097 ft and the 95th percentile is 0.0361 ft. Agreement is expected because the models share observations.

Discarding triangles with any edge above 400, 500 or 600 m retains respectively 22.5%, 60.8% or 70.1% of the nine-well area and 24.2%, 68.7% or 76.3% of the expanded area. Linear edge crossings give the following contour lengths in meters, rounded independently.

| Head (ft) | 9 retained / total at 500 m | 16 retained / total at 500 m |
|---|---:|---:|
| 43 | 314 / 330 | 364 / 380 |
| 44 | 253 / 424 | 290 / 428 |
| 45 | 120 / 383 | 150 / 383 |
| 46 | 231 / 312 | 232 / 312 |
| 47 | 27 / 36 | 27 / 36 |

The 500 m example leaves just one buffered in-network test per model after retriangulation. The error table applies before masking. No distance limit is validated.

## Elevation sensitivity and next decision

Shift each node up and down by its reported land-altitude accuracy (0.01–0.10 ft primary, 0.50 ft review) and linearly interpolate the two extremes. On the common grid, 6.2% versus 28.5% could cross a whole-foot boundary. For even two-foot boundaries the shares fall to 2.3% versus 10.2%. These are stress scenarios. The metadata do not quantify actual head errors or provide confidence intervals. Horizontal errors, including ±1 arcsecond at FSW 587-0045, were not propagated.

For an internal pilot, inspect 44 and 46 ft with unsupported segments hidden. Confirm review-well surveys and screen intervals, seek independent same-event observations along the eastern gap and repeat spatial validation before selecting a production interval. Keep the event separate from chemistry dates and NAVD 88 terrain. No PFAS or production layer changes.
