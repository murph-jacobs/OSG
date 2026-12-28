# Cape Cod PFAS investigation · R10E.1

**Which locations merit a second look?** For the three demonstration areas, start with the West peak and its duplicate, compare Central's widespread detections with West's more intensive sampling, then inspect a same-day contrast in East. These are review priorities, not a ranking of health risks. The demo rectangles are not regulatory site boundaries.

[USGS release 2.0](https://doi.org/10.5066/P145WXTD) · [EPA November 2024 tap water RSLs, HQ 0.1](https://semspub.epa.gov/src/document/HQ/405272) · all dates · groundwater · all 13 screened compounds. Concentrations are in ng/L. EPA screening here does not establish drinking water exposure, compliance, source, or remediation requirements.

## 1 · The map and the depth profile answer different questions

**Every one of the 50 apparent depth gaps in the three areas has a measurement referenced to a different surface.** The source CSV records 331 samples at 39 coordinates in feet below land and 50 at 32 other coordinates in centimeters below the lake or river bottom. SiteLens currently retains only the land field. The existing underground view therefore omits 32 of 71 coordinates. Across the full groundwater network, 149 of 763 samples use this second reference.

Two observations show why preserving both references matters.

- **West, site 413809070304701, March 3, 2022, 08:40 Eastern.** PFOS and PFOA peaked together within the three areas at 2,320 and 270. The sample was collected **30 cm below the waterbody bottom**. The 08:41 groundwater duplicate reported 2,200 and 262, relative percent differences of 5.31% and 3.01%. The duplicate supports the magnitude at this event. It does not establish persistence. A June sample at this ID was collected at 40 cm by another lab. Its PFOS result carries calibration and dilution flags.
- **West, site 413810070305015, November 16, 2022, 09:55.** The highest land-referenced PFOS detection was 2,260 at 88.25 ft below land. At the same coordinate that day the shallowest sample, 11.93 ft, measured 644. Both have a dilution flag. The largest land and bottom results are separate observations, not endpoints of a single vertical profile.

**Before featuring this in the app**, replace the claim that the peak has no depth with “30 cm below the waterbody bottom. No land-referenced depth is available.” Keep the bottom measurements in their own view unless surveyed elevations permit a common vertical reference. Converting centimeters to feet alone cannot align them.

## 2 · Widespread exceedances, uneven sampling

“Both” requires PFOS and PFOA to exceed their respective screening levels in **the same sample**. “Any” counts a coordinate once if any of the 13 compounds exceeded a level at any visit. The full network includes the three areas.

| Scope | Any / locations | Both / samples | Sample share | Mean share giving each coordinate equal weight | Both at least once / locations |
|---|---:|---:|---:|---:|---:|
| West | 23 / 24 | 128 / 134 | 95.5% | 90.5% | 23 / 24 |
| Central | 24 / 24 | 103 / 136 | 75.7% | 91.7% | 24 / 24 |
| East | 20 / 23 | 77 / 111 | 69.4% | 71.3% | 18 / 23 |
| Combined | 67 / 71 | 308 / 381 | 80.8% | 84.7% | 65 / 71 |
| Full network | 117 / 127 | 624 / 763 | 81.8% | 80.5% | 112 / 127 |

**West leads by sample share. Central leads narrowly by equal coordinate weight.** The second calculation averages the fraction of paired exceedances within each coordinate, giving a location with one sample the same weight as a multilevel station. Neither measure estimates the fraction of contaminated land. The 1.3 percentage point difference is descriptive. All 73 remaining combined samples have an unresolved comparison for at least one member of the pair. None confirms that both compounds were below their levels.

West also has the highest median PFOS among detections (152 versus 82.75 in Central and 74.85 in East). Restricting to 2022 SGS Orlando samples gives 80/81, 67/88 and 61/89 paired exceedances respectively. Holding year and lab constant still leaves different depths and sampling designs.

## 3 · Depth matters, but there is no uniform vertical pattern

| Reference and band | Locations | Both / samples | Median detected PFOS |
|---|---:|---:|---:|
| Land, under 50 ft | 29 | 158 / 172 | 118 |
| Land, 50 to under 100 ft | 19 | 84 / 98 | 138.5 |
| Land, 100 ft or deeper | 14 | 19 / 61 | 11.1 |
| Waterbody bottom, 20–80 cm | 32 | 47 / 50 | 99 |

The deepest land band is particularly sensitive to geography. West recorded paired exceedances in **11/12** samples, Central **7/32**, East **1/17**. A lower pooled rate at depth cannot establish attenuation. Locations can appear in multiple bands.

To reduce this mixing, compare the shallowest and deepest samples at the same coordinate, on the same day, from the same lab. Keep the first qualifying visit with at least three distinct land depths and one sample per depth. Among 16 coordinates, deeper PFOS was lower at 11 and higher at 5. Seven directions use a non-detect upper bound that is at or below the opposing detection. Restricting to detected pairs gives **5 lower and 4 higher**. East had five lower results, West split three each way, Central had three lower and two higher. These endpoints span different distances and cannot identify a continuous plume or flow direction.

## 4 · East has a local contrast worth checking

On June 16, 2022, Two samples sent to SGS AXYS were collected 30 minutes apart, both 40 cm below the waterbody bottom. Both exceed PFOS screening, so the status map colors them alike.

| Site ID and Eastern time | PFOS | PFOA | PFHxS |
|---|---:|---:|---:|
| 413817070302501 · 14:30 | 247 | 80.3 | 287 |
| 413819070302501 · 14:00 | 2.01 | 1.46¹ | 17 |

¹ Below the lab reporting level and above the method detection limit. Neither PFOS value has a qualifier.

The coordinates are approximately **77 m apart**, yet PFOS differs by **123 times**. This is a candidate for reviewing field conditions and repeat sampling, not evidence of a source boundary. The search compared detected PFOS with the nearest other eligible coordinate within the same calendar month, lab and reference, within 5 ft for land or 10 cm for bottom. It selected the largest higher-to-neighbor ratio in the combined area. Selecting extremes magnifies contrasts. Distance uses a local spherical approximation. Median nearest-coordinate spacing was approximately 2 m in West, 8 m in Central and 16 m in East. Closely spaced coordinates need not represent independent wells.

## 5 · Compounds, reporting limits and time

- **Compound patterns.** Among 308 paired positive detections, PFOS and PFOA had Spearman rank correlation 0.670. Median sample-level PFOS/PFOA ratios were 8.87 in West, 6.67 in Central and 6.96 in East. PFOS/PFHxS and PFOA/PFHxS rank correlations were 0.632 and 0.690. These are detection-only summaries with repeated samples. Censoring, dilution and sampling design can change them. They do not identify a chemical source.
- **Analytical limits.** HFPO-DA (374) and PFDA (342) account for 716 of 832 unresolved non-detects. PFPrA accounts for all 380 missing or incomparable pairs. Prioritize checking method coverage and achievable reporting limits before interpreting the four locations without confirmed exceedances. Of the 308 paired exceedances, 251 had no qualifiers on either result. Flags call for review, not automatic rejection.
- **Screening sensitivity.** Switching to the archived [HQ 1 table](https://semspub.epa.gov/src/document/HQ/405270) changes the combined any-exceedance count from 67 to 66 locations. The paired count remains 308. Stability for this pair does not imply that all screening outcomes are stable.
- **Time.** The three areas have 59 groundwater samples in 2020, none in 2021, 281 in 2022, 39 in 2023 and two in 2024. Of 248 land intervals matched by coordinate, ID and numeric depth, 165 have one date and 83 have two. All 83 repeats changed labs. PFOS was lower on the second date in 46, higher in 26, tied in one and indeterminate in ten. Do not present these as a trend. Across the full network, only three land intervals have seven dates and none has more. Review method consistency and censoring before any trend testing.

## Evidence and reproducibility

Run from the repository root with Python 3.11+ and Node 24. The original CSV is required because the packaged map omits the bottom field and QA records.

```sh
python3 scripts/investigate-pfas.py /path/to/CapeCodPFAS_2019_2024_ver_2_0.csv
python3 scripts/check-pfas-investigation.py
```

The local evidence packet at `data/processed/pfas-investigation.json` includes the source digest, criteria, bounds, all 50 compounds' availability by medium, and five scope summaries. It links sample IDs, dates and times to depth reference, coordinates, lab and result tuples for the three focal compounds. Tuple order is value, remark, qualifier, MDL, reporting limit. Match pairs by the keys in `deepVsShallow`, `lastVsFirst` and `spatial`. The map parser accepts 921 environmental samples (763 groundwater, 107 river, 51 lake), excludes 131 QA records and seven without PFAS results. Only groundwater enters screening. The duplicate check is separate. No non-detect was replaced with zero or half a limit.

These are exploratory comparisons of the supplied release. All default findings require the three named rectangles, the original records, all dates and depths, and the stated EPA table. Recompute before changing scope.
