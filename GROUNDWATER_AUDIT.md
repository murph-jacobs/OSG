# UX10A · Groundwater elevation audit

**Decision.** Investigate a small historical Cape Cod pilot before releasing contours. No event is approved for a continuous water table. The PFAS package cannot support a measured head surface. UX10A adds no layer, interpolation or flow prediction.

## Scope and provenance

Audited the [pinned public snapshot](scripts/demo-snapshot.json) after `node scripts/setup-demo.mjs --check`. Sources are [USGS Cape Cod v1.1](https://doi.org/10.5066/F7DN448N) and [USGS PFAS v2.0](https://doi.org/10.5066/P145WXTD). Conclusions apply to the distributed exports. Original field sheets, pumping conditions, survey accuracy and hydraulic connectivity were unavailable for independent verification.

[Ingestion](INGESTION.md) and the [SQL view](scripts/schema.sql) derive head in feet NGVD29 by subtracting signed depth to water from site land altitude and rounding to hundredths. Precision of storage does not establish survey accuracy. Preserve signed values. Use the [vertical reference workflow](VERTICAL.md) for display conversions. Never replace surveyed land altitude with modern terrain or mix NGVD29 and NAVD88 directly.

## Nitrate and chloride

| Check | Result |
|---|---|
| Water archive | 8,290 unique readings, 664 site IDs, 1,561 dates from 1960-06-01 through 2018-05-29. All have elevations. |
| Exact site ID join to published locations | 8,015 readings at 596 sites and 281 distinct coordinate pairs. Exclude 275 readings at 68 unmatched IDs pending source recovery. |
| Mapped site types | 7,997 monitoring well readings, 15 direct push and 3 multichannel tubing. Start with wells only. |
| Mapped timing | 1,542 dates. On 1,108 dates there are fewer than three distinct points. Only 39 dates reach 20 points. This count is descriptive, not an interpolation threshold. |
| Chemistry overlap | 356 shared calendar dates, 1,653 distinct site/date matches. Six shared dates reach 20 head points. Same date does not imply common location or event. |
| Repeats | 70 mapped site/date groups have multiple readings. Six disagree, by up to 6.32 ft at 413832070324309 on 2011-08-30. |
| Co-location | 807 coordinate/date groups contain multiple readings. 741 differ and 36 span more than 1 ft. Check vertical gradients, measurement errors, reference points and possible transcription errors before combining readings. |

On 1995-12-21, co-located wells 413754070323601 and 413754070323603 give 42.12 and 27.39 ft NGVD29. Their reported intervals are 87.2–90.2 and 65.65–67.62 ft below land. The 14.73 ft difference warrants source review. Averaging would hide the discrepancy.

The map's latest-per-site water markers can combine years. The section guide uses one date and projected station medians. Neither provides a validated regional contour input. Use a separate hydraulic date selector and show any offset from chemistry dates.

## Candidate selection

Rank dates by distinct coordinates with a W site, exactly one exported interval and water depth between its top and bottom inclusive. This screen check is a conservative way to shortlist possible water-table wells. It cannot establish unconfined conditions or representativeness. A submerged screen may still provide useful head within a verified unit.

| Date | Mapped points | Passing screen check | Same-day chemistry points at head coordinates |
|---|---:|---:|---:|
| 1989-05-09 | 67 | 5 | 0 |
| 1995-09-27 | 45 | 16 | 0 |
| 1995-11-07 | 44 | 11 | 0 |
| 1998-05-11 | 36 | 2 | 1 |

**Pilot candidate, 1995-09-27.** All 45 are distinct monitoring well positions. Of the 29 outside the shortlist, 13 screen tops lie within 10 ft below the observed level and 16 lie deeper. All three chemistry coordinates that day are elsewhere. The 16 shortlisted heads range from 42.68 to 47.12 ft NGVD29. Screen lengths range from 1.97 to 20 ft. The approximate convex hull shrinks from 0.95 to 0.30 km² after screening. Nearest-neighbor spacing among the 16 ranges from 29 to 304 m. The hull includes gaps and is an outer bound only.

## PFAS

The [PFAS importer](pfas/core.mjs) and published sample records contain 763 groundwater, 107 river and 51 lake samples. Groundwater samples run from 2020-02-18 to 2024-11-19. Sample altitude locates the sampling interval, depth describes sampling position and bottom depth is relative to a surface-water bed. None measures hydraulic head. No imported water level series accompanies the samples. No groundwater site ID matches a mapped Cape water reading and the time periods do not overlap. Keep contours unavailable for this dataset pending a compatible survey.

Seek dated static water levels, site IDs and surveyed coordinates, measuring-point elevations and offsets, units and datums, well completion and hydraulic unit, pumping status and quality flags. Verify location and time alignment before linking observations.

## UX10B recommendation

1. Check the candidate wells against original construction and field records. Resolve suspect readings and exclude unresolved or hydraulically incompatible wells with reasons. Retain IDs and show observation points even if support becomes insufficient.
2. In projected meters, compare a bounded linear triangulation with held-out observations where possible. Withhold entire locations. Report errors, unsupported predictions, sensitivity to long edges and coverage after excluding gaps. Choose any contour interval in light of measurement and prediction uncertainty.
3. If support holds, share one dated model across 2D, 3D and sections. Label estimates, datum, units, exclusions and support. Keep chemistry filters independent. Defer flow arrows and plume conclusions. See [CSM design](ARCHITECTURE.md#planned-csm-architecture).

## Reproduction

Run the following Python from the repository root with SciPy for the spatial diagnostics. Coordinates are exact exported pairs. The local planar approximation uses 83,200 m per longitude degree and 111,100 m per latitude degree for screening only.

```python
import json
from pathlib import Path
from collections import defaultdict
from scipy.spatial import ConvexHull, cKDTree

def read(name):
    return json.loads((Path("public/cape") / name).read_text())

sites = {f["id"]: f for f in read("locations.geojson")["features"]}
screens = defaultdict(list)
for s in read("screen_interval.json"):
    screens[s["site_id"]].append(s)
all_points, candidates, chemistry = (defaultdict(set) for _ in range(3))
for r in read("result.json"):
    chemistry[r["sampled"]].add(tuple(sites[r["site_id"]]["geometry"]["coordinates"]))
for w in read("water_level.json"):
    i, d = w["site_id"], w["measured"]
    if i not in sites:
        continue
    pt = tuple(sites[i]["geometry"]["coordinates"])
    all_points[d].add(pt)
    if sites[i]["properties"]["site_type"] == "W" and len(screens[i]) == 1:
        s = screens[i][0]
        if s["top_ft"] <= w["depth_ft"] <= s["bottom_ft"]:
            candidates[d].add(pt)
for d in sorted(candidates, key=lambda d: -len(candidates[d]))[:10]:
    print(d, len(all_points[d]), len(candidates[d]), len(chemistry[d] & all_points[d]))
for points in (all_points, candidates):
    m = [((x+70.54)*83200, (y-41.63)*111100) for x,y in points["1995-09-27"]]
    dist = cKDTree(m).query(m, 2)[0][:,1]
    print(ConvexHull(m).volume/1e6, min(dist), max(dist))
```
