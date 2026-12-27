# Cape Cod PFAS · P1, P1.5 and P2

Use [USGS Cape Cod PFAS v2.0](https://doi.org/10.5066/P145WXTD).
The release metadata identifies CC0. Keep the raw file outside source control.
From the Cape Cod header select PFAS. The isolated workspace at pfas/ can
open CapeCodPFAS_2019_2024_ver_2_0.csv locally. No upload or persistence.
Switching datasets navigates away, so save any unsaved work first.
For a preloaded build, run from the root after restoring the existing demo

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

The comparison is opt-in for groundwater only. Soil is reference-only.
Compare the numeric result before rounding. A detected result strictly
above the RSL is shaded. A non-detect with a limit above the RSL is unresolved.
Counts above the results table are field samples. Markers group identical
display coordinates and take the first applicable legend class, with above
and unresolved first. Without screening use the highest detected result.
Select a marker to inspect the matching records, then a site name for chemistry.
These are screening comparisons, not compliance determinations.

## Release tests

The v2.0 source CSV SHA-256 is b38b79419b038d7f4c6c6d34e20a37d6e270b8beddea2dfe5ae225b63c0c9385.
After packaging and building, run node_modules/.bin/vite preview --base=/OSG/ --port 4298.
In another terminal run node checkpfas-ui.mjs with Chromium at /usr/bin/chromium.
Use SYSTEM_CA=1 node --use-system-ca --use-env-proxy checkpfas-ui.mjs on managed networks.
At HQ 0.1 expect 700 PFOS samples above 0.2 ng/L and 63 unresolved.
Before deploying confirm dist/pfas/samples.json exists. For a new checkout the
published snapshot is available at gh-pages:pfas/samples.json. Keep it out of main.
