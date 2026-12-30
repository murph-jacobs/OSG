# UX10B.2 · Vertical datum reconciliation

**Release update.** UX10B.3 supersedes the trial decision below. See [current calibration](VERTICAL.md) for the deployed method.

**Decision.** Adopt NOAA VERTCON 3.0 as the target for a coordinated migration. Keep the production calibration and pinned demo intact pending release review. The [nine-well preview](SURFACE_QUALIFICATION.md) can use ft NGVD 29 in 2D. Hold 3D groundwater overlay until the migration is verified. This investigation uses source 5bae192.

## Conversion evidence

For each of the 501 application calibration coordinates, request [NOAA NCAT](https://geodesy.noaa.gov/api/ncat/llh?lat=41.64&lon=-70.544&inDatum=NAD83(2011)&outDatum=NAD83(2011)&inVertDatum=NGVD29&outVertDatum=NAVD88&orthoHt=10) at 10 m NGVD 29 and subtract 10 m from the NAVD 88 result. Verify VERTCON 3.0 and retain the millimeter-rounded shift and published uncertainty. Treat horizontal positions as NAD83(2011) for lookup only. This approximation does not upgrade coordinate accuracy. NOAA uncertainties at these points span 0.018–0.046 m. Never apply a blanket 8 cm adjustment.

* **Cape Cod, 27 September 1995.** At all 71 [USGS](PUBLIC_DATA_AUDIT.md) visits the shifts range from −0.344 to −0.338 m. Converted heads agree with paired parameter 62611 within 0.0025 m. Agreement verifies consistency at reported precision. It cannot establish field accuracy or independent survey control. Prefer the paired NAVD 88 head directly when available.
* **Quashnet, 28 March 2023.** Reproject [survey](https://doi.org/10.5066/P1MZH3RJ) NAD27 Massachusetts Mainland US survey feet through the CONUS horizontal grid before lookup. At 70 coordinate pairs for 86 wells, shifts range from −0.337 to −0.333 m. These are derived elevations without a paired NAVD 88 check. Preserve source elevations and nested observations. No PFAS surface is inferred.

## Isolated application trial

Keep the [existing vertical logic](VERTICAL.md), GEOID18 and terrain fixed. Replace the cached shift per coordinate and recompute Cesium offsets as shift plus geoid for 1,733 of 1,735 Cape locations. The two locations outside the calibration grid (413810070322501 and 413821070324503) have no displayed intervals. They retained their legacy offsets in the trial. Generate new offsets for both before any release.

| Trial metric | Nitrate/chloride | PFAS groundwater |
|---|---:|---:|
| Plotted before and after | 2,224 intervals | 614 samples |
| Lowered under new calibration | 2,224 | 611 |
| Downward movement | 6.20–8.57 cm | 7.05–7.61 cm |
| Any review flag, before → after | 231 → 232 | 57 → 57 |
| Land differs from terrain by over 1 m | 3 → 4 | 17 → 19 |

All resolved heights retained depth below land and interval thickness. Three DEM-derived PFAS estimates stayed fixed. The 149 excluded groundwater rows remain excluded. Geoid, source, local closure and terrain were preserved. The terrain raster and PFAS sample file were byte-identical. At 5× vertical scale the largest shift corresponds to about 0.43 scene meters. Visual alignment with terrain can change even though relative well geometry is preserved.

FSW 251-0070 (60–70 ft) crosses the review threshold from −0.978 to −1.0505 m land minus DEM. PFAS IDs 413814070304218 and 413814070304219 also cross, but both already carry a −0.5 ft closure discrepancy. Keep all warnings. A terrain mismatch alone does not establish survey error.

## Migration requirements

Maintain source NGVD 29, apply the coordinate shift once for NAVD 88, then add GEOID18 once for ellipsoid positioning. Leave existing NAVD 88 and DEM heights unshifted. Generate offline assets together, including the calibration table, terrain offsets, setup hashes and pinned release. Validate local depth and elevation modes, saved cameras, cutaways, exports and both datasets against a clean install before publishing. Avoid runtime NOAA requests.

## Regression scope

The isolated Pages build passed checkvertical.mjs, checkpfas-depth.mjs and Chromium tests checkperspectives.mjs, checkvertical-ui.mjs and checknavigation.mjs. Tests covered both datasets in Surface, Overview, Oblique, Underground and Split, plus PFAS depth and elevation labels, scale, reset, pan, orbit and zoom. These checks do not certify every saved view, section or export. Nitrate/chloride analytical results and input interval files also matched the baseline byte for byte.

A development reload interrupted the first baseline perspective run. A clean baseline Pages build passed the full perspective rerun. Local imagery in the nitrate/chloride Surface screenshots was sparse in both builds, including a longer candidate check. Wells and terrain readouts appeared, but full imagery coverage remains unverified.
