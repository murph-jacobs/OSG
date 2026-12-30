# Cape Cod vertical references · DT3A and DT3B

Depth answers how far a sample lies below local land. NAVD88 elevation lets you compare heights across wells on sloping ground. Two samples at the same depth can have different elevations.

## Try it

In PFAS groundwater, open **Map → Explore 15 depths** at MA-MIW 211. Open **3D display → Vertical reference** and choose **NAVD88**. Expand the elevation details in the sample inspector to check the source, terrain comparison and any review flags. Switch back to local depth to put each well's land at zero. The flat reference plane is hidden in the aligned view.

In Nitrate / Chloride, select a well in 3D and choose NAVD88 in the display controls. The ruler changes while the existing elevation-based geometry stays in place. Changing units or vertical exaggeration leaves measurements unchanged. The Surface view still shows surface locations. [DT4](TERRAIN.md) combines LiDAR and aligned samples in X-ray and Cutaway. Report depth profiles and screening rules are unchanged.

## DT3A · Source audit

[USGS Cape Cod PFAS v2.0](https://doi.org/10.5066/P145WXTD) has 921 samples. The 158 surface water samples are outside this groundwater analysis. Counts below are records, including repeated sampling.

| Groundwater records | Position rule |
|---:|---|
| 588 | Convert explicitly tagged NGVD29 sample midpoint elevations. |
| 23 | Midpoint datum missing. Calculate from independently tagged NGVD29 land altitude minus depth. Preserve the untagged midpoint. |
| 3 | Estimate from the local terrain model minus land depth. |
| 149 | Omit from the land profile. Depth in cm below a lakebed or riverbed needs a bed elevation. |

Of the 611 records with both altitudes, 22 differ by more than 0.1 ft when adding depth to the supplied midpoint and comparing to land. The largest difference is 10.08 ft. This is an arithmetic check only, especially for untagged midpoints. Retain each tagged altitude independently. Do not force agreement.

For 2,224 nitrate/chloride screens, use NGVD29 top and bottom and infer land from screen top plus depth to top. Compare with the [2021 USGS terrain](TERRAIN.md) at the sampling coordinate.

| Comparison | Median absolute difference | Maximum | Over 1 m | Mapped water | Any review flag |
|---|---:|---:|---:|---:|---:|
| PFAS reported land vs terrain (611) | 0.129 m | 6.636 m | 19 | 18 | 57 |
| Nitrate/chloride inferred land vs terrain (2,224) | 0.105 m | 4.045 m | 4 | 228 | 232 |

Exclude terrain-derived land from independent comparisons. Review flags may overlap. The 1 m and 0.1 ft thresholds are demo checks, not accuracy claims. Shorelines, generalized polygons, historical land changes and coordinate precision can affect comparisons. Review flagged observations before interpreting relationships to a continuous terrain surface.

## DT3B · Positioning

The display uses 0.3048 m per foot. The [pinned NOAA NCAT VERTCON 3.0 shifts](scripts/vertcon3.json) cover 501 inspector coordinates and two additional terrain locations. Add the location-specific shift once to NGVD 29 heights. Keep native NAVD 88 and terrain estimates unchanged. Add GEOID18 undulation at the NAD83 position for approximate ellipsoid height in Cesium. Agreement with Cesium screen offsets within 0.000011 m tests computation only. No survey-grade realization or epoch adjustment is implied.

The terrain estimate uses bilinear interpolation between pixel centers in the shipped relief raster. Suppress terrain fallback at mapped water, near raster edges and outside coverage. Unknown coordinates need a new calibration. Exaggeration scales the rendered vertical distance from a common −28.4 m ellipsoid pivot. It never scales source measurements.

## UX10B.3 calibration

For each key (longitude, latitude to nine decimals), query [NCAT](https://geodesy.noaa.gov/api/ncat/llh?lat=41.64&lon=-70.544&inDatum=NAD83(2011)&outDatum=NAD83(2011)&inVertDatum=NGVD29&outVertDatum=NAVD88&orthoHt=10) using the site coordinates. NAD83(2011) approximates the horizontal realization. Check the source, destination and VERTCON version, subtract 10 m from destOrthoht and round to 0.001 m. Preserve published uncertainty during review. The [trial](DATUM_RECONCILIATION.md) explains the accuracy limits. Rebuild both caches together. The versioned terrain-vertcon3.json keeps old app bundles paired with their previous offsets. FSW 251-0070 now warrants terrain review. The two additional PFAS terrain discrepancies already carried closure warnings.

## Verification and regeneration

Normal builds use committed calibration files. No Python, external grid service or raw CSV is required to view the app. After demo setup, run with Node 24 and the Pages preview running at the example address.

```sh
node scripts/setup-demo.mjs --check
node checkvertical.mjs
node checkpfas-depth.mjs
OSG_URL=http://localhost:4521/OSG/ node checkvertical-ui.mjs
OSG_URL=http://localhost:4521/OSG/ node check3.mjs
```

For maintainers only, rebuild vertical-grid.json using Python with GDAL, NumPy, pyproj and curl. The script checks pinned NOAA grid digests from cdn.proj.org. Rebuild vertical-closure.json with the original USGS version 2.0 CSV from the DOI above. It stores matching land references separately because the app export lacks that field. Keep raw inputs outside version control.

```sh
python3 scripts/vertical.py
python3 scripts/land-check.py /path/to/CapeCodPFAS_2019_2024_ver_2_0.csv
node checkvertical.mjs
```
