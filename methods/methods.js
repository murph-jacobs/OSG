import "@fontsource-variable/inter";
import "./style.css";
import { hazardIndex } from "../pfas/hazard.mjs";
const $ = (s) => document.querySelector(s);
const src = "https://github.com/murph-jacobs/OSG/blob/dac1bce/";
const book = [];
const link = (name, url) => '<a href="' + url + '">' + name + " ↗</a>";
const ref = (name, file) => link(name, src + file);
function chapter(id, group, title, lead, body, note, refs) {
  const n = String(book.length + 1).padStart(2, "0");
  book.push({ id, title, n, group });
  $("#chapters").insertAdjacentHTML(
    "beforeend",
    `<article id="${id}"><div class="tag">${n} &nbsp; / &nbsp; ${group}</div><h2>${title}</h2><p class="lead">${lead}</p>${body}<div class="note">${note}</div><div class="refs">${refs.join(" &nbsp; · &nbsp; ")}</div></article>`,
  );
}
const sub = (title, body) => "<h3>" + title + "</h3><p>" + body + "</p>";
const eq = (t) => '<div class="eq">' + t + "</div>";
function table(data) {
  return (
    "<table>" +
    data
      .split("\n")
      .map(
        (row, i) =>
          "<tr>" +
          row
            .split("|")
            .map((x) =>
              i ? "<td>" + x + "</td>" : '<th scope="col">' + x + "</th>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table>"
  );
}
const science = ref("Scientific record", "SCIENTIFIC_METHODS.md");
const usgs = link("USGS v1.1", "https://doi.org/10.5066/F7DN448N");
const pfas = link("USGS PFAS v2", "https://doi.org/10.5066/P145WXTD");
chapter(
  "overview",
  "Start here",
  "What comes with the data?",
  "With locations, samples and laboratory results, a team can find a well and see what was measured. Drawing a surface between wells requires another decision. Which wells describe the same conditions?",
  table(`Evidence|What you can show|What a reviewer should ask
Observed|A PFOS result, nitrate interval or dated head reading.|Which sample, medium, units, date and reference?
Calculated|A maximum, detection frequency, trend or screening index.|Which records counted? What happened to limits and duplicates?
Modeled|An estimated concentration or water elevation between observations.|Which inputs qualify? How often did the model miss high values?`) +
    sub(
      "A two-minute demonstration",
      "Open the nitrate/chloride map and inspect one interval. Compare its date and depth with the maximum at that coordinate. Turn on groundwater contours. Change the chemistry year and watch the lines stay fixed. They represent a separate survey from 27 September 1995.",
    ) +
    sub(
      "A second question for the team",
      "In PFAS, select a groundwater sample and expand the Hazard Index details. A result can straddle the benchmark because the laboratory could only report an upper bound. Ask what additional measurement would resolve that uncertainty.",
    ) +
    sub(
      "Read the evidence labels",
      "Experimental describes the maturity of a method. Unsupported means a check failed or information was missing. Neither label describes the amount of contamination. Throughout this manual, SME means subject matter expert.",
    ),
  "<b>For a project briefing</b>SiteLens can display traceable observations, run documented calculations and show qualified estimates. The organization still owns the decisions about data quality, applicable criteria and responsible use.",
  [
    link("Open nitrate / chloride", "../app.html"),
    link("Open PFAS", "../pfas/"),
    link("User Guide", "../docs/"),
    ref("Product vision", "PRODUCT_VISION.md"),
  ],
);
const requirements = [
  "Locations + CRS",
  "Samples + chemistry",
  "Dates + limits",
  "Depth + reference",
  "Surveyed heights",
  "Qualified heads",
  "Approved criteria",
  "Spatial validation",
  "Boring logs",
];
const matrix = [
  ["2D site map", "0", "Both · check coordinate transformation"],
  ["Results, peaks and cards", "012", "Both · group by the right identifier"],
  ["Depth profiles and Split", "0123", "Both · separate depth references"],
  [
    "Aligned 3D and sections",
    "01234",
    "Both · qualify conversions and offsets",
  ],
  ["Concentration flights", "01234", "Both · replace campaign and route rules"],
  [
    "Saved views and paths",
    "0",
    "Both · require stable IDs and browser storage",
  ],
  ["Trend screening", "0123", "Nitrate / chloride · test history length"],
  ["Quick Plume", "01237", "Nitrate / chloride · review year and support"],
  ["Tap water comparison", "0126", "PFAS · match chemical and pathway"],
  ["Mixture screen", "0126", "PFAS · require four results in one sample"],
  [
    "Figures and reports",
    "0126",
    "PFAS screening outputs · review scope and QA",
  ],
  ["Groundwater surface", "0457", "1995 only · review well construction"],
  ["Interpolated curtain", "012347", "QW2016 chloride only · experimental"],
  ["Logged materials", "0348", "Both · depth intervals at reviewed borings"],
  ["Aquifer solids", "03478", "Future · requires interpreted correlations"],
];
chapter(
  "matrix",
  "Start here",
  "Data-to-capability matrix",
  "Select the information you have. This planning aid lists prerequisites for the workflows described here. It cannot validate your files or approve a model.",
  '<div class="web" id="checks">' +
    requirements
      .map(
        (x, i) =>
          '<label><input type="checkbox" ' +
          (i < 3 ? "checked" : "") +
          ' value="' +
          i +
          '">' +
          x +
          "</label>",
      )
      .join("") +
    '</div><p id="count" aria-live="polite" class="web"></p>' +
    '<div id="matrixTable"></div><div class="printonly">' +
    table(
      "Workflow|Input keys|Scope and extra work\n" +
        matrix
          .map(([a, b, c]) =>
            [
              a,
              b
                .split("")
                .map(Number)
                .map((x) => x + 1)
                .join(", "),
              c,
            ].join("|"),
          )
          .join("\n"),
    ) +
    "<p>" +
    requirements.map((x, i) => i + 1 + " " + x).join(" · ") +
    "</p></div>",
  "<b>Before estimating effort</b>CRS means coordinate reference system. Every workflow needs a project adapter and QA. “Inputs present” only describes your selections. Current demo code has fixed schemas, geographic bounds and campaign rules. A raw database connection alone cannot enable these features.",
  [
    ref("Architecture", "ARCHITECTURE.md"),
    ref("Developer guide", "DEVELOPER_GUIDE.md"),
  ],
);
chapter(
  "inventory",
  "Data foundations",
  "Two releases, different units",
  "A site identifier, coordinate, interval, event and chemical result each count something different. Keep identifiers as text so leading zeros survive.",
  table(`Snapshot|Nitrate / chloride|PFAS
Source|USGS v1.1 · campaigns 1978–2018|USGS v2 · 2019–2024
Inventory|1,735 location features · 2,224 intervals · 31,888 results|569 identifiers · 921 samples · 28,853 reported values
Scope|Two analytes in µmol/L · 8,290 separate water-level rows|50 compounds in ng/L · 763 groundwater and 158 lake or river samples
Study keys|Site → interval → sample → analyte and event|Source row → site, medium, date, time, depth and compound tuple`) +
    sub(
      "Follow the nitrate and chloride trail",
      "The ingestion workflow verifies three supplied archives, loads 19 CSVs as text into DuckDB, normalizes relationships and runs SQL checks before export. Primary samples support exploration. Preserve duplicates, blanks and rinses separately for quality review. Archive hashes establish file identity. Original attachment retrieval was unresolved at ingestion.",
    ) +
    sub(
      "Follow the PFAS trail",
      "The separate importer checks the release structure and counts. Each reported tuple carries value, remark, flags, method detection limit and reporting or quantitation limit. Preserve row identity even when coordinates and dates match. HFPO.DA appears as HFPO-DA. A missing compound record supplies no denominator.",
    ) +
    sub(
      "Repeat the snapshot check",
      "Run node scripts/setup-demo.mjs --check from a restored checkout. Reconcile counts by medium and event before comparing maps. Inventory totals include records outside any one view.",
    ),
  "<b>Unit control</b>Do not compare the two color scales numerically. Converting a molar concentration to a mass concentration requires the chemical species, molecular weight and reporting basis, including nitrate as nitrogen versus nitrate ion.",
  [
    usgs,
    pfas,
    ref("Ingestion", "INGESTION.md"),
    ref("PFAS packaging", "PFAS.md"),
  ],
);
chapter(
  "qualifiers",
  "Data foundations",
  "Read the laboratory record",
  "A nondetect answers a different question from a missing result. Retain the original laboratory text alongside every interpreted field.",
  table(`Record|Representation|Review action
Detected|Numeric concentration and original flags|Keep estimated or flagged values identifiable.
Reported &lt; 2|Null detection, upper bound 2|Use the reported bound when testing a comparison.
No result|No eligible analyte record|Exclude from tested results and report the gap.
Missing RL|Retain an empty reporting limit|Keep the separate method detection limit (MDL) and reported bound.
Duplicate|Separate source row|Check precision, collection time and sample purpose.`) +
    sub(
      "Why the separation matters",
      "Of 21,017 PFAS nondetects, 3,731 have a reporting or method quantitation limit (RL/MQL) numerically different from the reported bound. Another 936 lack RL/MQL. A dash is unavailable information. Neither snapshot supplies uppercase J or U. Lowercase u is a separate flag. The PFAS mixture parser accepts the source m, n, u and d flags and rejects unsupported schemes.",
    ) +
    sub(
      "A real duplicate pair",
      "At site 413809070304701 on 3 March 2022, the 08:40 and 08:41 PFOS records were 2,320 and 2,200 ng/L. The relative percent difference was 5.31%. This supports agreement at that event. Persistence requires later comparable samples.",
    ) +
    eq("RPD = 100 × |A − B| / ((A + B) / 2) &nbsp; for positive detections"),
  "<b>At another laboratory</b>Have the chemist approve a method-specific dictionary for J, U, combinations and rejected values. Record the rule version. Quarantine unknown codes and check zero denominators before calculating precision.",
  [
    ref("PFAS investigation", "PFAS_INVESTIGATION.md"),
    ref("Tuple validation", "pfas/hazard.mjs"),
    science,
  ],
);
chapter(
  "vertical",
  "Data foundations",
  "Where a sample belongs",
  "Depth begins at a local surface. Elevation begins at a shared datum. A ten-foot sample on a hill may sit above a shallow sample beside a stream.",
  eq(
    "Elevation in m NAVD88 = 0.3048 × elevation in ft NGVD29 + local shift in m",
  ) +
    sub(
      "Place the nitrate and chloride interval",
      "Start with the surveyed or reported reference and interval endpoints. A midpoint represents the interval on a section. Check land elevation against screen top plus top depth. Use the location-specific NOAA VERTCON 3.0 shift once. Never shift a native NAVD88 elevation again. Cesium adds GEOID18 undulation for approximate ellipsoid height. Vertical exaggeration changes apparent slopes.",
    ) +
    table(`PFAS groundwater|How the vertical reference is handled
588 records|Explicit NGVD29 midpoint converted to NAVD88.
23 records|Untagged midpoint retained. Use tagged land elevation minus depth.
3 records|Local terrain estimate minus depth, flagged as estimated.
149 records|Centimeters below waterbody bottom. Keep chemistry, omit from land profiles until bed elevation is known.`) +
    sub(
      "Resolve an apparent gap",
      "In the three PFAS report areas, 50 samples at 32 of 71 coordinates use the waterbody reference. This explains why a map can be more populated than a depth profile. For 611 network records with two altitudes, 22 closure differences exceeded 0.1 ft. Check field notes before correcting anything.",
    ),
  "<b>New site check</b>Rebuild the coordinate-specific calibration. The 501 inspector positions and two extra terrain locations are local. Preserve CRS realization, epoch, transformation version and accuracy. Compare a surveyed control point in each datum.",
  [
    ref("Positioning audit", "VERTICAL.md"),
    ref("Implementation", "vertical.ts"),
    link("NOAA NCAT", "https://www.ngs.noaa.gov/NCAT/"),
  ],
);
chapter(
  "maps",
  "Data foundations",
  "Maps, sections and geology",
  "A point in plan view can summarize many depths. A line through a cross section can collect samples from either side of the path.",
  sub(
    "Reproduce a map selection",
    "For nitrate and chloride, filter by analyte, inclusive time window, result status and concentration. Numeric bounds apply to detections. Minimum counts use matching records before peak aggregation. Spatial and well selections precede grouping. In 2D inspect the peak at the coordinate. In 3D compare the peak of each qualifying interval with the same display breaks. A hidden deep interval may explain the difference.",
  ) +
    sub(
      "Read a section",
      "Project each eligible location onto the route. Station measures distance along it and offset measures lateral separation. Read the corridor width, sample date, interval and vertical axis before comparing points. PFAS depth groups can include different site IDs. Paired elevations need compatible references. Vertical guide lines alone cannot establish casing, screen length or hydraulic connection.",
    ) +
    sub(
      "Separate ground, water and rock",
      "The 2021 USGS 3DEP bare-earth terrain uses a resampled grid at about 4.5 m spacing. Five-meter topographic contours cross between grid centers. Terrain is modern, even over a 1995 survey. Water surfaces provide no bottom depth. Overlay mapping, imagery and the cutaway are visual context.",
    ) +
    sub(
      "Compare boring logs",
      "Use Geology → Compare borings in 3D. Compare the logged intervals at 250 ft and 280 ft. The missing eastern description at 280 ft is a gap. Elevation mode uses each boring’s estimated ground level. A lithologic match across borings still needs stratigraphic review.",
    ),
  "<b>Record the view</b>Save the dataset, filters, layers, camera and reference with a dated export. Saved Views and flight paths are local conveniences. Preserve a separate snapshot and method version to reproduce the result.",
  [
    ref("Terrain sources", "TERRAIN.md"),
    ref("Boring provenance", "GEOLOGY.md"),
    ref("Section projection", "sectionData.ts"),
  ],
);
chapter(
  "trends",
  "Calculated · Nitrate and chloride",
  "Is the trend test informative?",
  "Only 379 of 2,211 nitrate interval histories in the full-band check reached a statistical test. A network map can hide how many histories were excluded.",
  table(`All vertical bands|Nitrate|Chloride
Insufficient history|1,441|1,457
Indeterminate|391|42
Decreasing|193|82
No significant trend|184|571
Increasing|2|59`) +
    sub(
      "Who enters the test?",
      "Use the full primary groundwater history within the selected vertical band for one analyte, types W, M, C and D. Require at least eight distinct dates and 730 elapsed days. Any nondetect in an otherwise eligible series makes it indeterminate. Take medians of same-day detections. The current map year does not define this history.",
    ) +
    eq(
      "S = Σ sign(Cⱼ − Cᵢ) for all later dates j &gt; i<br>Sen slope = median of (Cⱼ − Cᵢ) / elapsed years",
    ) +
    sub(
      "Read the classification",
      "The Mann–Kendall routine counts exact permutations with ties and sums both tails at least as extreme as |S|. Benjamini–Hochberg adjusts across the tested network. At adjusted p ≤ 0.05, the sign determines direction. Constant series have p = 1, zero slope and undefined tau. Slopes use 365.2425 days per year and µmol/L per year. Changing the band can change the adjustment.",
    ),
  "<b>Interpret cautiously</b>Check seasonality, serial dependence, monitoring changes and excluded low concentrations. A nonsignificant series may simply lack power. The SciPy comparison checks implementation under the assumed test conditions.",
  [
    ref("Trend engine", "trends.ts"),
    ref("Independent arithmetic", "scripts/validate_trends.py"),
    science,
  ],
);
chapter(
  "screen",
  "Calculated · PFAS",
  "Single-compound screening",
  "SiteLens compares a groundwater result with a dated EPA tap water Regional Screening Level (RSL). A screening ratio tells a reviewer where to look next.",
  eq("Screening ratio = detected concentration / selected RSL") +
    sub(
      "Choose a comparable value",
      "The November 2024 library maps 13 compounds by parent acid and CAS number. Check chemical form and exposure pathway. Groundwater defaults to hazard quotient (HQ) 0.1. HQ 1 uses a separate workbook. Multiply tap water µg/L by 1,000 for ng/L. Soil values are reference-only. Lake and river concentrations have no tap water comparison here.",
    ) +
    table(`PFOS example · HQ 0.1|Result|Reason
0.4 ng/L detected|Above|0.4 / 0.2 = 2 times the level
0.2 ng/L detected|At or below|Equality is included
&lt;0.3 ng/L|Unresolved|The upper bound exceeds 0.2
&lt;0.1 ng/L|At or below|The bound clears the comparison
Missing criterion|Not screened|No eligible comparison`) +
    sub(
      "Why symbols differ",
      "At a grouped location, confirmed above takes priority over unresolved, then at or below, then no comparison. Count a compound once when any eligible detection exceeds its criterion. Magnitude uses the maximum detection-to-level ratio. An individual concentration symbol uses that analyte’s concentration bands instead.",
    ),
  "<b>Keep the decision dated</b>The embedded table does not update automatically. Verify the applicable jurisdiction, matrix, version, units and exposure assumptions before adapting it. A ratio of two does not mean twice the health risk.",
  [
    link(
      "EPA tables",
      "https://www.epa.gov/risk/regional-screening-levels-rsls-generic-tables",
    ),
    ref("Criteria", "pfas/epa.json"),
    ref("Workbook mapping", "scripts/pfas-rsl.py"),
  ],
);
chapter(
  "mixture",
  "Calculated · PFAS",
  "Four compounds, one sample",
  "The Hazard Index (HI) card applies a fixed EPA 2024 formula to one groundwater sample. Each term is a concentration in ng/L divided by its reference concentration in ng/L.",
  eq("HI = PFHxS / 10 + PFNA / 10 + HFPO-DA / 10 + PFBS / 2,000") +
    sub(
      "Try the censoring calculation",
      "Start with PFHxS at 4 ng/L, PFNA below 3, HFPO-DA below 2 and PFBS below 400. The detection contributes 0.4. The three bounds add less than 0.7. The possible sum runs from 0.4 to below 1.1, so the comparison is unresolved.",
    ) +
    '<div class="web tool"><label>Example <select id="example"><option>Original bounds</option><option>Lower PFBS bound to 100</option><option>Increase PFHxS to 12</option><option>Remove PFNA result</option></select></label><output id="hi" aria-live="polite"></output></div>' +
    sub(
      "Compare before rounding",
      "Sum detections for the lower value. Add reported nondetect bounds for the exclusive upper value. Lower above 1 gives above. Upper at or below 1 gives at or below. Remaining complete cases are unresolved. Missing components or incompatible units make the screen unavailable. Display shares use detections only. Grouped symbols prioritize above, unresolved, at or below, then unavailable. No PFOA, PFOS or separate sample can fill a missing term.",
    ) +
    table(`Independent arithmetic check|Samples
Above 1 / unresolved / at or below|632 / 66 / 65
Groundwater evaluated|763
Lake and river excluded|158`),
  "<b>Regulatory boundary</b>This historical screen omits public water system averaging and compliance procedures. Even one detection can drive the result. EPA published a rescission proposal (2026-10085). Confirm current rule status and applicability before any decision.",
  [
    ref("Decimal engine", "pfas/hazard.mjs"),
    ref("Rational check", "scripts/check-hazard.py"),
    link(
      "40 CFR 141.61",
      "https://www.ecfr.gov/current/title-40/section-141.61",
    ),
    link("Proposal", "https://www.federalregister.gov/d/2026-10085"),
  ],
);
chapter(
  "reports",
  "Calculated · PFAS",
  "Reconcile a figure and report",
  "Figure Studio answers a selection question. Report Studio can summarize many dates and depths at those same coordinates. Start by identifying the denominator.",
  sub(
    "Which sample appears on a sheet?",
    "Group filtered records by corrected coordinate. Within the requested period select the target interval, then its latest eligible event. Range uses the shallowest eligible depth. Nearest uses absolute depth difference. Resolve ties by date, time and ascending site ID. Check per-location overrides and the QA CSV for omitted records.",
  ) +
    sub(
      "Which pairs are comparable?",
      "A historical comparison needs an earlier date at the same site ID and depth. Annual uses the most recent eligible sample from an earlier year. Vertical pairs use different depths on one day. Unknown depth cannot support a pair. Review the reported flags, units and limits on each result.",
    ) +
    eq(
      "Detection frequency = detections / (detections + reported nondetects)",
    ) +
    sub(
      "Count the right population",
      "Use eligible groundwater rows across dates and depths. Detection frequency includes unresolved nondetects. Medians use detections alone. An area matrix counts coordinates with a confirmed exceedance over those with a detection or resolved nondetect for that compound. A coordinate with only unresolved results drops out. The executive summary can include every sampled location.",
    ) +
    sub(
      "Example",
      "With three detected samples and two reported nondetects, frequency is 60%. If all five come from one coordinate, the area still has one location. Deduplicate overlapping areas for totals. A paired exceedance needs the same source record.",
    ),
  "<b>Before release</b>Export selection QA, reconcile a peak and its source row, verify dates and review prepared narrative separately from analyst edits. A western-to-eastern depth profile orders sites without estimating values between them.",
  [
    ref("Worked area study", "PFAS_INVESTIGATION.md"),
    science,
    link("Reporting tools", "../pfas/#report"),
  ],
);
chapter(
  "water",
  "Modeled · Historical groundwater",
  "Which wells belong together?",
  "The nitrate/chloride workspace displays one hydraulic survey from 27 September 1995. Its contour layer stays fixed as you filter chemistry.",
  sub(
    "From 71 visits to nine candidates",
    "Reconcile USGS ID, visit, static status, datum and land elevation minus depth. Nine intervals span the measured head, have an unconfined code and land altitude accuracy metadata of 0.10 ft or better. All share code 112OTSH. Sample intervals serve as screen proxies pending construction confirmation. Seven review wells carry 0.5 ft altitude metadata. Another 13 were sensitivity candidates and 42 held out of consideration.",
  ) +
    '<div class="survey"><svg id="tin" viewBox="0 0 360 225" role="img" aria-label="North-up plan of the nine survey wells with supported triangles filled and excluded triangles dashed"></svg><div><h3>1995 survey · north up</h3><p>Labels give well number and head in feet NGVD29. Eight filled triangles pass the trial edge rule. Dashed outlines show the three excluded faces. Coordinates use Massachusetts Mainland meters (EPSG 26986).</p><label class="web">Inspect well <select id="well"></select></label><output id="head" class="web"></output></div></div>' +
    sub(
      "Trace a contour",
      "Delaunay triangles connect nearby survey points. For an edge with unequal heads A and B, level L crosses at fraction (L − A) / (B − A) from A. Connect crossings within each accepted face. Omit triangles with any edge over 500 m. In 3D the same fractions follow datum-adjusted edges. Read the original heads in feet NGVD29.",
    ),
  "<b>What the gaps mean</b>The trial rule limits long connections. It does not establish hydraulic continuity. These historical lines alone cannot establish present-day flow, aquifer boundaries or contaminant transport.",
  [
    ref("Well decisions", "WELL_QUALIFICATION.md"),
    ref("Survey values", "head1995.json"),
    ref("Contour code", "groundwater.ts"),
  ],
);
chapter(
  "comparison",
  "Validation · Groundwater",
  "More wells or better support?",
  "The 16-well fit sometimes predicted held-out heads more closely. The project retained nine because the additional evidence was weaker and the coverage gain small.",
  table(`Exclusion radius|Shared targets|9 wells · MAE (ft)|16 wells · MAE (ft)
0 m|4|0.0466|0.0295
100 m|4|0.1093|0.0578
150 m|4|0.1124|0.0917
200 m|3|0.1272|0.1241
250 m|2|0.1272|0.1272
300 m|2|0.0963|0.0969`) +
    sub(
      "Read the comparison",
      "Refit after removing observations within the radius of each primary target. Compare mean absolute error (MAE) only where both refitted hulls include the target. At 300 m just two shared targets remain. The extra seven wells add 3.6% area and leave the eastern triangle unchanged. The small test set cannot rank regional performance or validate the 500 m rule.",
    ) +
    sub(
      "Why PFAS has no matching layer",
      "The separate Quashnet survey on 28 March 2023 supplied 86 heads and 26 stages. Four primary wells formed no triangle meeting the 500 m edge rule. Adding nine sensitivity wells reached 14 of 127 mapped PFAS groundwater coordinates. An 11-well shallow trial reached nine. Adding all 26 stages to that trial reached 51. These approximate overlaps come from a local registration and depend on the edge limit.",
    ) +
    sub(
      "Decision",
      "A stage records surface water. Adding it as a groundwater constraint requires evidence of connected conditions and compatible timing. The broader geometry alone cannot justify a PFAS surface.",
    ),
  "<b>Evidence status</b>The 1995 tests and Quashnet comparisons are internal historical studies. The Quashnet counts summarize the archived UX10E trial. A new hydraulic model needs verified construction, reference points, aquifer assignments and a separate validation event.",
  [
    ref("1995 tests", "SURFACE_QUALIFICATION.md"),
    ref("Model design", "GROUNDWATER_MODEL.md"),
    link("Quashnet USGS", "https://doi.org/10.5066/P1MZH3RJ"),
  ],
);
chapter(
  "plume",
  "Modeled · Nitrate and chloride",
  "What Quick Plume estimates",
  "This plan-view map estimates the spatial pattern of selected groundwater peaks. It can mix depths and sampling dates within a year.",
  '<figure><img src="../lp/gallery/plume.jpg" alt="SiteLens nitrate map showing a bounded color field and observation locations"><figcaption>SiteLens gallery · Nitrate. The edge marks the reach of the estimate.</figcaption></figure>' +
    sub(
      "Choose inputs",
      "Select one model year, analyte, vertical band and location set. For types W, M, C and D, retain the highest eligible detection at each exact coordinate. Break ties by most recent date. Excluding coordinates with only nondetects can bias the field high.",
    ) +
    eq(
      "Estimated concentration = Σ(wᵢ × Cᵢ) / Σwᵢ &nbsp; · &nbsp; wᵢ = 1 / distanceᵢᵖ",
    ) +
    sub(
      "Inverse distance weighting (IDW)",
      "Inside the convex hull require at least three neighbors within the selected radius (default 500 m). Use up to 12 nearest, with power p from 1 to 3, default 2. An exact supported hit returns its input. Only cells with four supported corners render. Standard and Fine target 280 and 560 cells on the long axis. Triangles within each cell supply contours and hover values.",
    ),
  "<b>Review a pattern</b>Change the radius and power, then inspect the supporting wells. Compare with unsmoothed GeoJSON. A bullseye may reflect weighting. Flow, barriers and connected strata are absent. The nitrate flight study addresses a different model.",
  [
    ref("Prediction code", "plume.ts"),
    ref("Numerical tests", "checkidw.mjs"),
    science,
  ],
);
chapter(
  "flight",
  "Observed · Flight Studio",
  "Which sample is on the card?",
  "The camera follows a route. The card identifies a measured interval that can lie ahead of the camera. Read the station, lateral offset and gold selection together.",
  table(`Flight rule|Nitrate / chloride|PFAS
Preset scope|QW2016 · about 800 m|2022 groundwater · about 799 m
Starting reference|−5 m NGVD29|0 m NAVD88 · PFOS default
Drawn route|Current analytical selection|Same qualified 2022 subset
Card search|±25 m laterally and ±2 m vertically|Same, then nearest within ±5 m vertically with an asterisk`) +
    sub(
      "Track the evidence",
      "Read the white camera line against the gold location. The transect projects nearby samples to distance along the line. Forward visibility and station order affect card handoff. Pause and choose an interval to compare its depth, units and date with the profile. Gold identifies the featured sample, independent of its concentration color.",
    ) +
    sub(
      "What the points represent",
      "The nitrate/chloride card uses the interval peak or latest nondetect when all are censored. PFAS preserves individual records including duplicates. Its flight pool contains 315 groundwater records with tagged NGVD29 midpoints and no vertical review flag. The display converts them to NAVD88. A compound can have fewer results.",
    ) +
    sub(
      "What the lighting represents",
      "Halos emphasize detections. They have no physical radius. A depth-following route samples terrain for camera placement. The schematic grid, 3× vertical scale and slowdown near wells serve navigation. A route cannot indicate flow velocity.",
    ),
  "<b>Reproducing a demo</b>Presets use fixed campaigns independent of map filters. Edit route restores the manual setup. Chloride transect and curtain temporarily select chloride even from a nitrate start. Only the fixed demonstration supports those estimates.",
  [
    ref("Flight selection", "FlightStudio.tsx"),
    ref("Ribbon", "FlightRibbon.tsx"),
    ref("PFAS eligibility", "pfas/flight.mjs"),
  ],
);
chapter(
  "curtain",
  "Experimental · Chloride",
  "A section through measured profiles",
  "The 3D chloride curtain and the analytical transect share one vertical section. They provide two views of the same estimate.",
  sub(
    "Define the support",
    "The July–August 2016 chloride campaign contains 884 records at 882 distinct 3D positions. Use peak detections for repeats. The ±25 m corridor has 268 detections. Group coordinates across the campaign by single linkage at 10 m before clipping. A chain of near points can extend beyond 10 m. Fourteen groups remain.",
  ) +
    sub(
      "Pick contributors",
      "For each centerline cell require station difference ≤100 m, horizontal distance r ≤150 m and midpoint elevation difference |Δz| ≤3 m. Use local horizontal meters, with 83,100 m per longitude degree and 111,195 per latitude degree. Rank by the distance below. Keep one nearest interval per group, up to four groups. Require at least three with stations on both sides.",
    ) +
    eq(
      "d² = r² + 100 × Δz² &nbsp; · &nbsp; w = 1 / d²<br>Estimate = exp[Σ(w × ln(1 + C)) / Σw] − 1",
    ) +
    sub(
      "Read the result",
      "Use numerical concentrations in µmol/L. The log transform reduces the influence of extreme values. Preserve exact supported hits. Grid spacing is 2 m along the route and 0.5 m vertically from −26 to 14.5 m NGVD29. Display contours at 500 and 1,000 skip incomplete corners and ambiguous saddles. Supported cells form the curtain with no lateral thickness.",
    ) +
    sub(
      "Check a mismatch",
      "A measured dot may be offset from the section. Inspect the contributing samples, date differences and side view before interpreting a discrepancy. A blank cell means insufficient geometric support.",
    ),
  "<b>Scope</b>Grid spacing describes rendering resolution. The section supplies no plume volume or travel direction. A new route, analyte or campaign requires new spatial tests.",
  [
    ref("Field engine", "chlorideField.ts"),
    ref("Curtain geometry", "ChlorideCurtain.ts"),
    ref("Cell checks", "checkfield.mjs"),
  ],
);
chapter(
  "validation",
  "Validation · Flight Studio",
  "Can the model find a high result?",
  "Remove every depth in a group and estimate the missing values. Repeat with adjacent pairs to test larger gaps. Unsupported targets remain in the audit trail.",
  '<div class="web tool"><div class="pick"><label>Analyte <select id="chem"><option>Nitrate</option><option>Chloride</option></select></label><label>Withhold <select id="mode"><option value="single">One group</option><option value="pairs">Adjacent pairs</option></select></label></div><div id="plot" aria-live="polite"></div><a href="./holdouts.csv" download>↓ Download all 1,072 interval tests (CSV)</a></div>' +
    table(`Test|Supported / 268|MAE|Band match|Highs found
Nitrate · single|109|17.73|83.5%|1 of 7
Nitrate · pairs|56|23.70|69.6%|0 of 3
Chloride · single|109|157.77|70.6%|37 of 46
Chloride · pairs|56|147.88|51.8%|7 of 13`) +
    sub(
      "Compare like with like",
      "Eight of 14 single folds and two of seven disjoint adjacent-pair folds contributed. Depths are correlated. Historical chloride tests predict at sample coordinates. Nitrate tests project to the centerline. The nitrate actual-coordinate sensitivity also recovered 1 of 7 highs. Absolute errors in µmol/L depend on the concentration range.",
    ) +
    sub(
      "Define high before reading the scores",
      "Here high means ≥100 µmol/L nitrate or ≥500 chloride. Display boundaries are 50, 100, 250 and 500. A hit requires both observation and estimate to reach the threshold. Denominators count supported high observations only. These are visualization tests. No independent campaign was reserved.",
    ) +
    sub(
      "Read the download",
      "Use analyte, test and fold together. Fold is the zero-based first group in station order. Blank estimated values are unsupported. Station and midpoint elevation are meters along the route and meters NGVD29. Reported and estimated values are µmol/L.",
    ),
  "<b>Decision</b>Retain the chloride section as experimental. Keep nitrate flights measurement-only. Even the chloride paired test missed six of thirteen supported highs.",
  [
    link(
      "Reproduction script",
      "https://github.com/murph-jacobs/OSG/blob/main/scripts/methods-validation.py",
    ),
    link("Test rows", "./holdouts.csv"),
    science,
  ],
);
chapter(
  "misses",
  "Validation · Nitrate",
  "Why 83% was misleading",
  "Among the 109 supported single-group tests, 87 measurements fell below 50 µmol/L. Assigning every estimate to the lowest band would already be correct about 80% of the time.",
  table(`Withheld profile|Station|Measured|Estimated
FSW 573|151 m|251|43.6
FSW 577|441 m|222|79.3
FSW 573 · second interval|151 m|195|82.3
FSW 343|359 m|206|Unsupported`) +
    sub(
      "Account for every high",
      "Of 18 nitrate intervals at or above 100 µmol/L, 11 lost spatial support, six were underestimated below the threshold and one was recovered. At 50 µmol/L, nine of 22 supported highs were recovered. These predictions exclude the target group and will differ from a plot fit with all observations.",
    ) +
    sub(
      "Separate censoring from spatial error",
      "All 32 nondetects were below 2 µmol/L. For sensitivity testing only, train with 1 and repeat with 0 and 2 as limiting scenarios. The CSV includes both endpoints. These are input scenarios, not confidence limits. Held-out nondetect error is distance outside the 0–2 range. Band scoring groups them below 50. Ten of 13 supported nondetects had predictions at or above 2.",
    ) +
    sub(
      "Try alternatives",
      "Only 11 of 19,598 supported full-grid cells changed band across endpoint scenarios. Dropping censored inputs or changing vertical weights still recovered one of seven highs. Nearest neighbor recovered three with two false highs. Local median recovered two. Same-month testing supported no readings at or above 100.",
    ),
  "<b>What could change the decision?</b>Collect closer profiles across sharp gradients and reserve an independent campaign containing elevated results. Agree on acceptable misses, false positives, support and errors with the project team before fitting.",
  [science, link("Nitrate test rows", "./holdouts.csv")],
);
chapter(
  "implement",
  "Implementation",
  "Connecting another site",
  "Start with a read-only extract in an approved private environment. Reproduce a known result from the project database before enabling derived products.",
  table(`Entity|Minimum fields to map|Acceptance check
Location|Stable site ID, type, coordinates, source CRS, survey date|Plot controls and flag collisions, aliases and outliers.
Completion|Well and interval IDs, top, bottom, units, reference, aquifer|Check sign, order, validity dates and nested wells.
Sample|Event and row IDs, interval, date, time zone, medium, QA type|Resolve orphans. Preserve duplicates and sample purpose.
Result|Analyte ID, species, method, unit, text, value, remark, flags, MDL and RL|Reconcile counts, bounds and rejected records with the lab.
Water level|Well, timestamp, measuring point, datum, depth, pumping and status|Recalculate a head and confirm static conditions.
Lithology|Boring ID, from/to, ground elevation, original description and code|Flag gaps and overlaps. Separate observations from correlations.`) +
    sub(
      "Replace the local assumptions",
      "Create a project adapter for each source family. Replace the Cape bounds, map extent, terrain, transformations, media codes, release-count checks, chemical aliases, units and thresholds. Remove the example areas, hardcoded station references, narrative claims, routes, qualifiers and event filters. Rebuild the local basemap and review tile licensing.",
    ) +
    sub(
      "Keep deployment private",
      "The public demo serves static files. Anyone able to fetch those assets can read the data. Keep private observations, imagery, coordinates and exports out of GitHub Pages. Review authentication, authorization, tile requests, local browser storage, backups and audit logs with IT.",
    ),
  "<b>First pilot</b>Choose one well cluster with known chemistry and surveyed depths. Trace a detection, a nondetect and a duplicate from source to report. Expand only after the data steward accepts the reconciliation.",
  [
    ref("Setup", "DEVELOPER_SETUP.md"),
    ref("Architecture", "ARCHITECTURE.md"),
    ref("Developer guide", "DEVELOPER_GUIDE.md"),
  ],
);
chapter(
  "approval",
  "Implementation",
  "A review record for each release",
  "Separate software verification, local scientific qualification and authorization to use a result. Assign responsibility for each before expanding a pilot.",
  table(`Reviewer|Evidence to retain|When to pause
Data steward|Snapshot hash, query, row counts by medium, key checks and exception log|Unresolved identity or unexplained count drift
Laboratory lead|Unit and qualifier mapping, limits, duplicate review, worked examples|Ambiguous reporting basis or unsupported qualifier
Survey / GIS lead|CRS, datum, epoch, transformations, control residuals and tolerances|Missing reference or failed control
Hydrogeologist|Completion logs, event window, gradients, exclusions and spatial tests|Mixed aquifers or inadequate support
Risk assessor|Dated criteria, pathway, scenario, regulatory review and calculations|Unconfirmed applicability
Project manager|Approved uses, limitations, review date, owner and rollback version|Claims beyond accepted scope`) +
    sub(
      "Run a release rehearsal",
      "Freeze the extract. Store parameters, code revision, criteria and exports together. Have a second analyst calculate a sample screen independently. Compare a location across the map, depth profile, section and figure. Reopen a saved configuration on the approved snapshot and inspect its exclusions.",
    ) +
    sub(
      "Model separately",
      "Define study purpose and tolerances before fitting. Hold out spatial groups and time periods. Report missed highs, false positives, unsupported targets and signed errors. Review residuals against geology. Archive rejected alternatives. Requalify after changes to data, methods, criteria or interpretation.",
    ),
  "<b>Suggested decision record</b>Project and revision · question · authorized uses · data snapshot · assumptions · evidence links · exceptions · decision and rationale · reviewer and date · next review trigger. This template conveys no approval.",
  [
    ref("Numerical methods", "SCIENTIFIC_METHODS.md"),
    ref("Site review example", "WELL_QUALIFICATION.md"),
  ],
);
chapter(
  "sources",
  "Evidence register",
  "Reproduce and challenge the results",
  "This edition documents the public demonstration at source revision dac1bce. Links in each chapter lead to technical records and code. The checks are internal and carry no independent professional endorsement.",
  sub(
    "01 / Published observations",
    "Nitrate and chloride — USGS v1.1, April 2025, DOI 10.5066/F7DN448N. PFAS — USGS v2, DOI 10.5066/P145WXTD. Quashnet water levels and stages — USGS, DOI 10.5066/P1MZH3RJ. Review release metadata, qualifiers, survey dates and coordinate conventions before reuse.",
  ) +
    sub(
      "02 / Criteria and positioning",
      "EPA November 2024 summary tables 405272 and 405270 supply the RSL examples. See 40 CFR §§141.61 and 141.903 for the rule context. Check subsequent actions before use. NOAA NCAT supplies vertical shifts. USGS 3DEP supplies modern terrain. Local offsets cannot be transferred to another region.",
    ) +
    sub(
      "03 / Rebuild the tests",
      "Use the SM release checkout, Node 24.22.x, npm ci and the demo setup instructions. Run the commands below at the repository root. Python checks use NumPy, pandas and SciPy. The last command regenerates the public holdout CSV.",
    ) +
    "<pre>node scripts/setup-demo.mjs --check\nnode checkidw.mjs\nnode checkgroundwater.mjs\nnode checkfield.mjs\nnode checkhazard.mjs\npython3 scripts/check-hazard.py\npython3 scripts/validate_trends.py\npython3 scripts/methods-validation.py</pre>" +
    sub(
      "04 / Trace the evidence",
      "Snapshot and arithmetic checks can be rerun locally. The original Quashnet registration, field construction evidence and historical survey trials require additional source materials. Their summaries are supplied for interpretation. Reproduction of the calculations cannot confirm field accuracy.",
    ),
  "<b>SM1–SM7 · Edition 1</b>Scientific Methods &amp; Validation · SiteLens. For updated records and interval downloads, visit murph-jacobs.github.io/OSG/methods/.",
  [
    usgs,
    pfas,
    link("Quashnet", "https://doi.org/10.5066/P1MZH3RJ"),
    link(
      "40 CFR 141.903",
      "https://www.ecfr.gov/current/title-40/section-141.903",
    ),
    link("Source history", "https://github.com/murph-jacobs/OSG/commits/main/"),
  ],
);
import survey from "../head1995.json";
const svg = (tag, attrs, content = "") =>
  "<" + tag + " " + attrs + ">" + content + "</" + tag + ">";
const poly = (points, color, width = 1, dash = "") =>
  svg(
    "polyline",
    `points="${points}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" fill="none"`,
  );
const dot = (x, y, r, c) =>
  svg("circle", `cx="${x}" cy="${y}" r="${r}" fill="${c}"`);
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const ground = (x) => 31 + 10 * Math.sin(x / 86) + 5 * Math.cos(x / 30);
$("#art").innerHTML =
  seq(11, (j) =>
    poly(
      seq(149, (i) => [i * 5, ground(i * 5) + j * 11]).join(" "),
      j ? "#255367" : "#5ccbc1",
      j ? 1 : 2,
    ),
  ).join("") +
  [38, 129, 187, 305, 425, 462, 597, 699]
    .map((x, i) => {
      const y = ground(x);
      return (
        poly(x + "," + y + " " + x + "," + (y + 90), "#7da2b6", 2) +
        dot(x, y, 4, "white") +
        seq(i % 2 ? 6 : 4, (j) =>
          dot(
            x,
            y + 17 + 13 * j,
            4.6,
            ["#53e3d0", "#96dacb", "#ffc569", "#ff937e", "#62c5de"][
              (j + i) % 5
            ],
          ),
        ).join("")
      );
    })
    .join("");
const nav = $("nav");
book.forEach(({ id, n, title }) => {
  nav.insertAdjacentHTML(
    "beforeend",
    `<a href="#${id}"><span>${n}</span>${title}</a>`,
  );
  $("#jump").add(new Option(n + " · " + title, id));
});
$("#jump").onchange = (e) => {
  const id = e.target.value;
  location.hash = id;
  document.getElementById(id).scrollIntoView();
};
const active = () => {
  const i = Math.max(
    0,
    book.findLastIndex((b) => $("#" + b.id).getBoundingClientRect().top < 175),
  );
  $("#jump").selectedIndex = i;
  if (nav.children[i].hasAttribute("aria-current")) return;
  for (const a of nav.children) a.removeAttribute("aria-current");
  const a = nav.children[i];
  a.setAttribute("aria-current", "location");
  if (
    a.offsetTop < nav.scrollTop ||
    a.offsetTop + a.offsetHeight > nav.scrollTop + nav.clientHeight
  )
    nav.scrollTop = a.offsetTop - 60;
};
addEventListener("scroll", active, { passive: true });
active();
function inventory() {
  let ready = 0;
  const mapped = matrix.map(([a, b, c]) => {
    const missing = [...b]
      .filter((i) => !$("#checks").querySelectorAll("input")[+i].checked)
      .map((i) => requirements[i]);
    if (!missing.length && a !== "Aquifer solids") ready++;
    return (
      a +
      "|" +
      (missing.length
        ? missing.join(", ")
        : a === "Aquifer solids"
          ? "Future capability"
          : "<b>Inputs present</b>") +
      "|" +
      c
    );
  });
  $("#matrixTable").innerHTML = table(
    "Workflow|Still needed|Scope and review\n" + mapped.join("\n"),
  );
  $("#count").textContent =
    ready + " of 14 current workflows have the listed inputs.";
}
$("#checks").onchange = inventory;
inventory();
function example() {
  const i = $("#example").selectedIndex;
  const results = {
    PFHxS: [i === 2 ? "12" : "4", "", "", "", ""],
    PFNA: ["3", "<", "", "", ""],
    "HFPO-DA": ["2", "<", "", "", ""],
    PFBS: [i === 1 ? "100" : "400", "<", "", "", ""],
  };
  if (i === 3) delete results.PFNA;
  const v = hazardIndex({ type: "GW", units: "ng/L", results });
  $("#hi").textContent =
    v.status === "unavailable"
      ? "Unavailable · PFNA required"
      : v.lower + " ≤ HI < " + v.upper + " · " + v.status.replaceAll("_", " ");
}
$("#example").onchange = example;
example();
const wells = survey.wells.map((w) => w.meters);
const [xs, ys] = [0, 1].map((i) => wells.map((p) => p[i]));
const span = (a) => Math.max(...a) - Math.min(...a);
const scale = Math.min(312 / span(xs), 184 / span(ys));
const points = wells.map(([x, y]) => [
  180 + (x - Math.min(...xs) - span(xs) / 2) * scale,
  110 - (y - Math.min(...ys) - span(ys) / 2) * scale,
]);
function draw() {
  const i = $("#well").selectedIndex,
    w = survey.wells[i];
  $("#head").textContent = w.name + " · " + w.head.toFixed(2) + " ft NGVD29";
  $("#tin").innerHTML =
    survey.triangles
      .map((t) => {
        const ok = t.every(
          (v, k) =>
            Math.hypot(
              ...wells[v].map((p, j) => p - wells[t[(k + 1) % 3]][j]),
            ) <= 500,
        );
        return svg(
          "polygon",
          `points="${t.map((k) => points[k]).join(" ")}" fill="${ok ? "#bce7dc" : "none"}" stroke="${ok ? "#127b76" : "#8e6150"}" stroke-dasharray="${ok ? "" : "5 3"}"`,
        );
      })
      .join("") +
    points
      .map(([x, y], j) => {
        const left = [0, 3, 5, 6, 7].includes(j);
        const target = [196, 170, 128, 119, 76, 94, 69, 44, 18][j];
        const color = i === j ? "#a44710" : "#093848";
        const end = left ? 89 : 251;
        return (
          poly(
            [
              [x, y],
              [end, target],
            ].join(" "),
            color,
          ) +
          dot(x, y, i === j ? 5 : 3.2, color) +
          svg(
            "text",
            `x="${left ? 83 : 256}" y="${target + 4}" text-anchor="${left ? "end" : "start"}" font-weight="700" font-size="13" fill="${color}"`,
            j + 1 + " · " + survey.wells[j].head.toFixed(2),
          )
        );
      })
      .join("");
}
survey.wells.forEach((w, i) =>
  $("#well").add(new Option(i + 1 + " · " + w.name)),
);
$("#well").onchange = draw;
draw();
let data;
function chart() {
  const name = $("#chem").value.toLowerCase(),
    test = $("#mode").value;
  const set = data.filter((r) => r[0] === name && r[1] === test),
    valid = set.filter((r) => r[7] !== ""),
    threshold = name === "nitrate" ? 100 : 500;
  const high = valid.filter((r) => +r[6] >= threshold),
    found = high.filter((r) => +r[7] >= threshold);
  const bar = (label, a, b) =>
    '<div class="metric">' +
    label +
    " <strong>" +
    a +
    " / " +
    b +
    '</strong></div><div class="bar"><i style="width:' +
    (100 * a) / b +
    '%"></i></div>';
  $("#plot").innerHTML =
    bar("Intervals with support", valid.length, set.length) +
    bar(
      "Supported highs recovered (≥" + threshold + " µmol/L)",
      found.length,
      high.length,
    ) +
    '<label>Inspect a supported high <select id="case"></select></label><output id="pair"></output>';
  high
    .sort((a, b) => b[6] - a[6])
    .forEach((r) =>
      $("#case").add(
        new Option(Math.round(r[4]) + " m · " + r[6] + " µmol/L · " + r[3]),
      ),
    );
  const show = () => {
    const r = high[$("#case").selectedIndex];
    $("#pair").textContent =
      "Measured " +
      r[6] +
      " → estimated " +
      Number(r[7]).toFixed(1) +
      " µmol/L · " +
      (+r[7] >= threshold ? "found" : "missed");
  };
  $("#case").onchange = show;
  show();
}
fetch("./holdouts.csv")
  .then((r) => r.text())
  .then((t) => {
    data = t
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.split(","));
    if (data.length !== 1072) throw Error();
    $("#chem").onchange = $("#mode").onchange = chart;
    chart();
  })
  .catch(
    () =>
      ($("#plot").textContent =
        "Interval file unavailable. See the summary below."),
  );
if (location.hash)
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
$("#cover").insertAdjacentHTML(
  "afterend",
  '<div id="contents" class="printonly">' +
    book
      .map(
        ({ n, id, title }) =>
          '<a href="#' + id + '">' + n + " · " + title + "</a>",
      )
      .join("") +
    "</div>",
);
