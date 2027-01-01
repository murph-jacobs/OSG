# Scientific interpretation

[DT3A and DT3B · Vertical references](VERTICAL.md) cover the audit, positioning rules and regression checks. In underground views use **3D display → Vertical reference → NAVD88** to compare elevations across wells. PFAS defaults to local depth.

The [R10E.1 investigation](PFAS_INVESTIGATION.md) distinguishes groundwater depth below land in feet from depth below a waterbody bottom in centimeters. Never combine these as one vertical profile without a common elevation reference.

## Figure 1A · September 2022 PFAS report

The analytical map covers 71 samples at MA-MIW 211 through 215. It retains all 28 reported compounds, including 11 with no detections. A peak is the highest detected concentration within one profile. Equal maxima retain every depth. The detections-only control hides bounds without changing the denominator or calculating a substitute value.

Depth comparisons group depths in feet by the nearest multiple of ten, using that number solely to match the field sampling steps across locations. The September subset contains at most one sample per location in each group. All paired depths differ by less than 1.2 feet. The boxes show actual depths below local land surface. The comparison implies neither a common elevation nor interpolation. A detection below another sample’s upper bound does not establish which concentration was greater. Two non-detects cannot be ranked by their bounds.

## Observations

For nitrate and chloride, retain the reported string, qualifier and laboratory reporting limit (µmol/L) for each result. A depth with only non-detects can have several distinct reported bounds over time. The profile lists these separately.

PFAS retains the remark, value, case-sensitive flags, method detection limit and RL/MQL (ng/L). Of 21,017 non-detects in this release, 3,731 have an RL/MQL numerically different from the reported bound and 936 lack an RL/MQL. The dash indicates missing information. Never substitute the bound or MDL for a missing RL/MQL. Use the reported bound for screening. Neither release supplies uppercase J or U. Do not convert lowercase u to U or assign J to a detection based on its relation to the reporting limit.

See [INGESTION.md](INGESTION.md) and the [manifest](data/manifest.json) for the [USGS Cape Cod release](https://doi.org/10.5066/F7DN448N), v1.1, April 2025. Sampling campaigns span 1978–2018. Individual analytes have different coverage. The uploaded archives are hash-pinned. Publisher attachment URLs were unresolved at ingestion.

Use primary samples for exploration. Keep field duplicates identifiable and blanks and rinses separate. Preserve original text and reporting limits. A censored value has a null concentration and an upper bound. Missing measurements supply no result. Never replace either with zero.

Keep feet below local land surface distinct from elevation in meters NGVD29. Cesium applies approximate vertical transformations for display. Terrain is modern. Water readings can differ in date from chemistry. Cross sections project observations within a corridor. Check offset, scale and dates before interpreting proximity or profile guides.

## Quick Plume

- Choose one year, analyte and band. Among qualifying groundwater intervals (W, M, C, D), take the highest detection per exact coordinate, latest date for ties. A coordinate peak can differ from the latest result in the inspector. Peaks may mix sampling dates and depths.
- Report nitrate and chloride in µmol/L. Excluding below-limit-only locations can bias predictions high. Colors carry no regulatory meaning.
- Use local planar distances in meters. Inside the eligible convex hull, require three neighbors within the radius (default 500 m), taking up to the nearest 12. Weight each value by distance raised to negative power and divide the weighted sum by total weight. An exact supported match returns its measured value. Default power 2, selectable 1–3.
- Standard and Fine target 280 and 560 cells along the long axis. Render only cells with four supported corners. Split cells into triangles for contours and hover interpolation. Changing resolution resamples the field. Palette, stretch and display smoothing leave predictions unchanged.
- The white edge shows prediction support. It cannot delineate contamination. Gaps and open contours can be legitimate. IDW ignores barriers and flow direction. Bullseyes may reflect weighting. GeoJSON preserves unsmoothed contours and input status.

## Proposed validation

Hold out entire coordinates to prevent leakage across co-located screens. Refit any learned model per fold. Compare predictions on matched supported locations, report unsupported counts and inspect signed errors, MAE and RMSE. Consider spatial blocks for clustered wells. Check against an independent reference before quantitative claims. Current numerical tests check implementation, not field accuracy.

## Phase 7.0 trend screening

Analyze primary results per groundwater interval (W, M, C, D), for one
analyte over its full history. Apply the depth band before testing.
Require eight distinct dates and at least 730 elapsed days. These are
screening choices. Flag otherwise eligible histories with any non-detect
as indeterminate, including changes in reporting limit. This can exclude
many low-concentration histories and bias network summaries.

Take the median of same-day detections. Count later increases minus
decreases (S). Under exchangeability, count permutations of tied values
by inversion number using the q-multinomial recurrence. Sum both tails
at least as extreme as |S|. Compute tau-b and the median pairwise slope
using elapsed days and 365.2425 days per year. Constant series have
p = 1 and slope zero. Tau is undefined for constant series.
Apply Benjamini–Hochberg across tested intervals for the current analyte
and band, classifying by S sign at adjusted p ≤ 0.05. Changing the band
can change the classification. A nonsignificant result cannot establish
stability. Seasonal effects, serial correlation, uneven sampling and
dependence across intervals merit review before interpreting the results.

Run python3 scripts/validate_trends.py with SciPy installed. This checks
all Cape Cod results against an independent integer permutation count,
SciPy tau-b, Theil–Sen and false discovery adjustment.

The chart uses the median of daily concentration minus slope times
elapsed years as the intercept. Raw points show all reported samples.
The dashed line is a descriptive fit over the sampled period. Negative
fitted values are mathematical extrapolations of the linear relationship
within that period and have no physical concentration interpretation.
Slope colors saturate at the selected nearest-rank percentile of absolute
tested slopes (default 95, minimum scale extent 0.01 µmol/L/year).
The reference distribution stays fixed when filtering categories.

## Exploration subsets

Calendar years and concentration bounds include both endpoints. At each
interval, or per site for surface observations, match the analyte and period,
then the status and concentration. Numeric bounds apply only to detections.
A reported non-detect retains its qualifier. Missing means no analyte record
in the period, never a zero. A positive sample minimum counts matching
records, including replicates, before peak aggregation. This differs from
the distinct-date eligibility rule for Mann–Kendall. Well lists and areas
select sites before aggregating peaks at coincident coordinates. Legend class
isolation follows aggregation. In nitrate and chloride depth views it uses each interval’s own peak among qualifying records, with the same coordinate-derived breaks as 2D. PFAS depth views classify the records at each coordinate and measured depth, after separating vertical references for elevation display. Unmeasured depths do not enter these classes. Split applies the selected class independently to location aggregates in 2D and interval aggregates in 3D. The selected subset controls which intervals
appear on a section. Trend fitting and adjustment still use the complete
groundwater network within the vertical band. IDW inputs come from the
single model year, vertical band and explicit model location selection.

## PFAS figure selection

Group by corrected coordinate after map filters. Select an interval within
the requested date or year, then use its latest eligible event. Range selects
the shallowest in range. Nearest target uses absolute depth difference.
Per-location overrides select a specific site ID and depth. Ties use newest
date, latest time and then ascending site ID. A single-site coordinate
with no depth may appear as unknown on a single-event shallowest/deepest
sheet and is flagged. Unknown depths cannot establish a pair.

Historical comparison requires an earlier date at the same site ID and
numeric depth. Annual comparison uses the most recent eligible sample in
an earlier year, without averaging. Vertical comparison uses distinct depths
on one day, defaulting to the most distant second depth. A missing partner
is labeled. Locations without an eligible primary sample appear in QA only.
The QA CSV counts results per sheet and includes excluded locations.
Individual source results retain flags. Screening uses the active dated EPA
tap water rule, independently for each cell. No result is imputed.

## PFAS investigation drafts

Use groundwater rows from the filtered map groups, across every eligible
date and depth. Deduplicate overlapping demo areas by coordinate for combined
totals. For each selected compound, count comparable detections, peak detected
concentration, above-level detections and distinct coordinates with any such
detection using the map's EPA tap water rule. Count non-detects with limits
above that rule separately as unresolved. Missing, uncomparable or review-only
pairs are excluded from detections. A coordinate without a confirmed exceedance
can still contain unresolved results. The location map projects the selected coordinates and area boundaries in Web Mercator, with a scale bar based on the center latitude. Imagery availability does not affect screening.

## R10C report statistics

Detection frequency is the number of detections divided by detections plus
reported non-detects, including those with limits above the screening level.
Missing, uncomparable and review-only records are excluded. A dash denotes
no usable denominator. Medians use sorted detections only, averaging the two
central values for even counts. Peaks divided by the selected EPA tap water
level describe relative concentration. These ratios do not estimate risk.
Screening precedes display rounding.

The area matrix counts each coordinate once per compound and area. The
denominator includes coordinates with a detection or a non-detect at or
below the EPA level. The numerator requires at least one detection strictly
above the level. A location with only unresolved or missing results cannot
contribute. Cell shading changes at 25%, 50% and 75%, with separate styles
for zero and no comparisons. The executive summary retains all sampled
locations in its denominator.

## R10D report figures and depth profiles

Area maps reuse the PFAS Figure Studio selection rules, including the fallback
for a single site ID when measured depth is absent. Map options do not change
the report statistics. Profiles use the underground map's coordinate and
depth grouping in feet below local land. Unknown depths are counted separately
and excluded from plotting. Within each point, a confirmed exceedance takes
priority over unresolved results, then at-or-below results, then no comparison.
The profile is an ordinal west-to-east display. It does not interpolate
concentrations, estimate elevation or imply well construction.

## R10E narrative evidence

Report Studio uses the active EPA rule and scoped groundwater rows for all
narrative calculations. Compounds are ranked by the number of distinct
locations with an exceedance, then by the number of results exceeding the
level. Ties retain panel order. Paired comparisons use PFOS and PFOA if both
have exceedances, otherwise the first two ranked compounds. A paired
exceedance requires two confirmed exceedances on the same sample record.
Area counts use the selected samples in each area. The overall count uses
deduplicated coordinates. A shared peak requires both detected maxima on
one record. Unknown depths contribute to chemistry but not depth plots.
Prepared language and human edits are separate from the underlying results.
These comparisons cannot establish source, exposure or a trend.

## UX10C · Groundwater elevation preview

In **Cape Cod · Nitrate / Chloride → Map → Layers**, enable **Groundwater elevation contours**. The map fits the nine-well survey. Choose 2 ft for 44 and 46 ft, or 1 ft for 43 through 47 ft. White rings and decimal labels mark measurements. Dark tags label interpolated elevations. Open **Survey readings** for all nine values, well zoom controls and USGS links. Labels are suppressed where space is limited. Use **Zoom to survey** to return. Saved Views records visibility, spacing, measurement display and surface opacity. Old views default to off.

The [nine primary wells](WELL_QUALIFICATION.md) represent 27 September 1995 only. Chemistry and inspector dates may differ. The lines do not respond to analyte, sampling year or depth filters. Reported elevations are feet NGVD 29, distinct from depth below land and the inspector’s NAVD 88 conversion. Treat the surface as exploratory. Never infer a continuous plume, flow direction or current water table from these lines.

[Model inputs](head1995.json) retain USGS IDs, coordinates, NGVD 29 heads and [UX10B](GROUNDWATER_MODEL.md) Delaunay connectivity in Massachusetts Mainland meters (EPSG 26986). Each line crosses triangle edges at the corresponding fractional elevation. Rendering uses that fraction between geographic endpoints (under 5 mm discrepancy at these crossings). No smoothing or extrapolation. The [trial mask](SURFACE_QUALIFICATION.md) removes three of eleven triangles with an edge longer than 500 m. Gaps and short fragments are intentional. The distance rule has limited validation. Keep the Quashnet data separate.

Run `node checkgroundwater.mjs` after setup and build. Run `node checkgroundwater-ui.mjs` with OSG_URL pointing to the Pages preview for switching, filtering, Saved Views and dataset isolation.


## UX10D · Historical groundwater surface

In 3D and Split, enabling the same layer or choosing **Zoom to survey** frames an oblique view at 15% terrain opacity. Adjust **Surface opacity** independently. White lines follow the selected interval, cyan edges delimit coverage and rings mark observations. Split shows numeric labels on the map. Turning off the layer keeps the camera and terrain settings. Use Home to reset the scene.

The mesh uses eight supported faces with no gap filling. Each vertex uses the reported head in feet times 0.3048 plus the same per-site VERTCON 3.0 and GEOID18 offset as the well screens. Apply the scene's vertical exaggeration about its shared pivot. Contours use the 2D head crossing fractions along the resulting Cartesian edges. This display exaggerates slopes at depth scales above 1×. Read original values from Survey readings. The footprint and measurements remain fixed when chemistry filters hide wells.

## UX11B · PFAS mixture screening

The standalone [engine](pfas/hazard.mjs) uses one USGS v2 groundwater sample in ng/L. No joining across dates, depths, stations or duplicates. Keep row identity through UI filters. Use [EPA 2024 denominators](https://www.ecfr.gov/on/2026-12-28/title-40/section-141.61) of 10 ng/L each for PFHxS, PFNA and HFPO-DA, and 2,000 for PFBS. Sum the four ratios with exact decimal arithmetic. Compare with 1 before display rounding. PFOA, PFOS, Massachusetts PFAS6 and tapwater screening levels stay separate.

This is an environmental screen. It omits [public water system compliance procedures](https://www.ecfr.gov/on/2026-12-28/title-40/section-141.903) including averaging and mixture rules. The count at practical quantitation levels is descriptive only. Recheck the [2026 rescission proposal](https://www.federalregister.gov/d/2026-10085) before public release.

- Input strings follow the importer tuple (value, remark, flags, MDL, RL/MQL). Use the reported < bound even if RL/MQL differs. Missing ancillary limits remain null. Preserve m, n, u and d flags verbatim. Lowercase u alone does not indicate censoring. Reject unsupported qualifier schemes including J/U pending a documented importer mapping. Reject missing components, invalid values, nonpositive censoring bounds and unsupported units. The parser accepts unsigned decimal strings with up to 12 digits on each side of the decimal point.
- The lower scenario sums detections including qualified values. The upper scenario adds nondetect bounds and is exclusive when any are present. This interval describes censoring only. Above requires lower > 1. At or below requires upper ≤ 1. Otherwise unresolved. Nondetect quotients are null with a separate upper limit. Display shares refer only to the detected sum and are undefined when it is zero.
- Run `node checkhazard.mjs` and `python3 scripts/check-hazard.py` after snapshot setup. Independent rational arithmetic checks individual quotients, bounds, flags, shares and status. Of 763 groundwater samples, 632 were above, 66 unresolved and 65 at or below. All 158 lake and river samples were excluded. One detected compound alone can drive an above result. Never label it a mixture violation or infer safety.

## UX11C · PFAS sample cards

On the PFAS groundwater toolbar, **Hazard Index** toggles sample cards independently of map meaning. Cards start enabled. Hover or focus a 2D marker or depth profile row, or pause over a 3D sample. Escape dismisses the preview. Select to inspect the sample and expand **Lab limits, flags & method**. Touch users can tap a marker directly. The sample selector provides other available readings.

A location preview uses the first matching sample in date-descending, then shallowest-first order. A grouped 3D point uses its first matching row. A depth profile row represents its own sample. The [index](#ux11b--pfas-mixture-screening) always uses the four components from that single sample regardless of the selected map compound. Map colors and marker counts retain their existing meanings. A red location can therefore have a sample with unresolved HI.

The white tick indicates 1 on a linear scale that resizes per sample. The solid length represents the detected sum and the hatched extension shows the potential contribution below reporting bounds. The ring and share column describe detected contributions only. No percentage is assigned to a nondetect. See [EPA's proposed revision](https://www.federalregister.gov/d/2026-10085). The dated formula remained in [40 CFR 141.61 on December 28, 2026](https://www.ecfr.gov/on/2026-12-28/title-40/section-141.61). These cards do not determine compliance.

## UX11D · Hazard Index map

Choose **Groundwater → Map meaning → Hazard Index** or use **Analysis → Color map by Hazard Index**. **HI cards** independently controls previews and inspector cards. Existing maps keep their original classifications. This optional map uses the four [UX11B](#ux11b--pfas-mixture-screening) components for each sample separately. No drinking water compliance assessment or spatial interpolation is performed.

For each location or coincident depth, use the first class present in legend order (above 1, unresolved, at or below 1, unavailable). Within class retain newest date then shallowest depth first. The first sample supplies the preview. Selecting another reading in the inspector shows its own result. A grouped marker may represent other depths or dates.

Legend counts are samples before the HI category filter, with search, year and depth criteria applied. Split includes the map's samples even if 3D cannot place them. In 3D depth views count only samples with a usable depth and, if required, elevation reference. The toolbar separately counts drawn depth intervals. Apply the class filter to individual samples before grouping. A location can therefore appear in several filtered subsets. Missing components remain unavailable. Click the active class again to clear it.

Saved Views retain the method ID, category, filters, HI cards preference, legend visibility, layout, camera and layers. A method mismatch blocks restore. Legacy views default to enabled cards. Use Map → Explore 15 depths at MA-MIW 211 to test eight above, one unresolved and six at or below 1.

## UX12 · Chemistry cards

In the nitrate/chloride explorer, a 2D location uses the existing click selection (highest filtered detection where available). A 3D interval or profile row selects its own interval. With no interval, the card summarizes matching site records. The header gives the highest detected result and its date, or the most recent reported nondetect when there are no detections. The ring counts detections among matching records. Bars scale the four most recent results to the filtered peak within the card. Nondetects retain their reported bounds without a numeric bar. Expand Limits & sample history for reported results, flags and reporting limits in µmol/L.

Where available, water level is the latest site observation within the selected period in feet NGVD29. Its date is independent of the chemistry sample. Cards do not change the groundwater model, map classification or analytical data.

## FL1 · Underground flight

Flight Studio uses a dedicated schematic scene. The roughly 800 m northwest demo uses QW2016 results for the selected analyte regardless of map filters. Draw path uses the current analytical selection, including the interval concentration class. Map layer visibility is independent. Observations require a screen and a matching result. The flight never modifies the original workspace.

A route is a horizontal polyline measured in metres with the section projection. The camera flies at fixed NGVD29 elevation, initially −5 m. The schematic places the NGVD29 zero plane on the reference ellipsoid and exaggerates vertical differences threefold for both camera and observations. This view has no terrain intersection check. Lines are depth guides, dots are interval midpoints and the grid is a visual aid. A flight path does not imply groundwater flow or contaminant transport.

The separate map uses the color of the closest midpoint in elevation at overlapping positions. The scene includes intervals within 100 m horizontally. Cards use a 25 m horizontal corridor and ±2 m midpoint tolerance, choosing the nearest elevation per coordinate. A card shows the peak detection within the selected records for that interval or the latest reported nondetect if all are censored. The route marker tracks the camera. The gold map ring marks the card location, which can be outside the forward camera view during manual inspection. Closely spaced stops may pass quickly. Pause or scrub to inspect them.

## FL2 · Interactive Flight Studio

Below ground uses the bilinearly sampled USGS terrain in metres NAVD88 minus the selected depth in feet times 0.3048. It requires the entire path inside the terrain footprint. Over water the grid may represent the water surface. This is a terrain-relative visualization, independent of groundwater measurements and surveyed well depths. The flight uses the existing VERTCON interval conversion to NAVD88 in this mode. The fixed elevation mode retains NGVD29. Both modes apply 3× vertical display exaggeration after the physical calculations.

Stop eligibility uses the midpoint and the flight elevation at the nearest route station. Automatic slowdown uses along-route distance to the closest qualifying stop. Speed decreases linearly from cruise at 30 m to 30% at 10 m and remains there to the stop, then increases symmetrically. The map ring and side panel follow the featured interval. Selecting a point or profile row pauses and pins its interval. The profile groups exact coordinates across site IDs and scales detection bars to the largest matching peak there. Sample history retains dates, times, reported values, flags and limits within the flight selection. The grid and flight line are visual guides.

Round turns replaces each interior corner with a sampled quadratic curve trimmed to the smaller of 35 m or 35% of the shorter adjacent leg. Stop projection and playback follow the same displayed path. Saved paths retain vertices, route type, turn setting, vertical mode and value, cruise speed and slowdown locally. They carry no laboratory data or map filters. The demo uses QW2016 and drawn paths recompute for the current selection.

## FL3A · Analytical flight ribbon

The ribbon plots observed interval midpoints within 25 m horizontally of the flight route. Its horizontal coordinate is distance along the route to the closest projection. The vertical coordinate is elevation in metres NGVD29 for elevation flights or NAVD88 for terrain-relative flights. The vertical range stays fixed throughout each flight. The white cursor marks camera station and elevation. The dashed line represents the camera path. Gaps have no inferred concentrations.

Solid points show interval peak detections for the flight selection. Open points indicate intervals with only nondetects and retain the latest reported bound. The Previous and Next stop readings refer to the nearest qualifying FL2 stops strictly before and after the camera along the entire route. The distances are along-route separations. These readings can fall outside the moving 300 m window. Full route displays the entire cross-section.

Select a point or reading to pause and pin that observation without moving the camera. The gold ring tracks the inspector selection when visible in the section. Select the chart background to move the camera to that distance. The side profile separates observations that overlap in projection.


## FL3B · Forward-looking cards

Automatic selection evaluates the existing depth-qualified stops up to 400 m ahead along the route. Cesium projects each interval midpoint after the camera moves. The selector excludes points behind the eye, inside the near clip, within 24 pixels of the view edge or covered by flight controls and badges. As of FL3C.2, visible stops are considered in route order. The featured sample keeps priority until it fails visibility checks or comes within 5 m of the camera station with another visible stop farther ahead. This distance is measured along the route. Lateral offset and viewport size can force a much earlier handoff. The 5 m threshold is a display choice and does not change stop qualification. Dense clusters may be skipped. Scanning distance refers to the next qualified route stop, whose visibility can change on approach. Use Previous, Next, the ribbon or direct picking to inspect other intervals. Slowdown still uses all qualified stops.

## FL3C.1 · Labeled analytical transect

Analytical and Expanded modes label sampling columns with shortened identifiers. The label shows the existing qualified stop reading at that coordinate, or a dash when none qualifies. The gold column always represents the inspector interval, including manually pinned intervals at other depths. Featured follows the inspector, while Previous and Next stop follow route order. Crowded labels are suppressed in favor of the inspector and nearest stops. The observations remain on the chart. Hover for full identifiers and select a reading to inspect its interval. Compact removes column labels. Changing height does not alter the data, camera path or stop rules.

## FL3C.3 · Interactive transect inspector

Hover previews use the same interval result as the pinned inspector. Peak detection refers to the highest detection for this interval within the flight selection. If all results are nondetects, the latest reported bound is shown. The reporting limit and lab flag belong to the displayed result. A dash indicates a missing limit or no recorded flag.

The miniature profile shows midpoint depth increasing downward, normalized to the shallowest and deepest interval midpoints at the same coordinates. The white ring identifies the previewed interval. Midpoint elevation uses the active flight datum without display exaggeration. Along-route distances are measured from the camera station to the route projection. Off-route distance is horizontal separation from the route. Hover has no effect on camera motion, stop eligibility or automatic handoff.

## FL4B · PFAS Flight Studio

The FL4A pilot connects West, Central and East over approximately 799 m. The default is PFOS at 0 m NAVD88, 10 m/s, rounded turns and automatic slowdown. The flight selector is independent of map filters and mixture screening. Both demonstration and user-drawn routes use the 315 USGS v2 groundwater records from 2022 with tagged NGVD29 midpoints and no vertical review flag. Only compounds with a usable result in this subset are offered. Waterbody-bottom depths, terrain-estimated midpoints and vertical review records are excluded. These are multi-date observations. The flight does not depict a continuous plume or a single sampling event.

Each point retains the source row, including duplicates, reported value or bound, case-sensitive qualifier, MDL, RL/MQL and sample date and time. A blank lab limit remains unavailable. Use PFAS concentration classes in ng/L. NAVD88 midpoints use the existing station-specific vertical transformation for both flight modes. A point has no invented interval length. Vertical lines are depth guides at a coordinate, not verified well construction. Rows at identical coordinates may have different station IDs. The location profile allows selection of individual results.

### FL4B.1 · Location-based progression

Within 25 m laterally, prefer measured results within ±2 m vertically of the flight at the location’s station. If none qualify, PFAS alone allows the nearest measured result within ±5 m. An asterisk marks that fallback on the transect. The inspector and preview report the signed direction and magnitude in real metres before vertical exaggeration. No value is interpolated or moved onto the route.

During the last 75 m of a fallback approach, the camera eases its pitch by at most 0.22 radians toward the sample and returns to normal by the station. This leaves heading, path and elevation intact. Automatic selection retains the earliest eligible forward stop until passed or outside the usable viewport, including the control margins. A later stop may appear before crossing when the earlier point leaves view. There is no fixed five-metre early release for PFAS.
 Closest elevation wins per coordinate with source order breaking exact ties. The gold readout follows the actual inspector sample. The white cursor marks camera station. Distances ahead or behind are measured along the route. Manual pinning pauses the flight and can intentionally inspect a past or off-screen point. PFAS paths and selected compounds are stored separately from nitrate/chloride paths.

## FL6A · Experimental concentration halos

Flight Studio can highlight detected sample points with a soft glow in the 3D viewport. Hue follows the point color. Halo width and opacity increase with the ordinal concentration class, with a midpoint strength for a single class. The slider scales the opacity of the entire overlay. Nondetects never emit a glow.

The radius is in display pixels and varies with viewing distance. Overlapping glows depend on sample density and perspective. They do not estimate concentrations between samples, physical dimensions, risk, or plume boundaries. Use the legend and inspector for concentrations and reporting limits.

## FL6D · Experimental chloride transect

Only the fixed-elevation QW2016 chloride demonstration is eligible. The field is independent of camera height. Its 400 × 82 cells sample the route centerline every 2 m from 0 to 798 m and every 0.5 m from −26 to 14.5 m NGVD29. This is display spacing. White rings on hover indicate contributing samples in view. Measured dots are projected from a ±25 m corridor and can differ from the centerline estimate.

Use interval midpoints and the highest detected result per interval, with 10 m single-linkage groups across the campaign. Use local distances of 83,100 and 111,195 m per degree of longitude and latitude. Require horizontal separation ≤150 m, station difference ≤100 m and vertical separation ≤3 m. Rank by horizontal distance squared plus 100 times elevation difference squared. Keep one closest measurement per group and up to four groups. Require three groups and stations on both sides. Average log(1 + chloride in µmol/L) with inverse squared anisotropic distance weights and invert with expm1. Preserve an exact hit after support checks. Nearest contributor distance is unscaled 3D distance. Contours at 500 and 1,000 µmol/L skip missing corners and ambiguous saddles.

FL6C grouped holdouts yielded mean absolute error of 158 µmol/L on 109 supported samples from eight groups. Adjacent-pair holdouts matched the original display bands on only 52% of 56 supported samples across two folds. Support is geometric, not a confidence guarantee. Estimates can miss hotspots or suggest false connections. These multi-date observations cannot establish plume boundaries or compliance.

### FL6D.1 · Display refinement

The field still uses the same 400 × 82 cells. Each supported cell has a 6 × 6 display texture. Color transitions use bilinear blending only within complete four-cell neighborhoods. Elsewhere the original cell color fades inward at the support boundary. Missing cells remain transparent. The opacity fade is a visual edge treatment, not a confidence score.

The 500 and 1,000 µmol/L lines connect crossings only across shared grid edges. Missing corners and ambiguous saddles break the lines. Short quadratic joins round the display within adjacent supported squares. These illustrative lines do not change estimates or add spatial precision. Hover readings use the original cells.

## FL7A · Experimental chloride curtain

The vertical section follows the centerline of the QW2016 fixed-elevation chloride demonstration. The 3D mesh uses the FL6D grid and FL6D.1 shading. Each supported cell spans 2 m along the route and 0.5 m vertically before the same 3× vertical exaggeration as the samples. Contours mark 500 and 1,000 µmol/L. Empty cells have no geometry. The curtain has no interpreted lateral thickness and cannot delineate a plume. Actual samples retain their positions on either side, so perspective can separate them from their projections on the transect.

In side view the map marker and white transect cursor represent route progress. The viewing camera is offset to the right and slightly behind that station. Camera distance, transparency and the independently controlled 2D layer do not change values or eligibility.

## FL6E · Nitrate interpolation validation

QW2016 nitrate had 268 unique intervals in the demonstration corridor, including 32 below 2 µmol/L. Applying the FL6D geometry and weights at projected stations after withholding entire 10 m groups supported 109 intervals in eight of 14 groups. With a test-only midpoint of 1 for nondetect inputs, display bands matched 83% but only one of seven supported measurements ≥100 µmol/L was recovered. Eleven more highs lacked holdout support. Removing adjacent nonoverlapping pairs supported 56 intervals in two folds and recovered zero of three highs. These are display thresholds. Depths within groups are correlated.

Using 0 or the reporting limit as sensitivity bounds, dropping nondetect inputs, or varying vertical weights did not improve high recovery. Nearest, local median and untransformed inverse distance recovered at most three of seven. Keep nitrate measurement-only in both displays. The 3D curtain shares the transect field.
