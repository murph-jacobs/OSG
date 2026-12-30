# UX10A.2 · Groundwater well qualification

**Decision.** Advance the September 1995 survey to a bounded contour trial. Keep the March 2023 Quashnet survey as dated measurements pending additional shallow support. These are candidates for testing. Neither event has a validated contour interval or a production surface.

## Evidence and rules

Use the [public data audit](PUBLIC_DATA_AUDIT.md) for the USGS query and the [original audit](GROUNDWATER_AUDIT.md) for archive provenance. The owner supplied both [Quashnet](https://doi.org/10.5066/P1MZH3RJ) tables and metadata after the public search. No source observations were edited.

| Event | Primary | Review | Sensitivity only | Hold |
|---|---:|---:|---:|---:|
| Cape Cod, 1995-09-27 | 9 | 7 | 13 | 42 |
| Quashnet, 2023-03-28 | 4 | 0 | 9 | 73 |

Head and screen elevations are feet NGVD29. A spanning interval includes the head between its endpoints. This is evidence for possible water-table monitoring. It does not establish hydraulic connectivity. A submerged screen with its top up to 10 ft below head enters a sensitivity test only. That cutoff and the quality tolerances below are exploratory choices. Keep depths and chemistry dates independent of the hydraulic event. Never average nested wells by default.

## Nitrate and chloride

Matched all 71 approved static visits by USGS ID and field visit across 72019, 62610 and 62611. NGVD29 station altitude minus depth agrees with 62610 within 0.01 ft. All 48 archive counterparts agree too. The 45 mapped wells each have one exported interval. Its top depth and elevation reconcile with station altitude. These are primary sample intervals used as screen proxies, subject to construction confirmation. The [four historical discrepancies](PUBLIC_DATA_AUDIT.md#discrepancies-worth-resolving-first) are outside this event and remain unresolved.

Primary requires a spanning interval, USGS unconfined code U and reported land altitude accuracy of 0.10 ft or better. That metadata alone does not bound head error. All nine have aquifer code 112OTSH and completion dates before the survey.

| Well | USGS site | Head |
|---|---|---:|
| MA-FSW 587-0045 | 413802070324005 | 43.13 |
| MA-FSW 564-0016 | 413808070322216 | 42.68 |
| MA-FSW 577-0051 | 413818070323701 | 44.70 |
| MA-SDW 436-0028 | 413819070323902 | 45.21 |
| MA-SDW 438-0041 | 413820070323602 | 45.30 |
| MA-SDW 437-0029 | 413820070324201 | 45.29 |
| MA-SDW 395-0028 | 413821070324504 | 45.73 |
| MA-SDW 434-0014 | 413825070324403 | 46.18 |
| MA-SDW 431-0057 | 413833070323602 | 47.12 |

Review FSW 424-0020, 232-0058, 231-0057, 230-0042 and SDW 316-0051, 314-0035, 317-0027. All seven span head but carry 0.5 ft land accuracy. SDW 316 also lacks an aquifer type. Check the 20 ft interval at FSW 231 and the small submerged portions at FSW 230 and SDW 316. Hold 26 with no interval in the export and 16 with deeper screens. Retrieve open intervals before using well depth as evidence of hydraulic support.

## Quashnet and PFAS

The 86 wells occupy 70 positions. Primary requires a spanning screen and reported head within 0.01 ft of casing altitude minus depth to water, using source precision. No comparable numerical survey confidence is established. The XML reports no formal positional accuracy testing.

| Well | Head | Screen elevation, top to bottom |
|---|---:|---|
| 00MW0538C | 44.94 | 46.22 to 36.22 |
| 00MW0552D | 30.60 | 33.40 to 23.40 |
| 00MW0568 | 38.32 | 40.40 to 30.40 |
| H3WT0015 | 34.74 | 37.50 to 27.50 |

Keep 30.60 as reported for 00MW0552D despite the 0.01 ft difference. The XML minimum is 30.59. Hold fifth spanning well 00MW0562C until casing precision is confirmed (46 minus 7.89 gives 38.11 versus 38 reported). Hold 00MW0577A for a 0.04 ft discrepancy and deep completion, MAWT0007 for missing screen values (9999), and 70 other deep screens. Preserve missing land altitude at 00MW0569 and MAWT0007.

Only sensitivity tests should include 00MW0544D, 00MW0570B, 00MW0573D, 36MW1013C and the five MIW 211 through 215 shallow 0010 ports. The ten MIW 211–215 ports have USGS station land elevations 0.50–0.52 ft above survey land. Investigate the reference difference without adjusting casing-based heads. MIW 211-0010 reads 34.23 ft while nearby deep 00MW0577B reads 36.52 ft within 1 m horizontally. Co-located 00MW0574A and C differ by 1.40 ft. Neither contrast alone establishes vertical flow.

All 33 supplied NWIS IDs match 50 PFAS samples from 2020 and 2022. Retain the separate hydraulic coordinates and date. Keep 26 surface stages separate. Even close points may span distinct hydraulic conditions. Check pond controls, channel reaches and vertical gradients before considering boundary constraints.

## Spatial checks

Use linear Delaunay interpolation in Massachusetts Mainland coordinates (EPSG 26986 for Cape, native NAD27 US survey feet converted to meters for Quashnet). Predict each omitted well first without its location and again without any points within 100 m. The second radius tests sensitivity to clustering. Skip predictions outside the remaining convex hull. Error is predicted minus measured. Mean absolute errors below are feet, with counts of testable wells.

| Input set | Leave location out | Remove 100 m neighborhood |
|---|---:|---:|
| Cape primary 9 | 0.047 (4) | 0.109 (4) |
| Cape spanning 16 | 0.034 (10) | 0.065 (10) |
| Cape expanded 29 | 0.066 (24) | 0.074 (24) |
| Quashnet primary 4 | None | None |
| Quashnet expanded 13 | 0.903 (7) | 1.630 (6) |

The testable subsets change. Small residuals do not validate boundary wells or common survey biases. The four Quashnet primary wells are all hull vertices. The expanded Quashnet test reaches 2.70 ft absolute error after neighborhood removal. For UX10B, compare Cape primary and spanning sets, verify construction, restrict long triangles and test datum uncertainty. For Quashnet seek additional shallow observations from the same event or a new coordinated survey. Do not merge events to fill gaps.
