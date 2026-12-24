# Cape Cod v1.1 (April 2025)

Use Python 3.12 from the repository root. Place the three original files named in
[data/manifest.json](data/manifest.json) in data/raw/ without unpacking. Run

```sh
python3 -m venv .venv && .venv/bin/python -m pip install -r requirements.txt && .venv/bin/python scripts/build.py
```

The [USGS release](https://doi.org/10.5066/F7DN448N) was supplied by upload.
The [item record](https://www.sciencebase.gov/catalog/item/5a148f64e4b09fc93dcfd567?format=json)
returned HTTP 403. Direct URLs and original download dates remain unknown.
The diagram was reviewed inline. SHA-256 pins the uploaded bytes, independently
of publisher verification. When accessible, run `.venv/bin/python scripts/release.py`
to list attachments. Supply exact names as quoted arguments to cache them
and record a separate data/raw/publisher-inventory.json for comparison.

The build verifies all three hashes, loads 19 CSVs as text in cape.duckdb's
raw schema (UTF-8, Windows-1252 fallback for three method tables, empty
fields null), then runs [schema](scripts/schema.sql), [checks](scripts/checks.sql)
and a [CSV comparison](data/verified.csv) before replacing outputs.
The workbook and Queries archive's readme.txt.txt Access SQL informed the mapping.
The fixture transcribes the formatted CSV for a censored result, a surface
sample and paired well measurements. Raw and processed directories stay local.

## Reconciliation

* Expand scientific notation to integer strings. SampleNumber uniquely identifies
  each of 20,744 SamplingEventCodes rows. The formatted QW query has 19,030
  primary samples (including nine lowercase p) and 1,588 D field duplicates.
  field_sample preserves both. The separate raw.QRY_QAQCSamplesFormatted
  has 126 blanks and rinses (B, ER, R). Together they match all sample
  numbers, dates, types, sites and normalized events.
* Uppercase and trim SamplingEvent to reconcile CESS14, PHOS2000, PreTracer
  and QW2009 variations. QRY_SummarySamplingEvents has 106 unique campaigns.
  Counts and start/end years agree with sample dates, May 9 1978 to April 9 2018.
* SiteNetworkInfo.USGSSiteID is unique (1,905 records including a DI blank).
  SamplingEventCodes.USGSSiteID and WellWaterLevelData.SiteID are many-to-one
  to it. Water ID is unique (8,290 observations, June 1960 to May 2018).
  Depth to water is feet below land surface. Keep water observations separate
  to avoid multiplying chemistry rows.
* ProfileDepthInfo (536) and AnionAndNitrogenData (17,796) each have at
  most one row per SampleNumber. CodeVersion links many chemistry rows to
  11 unique AnionAndNitrogenAnalysisCodes rows. All checked foreign keys
  matched. Both depth endpoints agree with profile depths where present
  and site screen depths otherwise. Site IntervalType D means direct push.
* Primary results preserve formatted text and version-specific reporting
  limits in µmol/L. The source query marks raw values at or below the limit
  with <. These have a null concentration and exclusive upper_bound.
  Missing measurements produce no result. No detection limit is inferred.
  Check raw values against the published qualifier before analysis.

## Local outputs in data/processed/

* locations.geojson contains 1,735 primary site points keyed by site_id.
  Original NAD27 coordinates are packed DMS. Use NAD83 Massachusetts State
  Plane meters instead, choosing Mainland (EPSG:26986) for the Cape and
  transforming to WGS84 longitude, latitude with pyproj. Nearby samplers
  can share horizontal coordinates.
* screen_interval.json contains 2,224 distinct site/top/bottom combinations
  at 1,730 sites. Depths are feet below land. Elevation in meters equals
  (land altitude minus depth) × 0.3048. Heights retain NGVD29. Convert
  vertically to ellipsoid heights before absolute Cesium placement.
  43 primary samples lack complete depths (39 direct push, two wells,
  two surface samples). No interval is assigned to them.
* result.json contains primary history keyed by sample_id and analyte_id.
  Join via site_id and nullable interval_id. Sample 199502020000001 at
  OTIS STP WEIR is the only selected result lacking interval geometry.
* interval_history.json counts distinct sample dates per interval and
  analyte, including censored observations. The maximum is 56 days for
  either analyte. Dates are actual sampling dates, without interpolation.

| Analyte | First through last | Results | Below limit | Intervals | Multiple dates |
|---|---|---:|---:|---:|---:|
| Nitrate | 1994-11-29 through 2017-06-30 | 16,165 | 3,241 | 1,912 | 1,383 |
| Chloride | 1995-09-07 through 2017-06-30 | 15,723 | 56 | 1,883 | 1,378 |
* water_level.json contains 8,290 dated well readings. For each matched
  site, subtract signed depth to water from land altitude to obtain feet
  NGVD29. The inspector shows the latest dated reading in the selected
  period, using the highest source ID to resolve same-day ties.

## Cesium terrain

After scripts/build.py run `.venv/bin/python scripts/terrain.py` before
starting Vite. The script pins URLs and SHA-256 for the USGS 3DEP 1/3 arc
second n42w071 DEM (January 2023 object) and NOAA GEOID18 and eastern
VERTCON grids distributed by PROJ. Sources retrieved 2026-12-24 according
to the cloud clock. The DEM reflects modern topography across all years.
The 1280² bilinear crop spans 70.61–70.48° W and 41.55–41.73° N.
The outer 40 cells blend to a flat regional reference outside the study area.

Terrain heights use NAVD88 meters plus GEOID18 geoid undulation.
For surveys, add VERTCON's NGVD29-to-NAVD88 shift evaluated at NAD27
coordinates, then GEOID18. The resulting heights approximate ellipsoid
heights for visualization. Horizontal NAD83 realizations and WGS84 are
treated as coincident at map resolution. Historical survey elevations
can differ from the DEM. Preserve the measured geometry at these locations.
Both terrain and features scale around −28.4 m ellipsoidal height, near
local sea level. Use 1× for physical proportions. Lines indicate well
paths from recorded land surface to screen top. Widths and midpoint dots
are symbolic. Water markers can represent different measurement dates.
