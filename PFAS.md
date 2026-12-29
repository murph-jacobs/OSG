# Cape Cod PFAS · P1 through P3.3

[DT3A and DT3B · Vertical references](VERTICAL.md) cover the audit, positioning rules and regression checks. In underground views use **3D display → Vertical reference → NAVD88** to compare elevations across wells. PFAS defaults to local depth.

Use [USGS Cape Cod PFAS v2.0](https://doi.org/10.5066/P145WXTD).
The release metadata identifies CC0. Keep the raw file outside source control.
From the Cape Cod header select PFAS. The isolated workspace at pfas/ can
open CapeCodPFAS_2019_2024_ver_2_0.csv locally. No upload or persistence.
Switching datasets navigates away, so save any unsaved work first.
For the published demo follow [Developer setup](DEVELOPER_SETUP.md). For an independent rebuild from the original CSV, prepare the six nitrate/chloride exports and dependencies in a checkout without public/pfas/samples.json. Then run

```sh
node checkpfas.mjs
node scripts/package-pfas.mjs /path/to/CapeCodPFAS_2019_2024_ver_2_0.csv
npm run build:pages
```

Packaging refuses to overwrite public/pfas/samples.json. The snapshot contains
the public study data. Do not package private data. The validator checks
structure and counts, not provenance. Confirm the release and record its
hash before publishing. No pharmaceuticals or laboratory QA samples are
included in the sample browser.

## Data contract

Trim source whitespace. Keep site IDs as text. Use site, date, time and
sample type together. Retain source coordinates and datums. Map NAD83 as approximate WGS84. The three NAD27 rows use the two
coordinate pairs converted with the [NOAA CONUS grid](https://cdn.proj.org/us_noaa_conus.tif)
via pyproj hgridshift. Unknown NAD27 points are rejected. No spatial join. Preserve depth separately from altitude.
Exclude OAQ, WGQ and WSQ from field results. Expect 131 QA rows and seven
field rows without PFAS. Ignore empty lines. Require 921 field samples,
569 identifiers, 50 compounds, 28,853 reported values and the complete
eight-compound panel. The results tuple stores value, remark, qualifier,
MDL and RL/MQL in that order. HFPO.DA displays as HFPO-DA.

## EPA screening library

Only the [EPA regional screening tables](https://www.epa.gov/risk/regional-screening-levels-rsls-generic-tables)
supply criteria. This is a dated November 2024 snapshot, not a live feed.
Rebuild pfas/epa.json with python3 scripts/pfas-rsl.py using openpyxl.
Source workbook hashes and acid CAS mappings are pinned in that script.
HQ 0.1 and HQ 1 come from separate EPA workbooks. Convert tapwater µg/L
to ng/L and residential soil mg/kg to ng/g by multiplying by 1,000.
Thirteen compounds are mapped by parent acid, including PFTeDA (PFTetDA)
and PFuNDA (PFUDA). Other compounds have no comparison. Review chemical
form, exposure pathway and qualifiers before site decisions.

Groundwater defaults to the conservative HQ 0.1 tapwater scenario.
Analysis also offers HQ 1. Soil is reference-only. Surface water and
compounds lacking a threshold use concentration. RSLs are screening
comparisons only. They do not establish safety, compliance or health risk.

Group by transformed coordinates after applying year, medium, text and
depth filters. Count each screened compound once if any measured detection
strictly exceeds its RSL. Missing comparisons stay excluded. A non-detect
above the RSL is unresolved. The location priority is above, unresolved,
at or below among evaluated results, then no comparison. Magnitude is
the maximum detected result/RSL, with upper endpoints inclusive.
Concentration uses the peak detection of one compound. A category filter
selects entire locations, preserving their underlying samples.

The 3D view is a Cesium depth diagram at measured horizontal positions,
with land normalized to zero and vertical exaggeration applied to feet
converted to meters. Never read it as absolute elevation, terrain, a
screened interval or plume geometry. At each coordinate, repeated samples
at one depth share a symbol. 614 groundwater samples have depth (394
position/depth groups), 149 are 2D only. Center and zoom are shared.
Orbit is independent. Profiles show one date at a time. For the example,
Map → Explore 15 depths selects MA-MIW 211-M01 in September 2022.

## Release tests

Run node checkpfas.mjs and node checkpfas-depth.mjs with the packaged
sample file. The default 127 locations include 117 above and 10 unresolved.


The v2.0 source CSV SHA-256 is b38b79419b038d7f4c6c6d34e20a37d6e270b8beddea2dfe5ae225b63c0c9385.
After packaging and building, run node_modules/.bin/vite preview --base=/OSG/ --port 4298.
In another terminal run node checkpfas-ui.mjs with Chromium at /usr/bin/chromium.
Use SYSTEM_CA=1 node --use-system-ca --use-env-proxy checkpfas-ui.mjs on managed networks.
Sample-level check for PFOS at HQ 0.1: 700 above 0.2 ng/L and 63 unresolved.
Before deploying confirm dist/pfas/samples.json exists. For a new checkout the
published snapshot is available at gh-pages:pfas/samples.json. Keep it out of main.
