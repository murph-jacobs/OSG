# Cape Cod PFAS · P1 and P1.5

Feature branch only. Before release verify the original CSV, browser behavior,
the existing groundwater workspace and the Pages build. No workflow is required.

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
sample type together. Retain source coordinates and datums. No datum
conversion or spatial joining yet. Preserve depth separately from altitude.
Exclude OAQ, WGQ and WSQ from field results. Expect 131 QA rows and seven
field rows without PFAS. Ignore empty lines. Require 921 field samples,
569 identifiers, 50 compounds, 28,853 reported values and the complete
eight-compound panel. The results tuple stores value, remark, qualifier,
MDL and RL/MQL in that order. HFPO.DA displays as HFPO-DA.

## Historical screening reference

The shared module public/pfas/core.mjs records the two November 2023
HQ 0.1 example tables transcribed from supplied figures 16–19. No original
figure assets are included. Primary-source verification is outstanding.
The default is off. Only the tapwater comparison is offered for groundwater.
Soil values are view-only. No automatic comparison for river or lake water.
No current EPA or Massachusetts regulatory determination is implemented.

Compare the original numeric result before rounding. A detected result
strictly above the criterion is shaded. Preserve qualified detections and
display their flags. A less-than limit above the criterion is unresolved.
A missing result and an unavailable criterion have different states.
Counts are samples, not unique wells. Do not use for drinking water
compliance or to infer safety. Confirm flags against the source dictionary.

Regression example for MA-MIW 211 on 2022-09-19 at 76.32 ft below land
surface: PFOS 343 ng/L is above 4. HFPO-DA <4 is unresolved against 1.5.
At 106.38 ft PFOA 1.8 n is a qualified detection below 6.
