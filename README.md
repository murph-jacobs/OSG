# SiteLens | One site. Multiple perspectives.

[Scientific Methods & Validation](https://murph-jacobs.github.io/OSG/methods/) · [Technical manual](https://murph-jacobs.github.io/OSG/methods/SiteLens-Methods.pdf) · [Audit and reproduction](methods/README.md)

[Interactive demos](https://murph-jacobs.github.io/OSG/#updates) · [Output gallery](https://murph-jacobs.github.io/OSG/#gallery) · [Environmental data and validation](https://murph-jacobs.github.io/OSG/evidence/) · [Architecture explorer](https://murph-jacobs.github.io/OSG/architecture/) · [Film and audio recovery](VIDEO_PRODUCTION.md)

[Resume development in Codex](CODEX_START_HERE.md) · [Product vision](PRODUCT_VISION.md) · [Publishing](DEPLOYMENT.md)

[SiteLens home and film](https://murph-jacobs.github.io/OSG/) · [Explore Cape Cod](https://murph-jacobs.github.io/OSG/app.html) · [Explore PFAS](https://murph-jacobs.github.io/OSG/pfas/) · [Explore Gelman](https://murph-jacobs.github.io/OSG/gelman/) · [Install locally](DEVELOPER_SETUP.md) · [Reuse a feature](DEVELOPER_GUIDE.md)

[New to SiteLens? Start with the illustrated five-minute guide (PDF)](https://murph-jacobs.github.io/OSG/SiteLens-Quick-Start.pdf) · [Browser edition](https://murph-jacobs.github.io/OSG/docs/)

SiteLens is an experimental environmental investigation workspace. Explore groundwater in linked MapLibre and Cesium views, examine chemistry by interval, compare screening results and produce annotated figures and printable reports.

[Download the PFAS at depth report (PDF)](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/SiteLens-PFAS-at-Depth.pdf)

[Reporting Reimagined](https://murph-jacobs.github.io/OSG/#reporting) starts with [PFAS at depth](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/), a seven-chapter public demonstration with a [guided underground tour](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#section) and [interactive mixture screening](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#screening). Use the [analytical map](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#analytical-map) to compare peak depths and inspect five monitoring locations from September 2022. [Compare PFOA at two depths near 97 feet](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#map-depths?compound=PFOA&depth=96.37) or choose **Customize figure** to build an analytical box with up to five compounds. The landscape exhibit appears on page 4 of the PDF. Read the [PFAS at depth manuscript](RR1_PFAS_REPORT.md), [investigation and design notes](RR1_REPORT_DESIGN.md), [environmental writing guide](REPORT_NARRATIVE_GUIDE.md) and [worked examples](RR0_PFAS_NARRATIVES.md). This demonstration remains an editorial draft.

## First run

From a fresh clone with Node 24.22.x and Git, run the following commands from the repository root.

```sh
node scripts/setup-demo.mjs
npm run setup:gelman
npm ci
npm run dev
```

The two setup commands restore the pinned Cape Cod files and the checksum-verified Gelman snapshot. For a corporate mirror containing only main, Windows instructions, a portable data ZIP and troubleshooting, see [Developer setup](DEVELOPER_SETUP.md). No database service or live AI key is needed. Python and DuckDB support the optional [source rebuild](INGESTION.md).

| I want to… | Start here |
|---|---|
| Understand the code or extract figure placement | [Developer guide and diagrams](DEVELOPER_GUIDE.md) · [Architecture](ARCHITECTURE.md) |
| Check the calculations | [Scientific methods](SCIENTIFIC_METHODS.md) · [PFAS screening](PFAS.md) |
| Explore the application | [Cape Cod user guide](#run-the-cape-cod-map) · [Figure Studio](#figure-studio) · [Trends](#trend-analysis) · [Quick Plume](#quick-plume) |
| Generate a PFAS report | Open PFAS → Reports → Report Studio. Select all three demonstration areas with default groundwater settings. The [investigation](PFAS_INVESTIGATION.md) appears on pages 4–5. |
| Continue development | [Handoff](HANDOFF.md) · [Roadmap](ROADMAP.md) · [Design](DESIGN_PRINCIPLES.md) |

Review [code permissions and attribution](DEVELOPER_GUIDE.md#reuse-and-attribution) before adoption. The repository has no declared project-wide software license.

<details>
<summary>Original project vision and early experiments (historical)</summary>

## What we want to build

- **2D environmental analytics:** Interactive site maps, monitoring locations, sample results, screening-level exceedances, contours, groundwater elevations, and interpreted plumes.
- **Above-ground 3D:** Terrain, satellite imagery, elevation contours, and USGS LiDAR-derived surfaces.
- **Below-ground 3D:** Soil borings, monitoring wells, screen intervals, lithology, sample depths, and analytical concentrations at their measured elevations. Eventually, transparent terrain, cutaways, cross-sections and volumetric plume models.
- **Time as a dimension:** Replay actual sampling events, compare historical campaigns, visualize changing concentrations and export scientifically faithful time-lapse sequences.
- **AI-assisted exploration:** Find relationships and anomalies, suggest useful analyses, explain patterns with traceable evidence, and experiment with cinematic communication of scientific results. AI is an assistant, not a substitute for validated data or scientific judgment.

## Proposed architecture

One application, one shared data model, and two complementary rendering engines:

| Component | Initial direction |
| --- | --- |
| Application shell | React + TypeScript (proposed) |
| Surface map and 2D analytics | [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/), with [deck.gl](https://deck.gl/) where useful |
| 3D terrain and subsurface | [CesiumJS](https://cesium.com/platform/cesiumjs/) |
| Data ingestion and analysis | Reproducible Python or TypeScript scripts; evaluate DuckDB/SQLite and open geospatial formats as needed |
| Shared application state | Project, selected location, analyte, sampling date, depth, filters, legend and view extent |
| Future data delivery | GeoJSON for small prototypes; evaluate GeoParquet, PMTiles, COGs and 3D Tiles where they provide a real advantage |

Start with a 2D/3D toggle and add synchronized split views after both renderers work independently. The two engines should consume the same canonical data and selection state, not maintain separate datasets. Use lazy loading to avoid running two graphics-intensive viewers when unnecessary.

## Public data starting points

| Dataset | Why it is useful |
| --- | --- |
| [Cape Cod groundwater plume, Massachusetts (1978–2018)](https://doi.org/10.5066/F7DN448N) | First choice for repeated sampling over time and depth. USGS describes a relational database, well and multilevel sampler geometry, chemistry and CSV exports. See the [dataset documentation](https://www.usgs.gov/data/chemical-data-40-years-monitoring-a-treated-wastewater-groundwater-plume-a-sand-and-gravel). Start with the prejoined `QRY_QWSamplesFormatted_v1.1` and verify field definitions, coordinates, units and event coverage before rendering. |
| [Cape Cod source-to-pond transect (1994–2004)](https://pubs.usgs.gov/ds/2006/198/) | A smaller published dataset with actual sampling dates, well and port geometry and chemistry. Useful for testing depth-specific time-lapse without importing the full 40-year archive. Sampling cadence is uneven. |
| [West Trenton, New Jersey chemistry](https://doi.org/10.5066/P9RCAQ5N) and [borehole data](https://doi.org/10.5066/P9KL4IL2) | Conventional remediation demonstration with historical chlorinated VOCs and separate well construction data. Coverage varies by analyte and sampling point. |
| [Bemidji crude-oil spill, Minnesota](https://mn.water.usgs.gov/projects/bemidji/data/) | Multidecade petroleum contamination research, water and sediment chemistry, wells and hydrogeology. |
| [Portland Harbor Swan Island Lagoon EDD](https://ph-public-data.com/file/download/K1901400.01.zip), [matching lab PDF](https://ph-public-data.com/file/download/K1901400.01_Summary.pdf), [coordinate/results CSV](https://ph-public-data.com/file/download/SedDB_deMaxExport_Reduced_QA_042922.csv) | An authentic native EQuIS lab EDD and matching report for future EDD ingestion and report-to-map experiments. Confirm sample IDs and coordinate datum rather than assuming every sample has a match. |

For above-ground terrain, explore [USGS 3DEP / The National Map](https://www.usgs.gov/3d-elevation-program). Clip elevation products and point clouds to the selected study area and document the source, resolution and vertical datum.

## Experimental roadmap

### 01 — One well, end to end
- [ ] Fetch a small public Cape Cod subset and record provenance.
- [ ] Normalize stable location, sample and result identifiers with dates, coordinates, depth/screen interval, units, analyte, detection limit and qualifiers.
- [ ] Plot the actual wells in a clean MapLibre workspace.
- [ ] Select a well and display its chemistry history.
- [ ] Toggle to Cesium and display the same selected well at its true underground elevation.

**Success:** The same observation can be traced from the source record to the 2D marker, 3D screen interval and the concentration chart.

### 02 — Site exploration
- [ ] Add analyte/date/depth filters and documented screening criteria.
- [ ] Load and visualize clipped terrain, imagery and elevation contours.
- [ ] Add cross-sections, terrain transparency and synchronized 2D/3D browsing.
- [ ] Add a well/sample inspector and linked interactive charts.

### 03 — Space and time
- [ ] Profile repeated sampling coverage by location, screen, analyte and date.
- [ ] Build a timeline that advances through actual sampling events.
- [ ] Compare historical campaigns and distinguish measured data from modeled/interpolated data.
- [ ] Experiment with a defensible 2D plume, followed by 3D concentration volumes, after the data supports it.

### 04 — Tell a story with real data
- [ ] Create a repeatable camera path from a site overview to an underground cutaway.
- [ ] Render a short time-lapse with explicit dates, a fixed concentration legend and a clear treatment of missing observations.
- [ ] Experiment with Astra for analysis, visual storytelling and alternative edits using the same evidence-based scene.
- [ ] Explore AI-assisted insights and communicate uncertainty, not just the most visually impressive answer.

### 05 — EDD-to-visualization
- [ ] Import a public native lab EDD and link its original report.
- [ ] Reconcile identifiers, units, result qualifiers and sample coordinates.
- [ ] Reuse the same map, well inspector, charts, and reproducible processing pipeline.

## Scientific and data principles

- Use **publicly available or explicitly synthetic data only**. No employer, client, proprietary or confidential records, credentials or work-system exports.
- Keep raw source records immutable. Record the source URL, release/version, download date and transformation steps.
- Store original horizontal and vertical coordinate references, units and sample intervals. Transform elevations consistently before combining LiDAR and subsurface geometry; depth below ground is not an elevation.
- Preserve non-detects, detection limits, qualifiers and missing observations. Never turn an unsampled event into a zero or invent a missing record.
- Clearly separate measured concentrations, derived calculations, interpolated estimates, and AI interpretation. Validate screening criteria and uncertainty before drawing conclusions.
- Keep large raw downloads and derived tiles out of Git by default. Version acquisition scripts, small permitted fixtures, configurations and documentation instead; respect source licenses and attribution.

## Design inspiration

- [GeoLibre](https://geolibre.app/demos/) — open-source GIS workspace, linked maps and temporal playback.
- [Kepler.gl](https://kepler.gl/demo) — analytical layer controls and filters.
- [CarbonPlan Open Climate Risk architecture](https://carbonplan.org/blog/mapping-ocr-data) — modern scientific visualization and cloud-native data.
- [Soil Stack](https://soil-stack.groovyjovy.dev/) — geological boreholes in Cesium.
- [Amsterdam Noord](https://bedrock.engineer/nl-amsterdam-noord/) and [GeoTOP voxels](https://geotop.bedrock.engineer/) — geotechnical data and geological volumes.
- [Subsurface kriging demo](https://codethatmoves.com/maps/subsurface/) — cinematic surface-to-underground transition, cross-sections and uncertainty (synthetic data; Cesium + Three.js).

## How we will work

This repository is the durable home for the project. Develop in Codex Cloud or clone it on a personal machine. Use small, testable experiments and commit meaningful milestones. Maintain a short record of design decisions and what was learned. Establish the application structure, tooling and run instructions as the first implementation takes shape.

The goal is discovery, not a production release deadline. Build something compelling, verify it with real public data, and let each successful experiment inform the next one.

</details>

## Run the Cape Cod map

Follow [First run](#first-run) above. Vite copies the six Cape Cod exports into public/cape on startup. Restart after regenerating data.

Search by USGS ID or site name, or select a marker. Each marker represents
the highest detected primary result at a coordinate across depths within
the filter. Colors are exploratory concentration bins, without regulatory
meaning. Purple indicates only censored measurements. Gray means no results.
The inspector reports the latest result for one site and interval. Switch
among co-located sites or depth intervals to compare their records.
Open circles show upper bounds. Lines between detections are visual guides.

The development server forwards basemap requests to Esri and CARTO using
system certificates. Static builds request tiles directly. Online sources require internet access. The map requires WebGL 2. For the browser smoke test, run
`node test.mjs` with Chromium installed at /usr/bin/chromium and the
development server on port 5173.

The depth profile groups exact coordinate matches and orders intervals by
depth below each site's land surface. Select a colored mark or its list
entry to see the corresponding chemistry history. Thin intervals have a
minimum display thickness. The list distinguishes overlapping marks.
The blue dashed line shows the selected site's latest measured water depth
in the filter period. Its date may differ from the chemistry sample date.

Choose **Home** (house icon beside Split) to recover the map in either dataset. It keeps your layout, selection, analytical filters and screening criteria. It restores monitoring visibility, closes cutaways, exits camera focus and returns to a north-up overview. Split cameras are linked again. Nitrate / Chloride frames the monitoring network and PFAS frames the filtered locations. If a filter excludes every observation, the map will still be empty.

In 3D or Split, use the curved arrows to orbit 15° around the vertical axis (Shift-click for 5°). N faces north without resetting zoom or tilt. The chevrons tilt the camera in 5° steps.

In 3D or Split, use the upper-right camera menu in either dataset. Choose **Overview** for a north-up view looking down 84° from horizontal. Choose **Oblique** to look across wells at 28° down and a heading of 32° clockwise from north. Oblique frames the selected well or a local group of wells. The camera angle changes how depths appear on screen. It does not change vertical exaggeration or the measurements. Choose **Surface** for LiDAR terrain or **Underground** to hide terrain and explore the interval.
Use Isolate site to show only co-located intervals. Reset restores the
current preset. In both datasets use right-drag or Shift + drag to orbit,
wheel to zoom, and drag to pan. Start at 6× vertical exaggeration and
53% terrain opacity. Use 100% for surface inspection. Pick a screen to
update the profile. Selecting a row keeps the free camera in place. Site, interval,
analyte and year carry between views. Open the upper-left **3D display** control for opacity, scale, units and the selected well ruler. Use **Focus well** to return to the selection after panning.
The five sites without measured intervals have surface markers only.
Run `node check3.mjs` against the development server for a 3D round trip.

### Reading lab results

Open a location and expand **Sample records** for nitrate and chloride reporting limits by date. For PFAS choose a sample and read the laboratory RL/MQL below each result in ng/L. For example, search for 413735070320723 and select November 16, 2021. PFOS was reported as <4.67 ng/L with a separate RL/MQL of 14.84 ng/L. Open **Reading qualifiers and limits** for the notation and **Laboratory & limits** for method detection limits and the source dictionary.

### Exploring both views

Choose **Split** to see the map and subsurface together. Pick a dot to
select the interval with the highest detection for the current analyte and
year at that location. Pick a 3D interval to highlight its location on the
map. Open the site name or pin to inspect depths and history. Search moves
both views. An outline labeled No result or Non-detect hidden locates a
filtered interval without assigning it a concentration.

With **Cameras linked** enabled, picking a map location with interval data
brings its selected depth into focus. A white and teal ring and a peak
result label follow that interval. Nearby locations remain visible at
reduced opacity. Focus caps terrain opacity at 12%. Select another depth
in the profile to move the ring without moving the camera. Press Escape
or use **Exit focus** to restore the prior 3D view and terrain opacity.
Picking another location first keeps the original return view.

A linked map pan or zoom moves Overview or
Oblique as you navigate. A 3D pick centers the map. Orbiting
changes the direction arrow on the map and keeps the map stationary.
In Underground, pan or zoom in either pane to move the other. Moving the
map preserves the 3D pivot elevation, heading and tilt. A direct 3D drag
can still move vertically. Selecting an interval focuses it again.
Turn linking off for
independent navigation with a shared selection and filters.

Drag the divider or focus it and use arrow keys. Double-click it or
press Enter to restore equal sizes. On phones the map sits above 3D.
Run `node checksplit.mjs` with the development server running.

### Reading the 3D symbols

Well display controls symbolic width, casing opacity, missing observations,
non-detects, surface markers and the vertical grid in Underground and linked interval focus. Matching
results start visible, including censored measurements. Screening colors
show the peak detection for the interval and filter. Hover for the site,
depth and peak. A hidden interval can still be selected from the profile.

Uniform markers use the midpoint of each interval. Marker height is symbolic.
Path display defaults to Uniform, with one solid guide from land surface to
the deepest visible interval midpoint at each coordinate. These guides do
not indicate casing. Chemistry only hides paths and keeps interval symbols.
In Scientific mode solid paths trace monitoring wells.
Dashed guides group multilevel, multichannel or direct-push observations
at a shared coordinate by type. They imply no physical casing or continuity
of chemistry. The Measured lengths option draws cylinders between the actual endpoints
with exaggerated widths. Both modes use midpoint markers beyond 2.8 km.
In **Map → 3D scene → Well display → Grid reference**, choose elevation relative to
NGVD29 or depth below the selected well’s surveyed land surface, in feet
or meters. The grid defaults to depth in feet. Depth increases downward and
its zero changes with the selected well. The focus card shows both
depth in feet and elevation in meters.

### Workspace navigation

Choose Map, Filters, Sections, Analysis, Intelligence, Reports or Views along the left edge (bottom on
phones). Select the same tool to collapse it. Use **Focus** or F to
temporarily hide the panels, / to search and Escape to close a panel.
The top bar keeps the analyte and year available in all map modes.
**Clear all** resets data filters while preserving symbology. SiteLens
retains the original OSG URL and browser storage keys for saved work.

### Draw a transect

In 2D or Split, choose **Sections → Draw transect**, then click the map from A to B.
Continue clicking to extend the line. The distance is the sum of horizontal
segment lengths in meters. Drag a point to move it, click a point to
remove it or use **+** to insert a bend. Undo removes the last point.
Choose **Done** to keep the line or **Cancel** to discard edits.
**Edit transect** reopens the line and **Clear** removes it.
Drafts survive view changes but are lost on reload. Choose **Save** in the
section and enter a name. **Sections** on the map reopens saved sections
with their corridor, filters, layer settings and pinned results. Save again
after edits. A different name creates a copy. Storage is local to this
browser and site. Clearing site data removes saved sections.

Select a depth and open **Callouts**. Pin that interval or group visible
intervals at the same coordinates with **Pin location**. Scroll long lists
and select a row to locate its interval. Depth is below ground surface.
Each analyte shows its own peak and date in the selected period (latest
date for ties). Peaks can come from different visits. For non-detects only,
the latest reported limit is shown. Missing results remain separate.

Drag the box header or the bend in its leader. **Auto arrange** resets
manual placements and looks for open space. Crowded plots may still have
overlap. Narrow the corridor or pin fewer locations for a clearer plot.

**Done** opens the full-screen cross section. Reopen it with **Sections → Open cross section**.
The default corridor reaches 100 m on either side, with rounded ends.
Each sampling interval projects once to its closest segment using a local
east/north approximation. Distance from A accumulates along the line.
Offsets and segment lengths use MapLibre spherical distances. The shaded
map band uses local Mercator scale. Yellow rings and brighter paths mark
included locations. The translucent 3D plane spans the corridor elevation
range and serves as a guide. It hides during focus and isolation.

**Expand** hides setup controls. Use + to spread out dense locations,
choose 1×, 2×, 5× or 10× for fixed vertical exaggeration and use Fit to
reset the plot. Zoom scales both axes when exaggeration is fixed. The
displayed vertical scale is the ratio of vertical to horizontal pixels
per meter. Very short screen marks have a six-pixel minimum. The table
and interval arrows expose coincident measurements individually. Select
a row or mark and use **Show on map** to locate that interval. Select a
crowded mark to access the stacked interval list with depth and offset.

Under **Layers**, enable rotated site labels, fade or hide missing results,
or narrow the corridor to ±20 m. Non-detects remain separate. Land and
water guides connect medians at stations rounded to 0.01 m. Dashed lines
indicate interpretation between projected measurements. A display cutoff
of 250 m breaks longer gaps. The land guide uses well elevations and may
include off-line relief. The water guide uses readings from one date in
the selected period, defaulting to the date with the most reporting wells
and preferring the latest in a tie. The table follows the selected date.
Different completion depths can represent different hydraulic heads.
The guide does not establish a continuous water table or flow direction.

The section includes surveyed intervals even if chemistry is absent.
Surface-only sites have no interval to project. Elevations are meters
NGVD29. Land marks use screen top elevation plus its depth below land.
By default, blue triangles use the latest available well reading within the filter.
These readings need not be simultaneous with chemistry or one another.
Colors use the peak detection per interval in the selected period, with
separate classes for non-detects and missing results. No chemistry values are
interpolated between sampling points. Run `node checksection.mjs`
against the development server for the cross-section browser checks.

Linked focus frames the selected well from land surface to screen bottom
at the current vertical exaggeration. Neighboring intervals retain 40%
of their normal opacity. Run `node checktransect.mjs` against the dev server
to exercise drawing and editing.

### Cross-section trends

Open a saved section or draw a transect. In **Section display**, choose
**Trend direction** or **Rate of change**. SiteLens runs the full-history
groundwater analysis automatically for the selected analyte and depth band.
The period controls water readings. Exploration criteria restrict the displayed intervals and peaks. The corridor
selects which intervals appear. It does not redefine the network used to
adjust p-values. Rate colors use the network’s 95th percentile of absolute
slopes and include estimates whose direction is statistically inconclusive.

Select a screen for its classification, sampling coverage and statistics.
**Callouts → Pin interval** or **Pin location** includes the trend, Sen’s
slope in µmol/L/year and adjusted p where available. Outside scope means
the interval is outside the groundwater analysis. Switch to **Concentration**
to restore peak chemistry callouts. Saving the section retains its display
choice. **Report** carries the active colors and callouts into PDF and SVG.

### Cross-section reports

From the section plot, choose **Report**, edit the figure title and review
the layout. The 17 × 11 inch landscape sheet fits the entire A–B transect
at an automatic vertical scale. Check the printed scale factor and pin
positions, especially after zooming. The title edit applies to this export.
Use **Back to section** to adjust callouts or filters.

**Download PDF** creates vector pages. **Download SVG** stacks the same
sheets in one editable vector file. Long location boxes include a subset
on the figure and all visible depths on numbered continuation sheets.
Filtered-out callouts are excluded. Files are generated in the browser.
Run `node checkreport.mjs` against the local development server with
Chromium installed to exercise both downloads.

### Map symbology and site exploration

Open **Map → Layers → Layer details & display → Symbology** to vary color, size, or both. Choose a
palette or edit individual swatches. Size, opacity, and outline sliders
style the 2D map. Relative class sizes and colors also apply to individual
intervals in Cesium and the section plot and its reports.

The default breaks remain 50, 100, 250 and 500 µmol/L. Automatic breaks
use one detected peak per coordinate for the current analyte and period,
across the entire network. Options include equal intervals, quantiles,
natural breaks (one-dimensional optimal clustering with ckmeans), and
equal steps in log(1 + concentration). Ties can reduce the class count.
Custom breaks include the lower bound. Screening uses a strict greater-than
test against a user value in µmol/L. This is exploratory, with no regulatory
determination. Non-detects and absent results remain distinct.

Hover a class to preview matching 2D points. Under **Map → Layers → Layer details & display**, click a class to isolate it. The 2D map uses location peaks. Subsurface 3D views use the peak at each interval. In Split the same class applies independently to each pane, so a location absent from 2D may still have qualifying intervals in 3D. Class counts use intervals in depth views and coordinates in 2D. They show the distribution before class isolation.
Change the year or analyte to clear isolation, or use **Show all**. Saved
transects include the style and location filter.

Drag the left edge of the site pane or use its expand and full-screen buttons.
Escape leaves full screen. Expanded statistics describe detected values for
the selected interval and period. Run `node checkstyle.mjs` with the local
development server running to exercise classification and saved reports.

### Unified exploration filters

Choose **Filters** to combine inclusive years, depth or elevation, concentration
limits, detection status, minimum matching records, and a well list or area.
For a rectangle click two opposite corners on the 2D map. For a polygon
click vertices in order, then **Apply area**. Sites are tested at their
published coordinates. Click the area chip to remove the selection.

The amber bar shows the exploration subset even during Focus and in sections.
Click the count to review filters or remove a chip. **Pause filters** shows
the unfiltered data. **Resume filters** restores the snapshot, including the
analyte and legend style. **Clear all** also discards any paused snapshot.
The badge counts filter groups. The bar counts intervals across the network.
The Filters panel also counts distinct coordinates and observations, including
surface locations when eligible. The section header counts only its corridor.
Use **Saved filters** to reuse named criteria in this browser without changing
the camera. Saved views and sections also restore their filter state.

Analysis uses its own scope. Plumes use detected peaks for one year and
vertical band at selected coordinates. Trends use all dates for groundwater
intervals within the selected vertical band. Neither calculation uses the
exploration concentration limits, detection status, sample minimum, well
list, drawn area or legend selection. Trend categories and 3D rendering
options control their own displays separately.

### Depth bands and saved views

Open **Filters → Depth filter**. Choose feet below local ground (positive
down) or meters of elevation relative to NGVD29 (positive up). Drag the
bounds or type an exact value and press Enter. Any interval touching the
closed band qualifies. Equal bounds select a plane. Geometry stays at its
published extent. All depths also includes sites without interval geometry.

Without date or sample criteria the count includes intervals without chemistry.
Location peaks, automatic class breaks and depth profiles use eligible
intervals. The legend can further restrict locations in 2D or intervals in 3D. Cesium visibility
settings such as hiding missing results still apply. A band change clears
class isolation. Reset filters restores all years, depths and locations,
leaving the analyte, camera and symbology in place. Transects and exported
reports include the current band.

In either dataset open **Views**, enter a name and choose **Save view**. Select a saved name to restore the camera, layout, selection, filters, analyte, basemap, layers and display settings. PFAS also restores the medium and screening criteria. Each dataset has its own list in this browser on this site. Clearing site storage removes views. Earlier nitrate and chloride views restore the fields they recorded. Save transect geometry and annotations separately in Sections.
Run `node checkdepth.mjs` and `node checkviews.mjs` against the local dev
server to compare counts with source intervals and verify camera restoration.

See [the roadmap](ROADMAP.md) for the next development milestones.

## Figure Studio

Choose **Reports → Generate preview → Symbol color** on an analytical sheet. For PFAS, select an area first. Standard keeps the original markers. Choose one displayed analyte to color the station dots and include the key in the preview, SVG and PDF. Numbers identify tables. The concentration classes use the default map breaks, independent of custom map styles and screening criteria.

Paired sheets use the first result column only. Cape peak sheets use the displayed station maximum. White circles are other sampling positions. PFAS uses ng/L with breaks at 1, 10 and 100. Cape uses µmol/L with breaks at 50, 100, 250 and 500. Nondetects and missing results stay separate. PFAS sheets with the same compound list share the choice. Choose separately for a different compound list.

### Map Studio · MS1–MS4

Open **Map** in either workspace. Drag the right edge to resize on desktop or focus the handle and press the left or right arrow key.

- **Layers** opens first. Search by name or select **Active only**. These controls narrow the list without changing map visibility or filters. Check a layer to show it, then click its percentage to adjust opacity. The active count includes the monitoring network. The badge on Map counts additional overlays only.
- **Layer details & display** under monitoring data contains nitrate and chloride symbology or PFAS source information and CSV import. The PFAS depth demonstration is just above it.
- **Basemap** offers imagery choices, automatic fallback, opacity and an optional print preference.
- **Terrain** controls relief color, opacity and contours. Choose **Explore 3D terrain** to view the surface.
- **3D scene** opens Surface, Overview, Oblique or Underground directly from 2D. Use the controls below the perspectives to adjust vertical scale, surface opacity and dataset-specific well settings. Quick controls remain in the 3D viewport. Reopen **Map** if switching to Split closes the panel.

### Styling and themes · MS5 and MS6

Open **Map → Map themes** in either dataset to apply a preset. The first four presets and Presentation open in 2D. They retain a selected aerial source, including Local NAIP with its limited coverage. If you are using streets, CARTO or no basemap they choose Automatic.

| Preset | What changes |
|---|---|
| Site exploration | Aerial imagery and standard monitoring symbols |
| Environmental context | Muted imagery, wetlands, streams, water bodies and protection zones |
| Topographic analysis | Elevation, 5 m contours and smaller points |
| Groundwater investigation | Muted imagery and enlarged points |
| Subsurface exploration | 3D Underground with hidden surface and well ruler enabled. Requires measured depths |
| Presentation | Larger points and a simplified interface. Open Map to continue editing |

**By type** is the default. Circles identify groundwater wells and samplers (W, M, C, GW), diamonds direct push (D), crosses gas vapor (A), and triangles surface water (S, RV, LK). Gold outlined squares mark independent MassDEP boring logs when enabled. At shared coordinates the 2D marker follows the site supplying the displayed peak. Measured intervals retain their lengths. PFAS river and lake data remain 2D only. Use **Layers → 2D monitoring symbols** to override the shapes with uniform circles or squares or adjust size. Nitrate class sizes are scaled proportionally. PFAS numbers still count distinct compounds above the selected screening level. Analytical classifications and 3D well geometry have separate controls.

Enable an environmental layer and click its percentage to adjust opacity, line color, width and pattern. Polygons also support fill color and fill opacity. Fill opacity multiplies the layer opacity. Move layers up or down within the environmental group. The uppermost draws last. **Basemap → Imagery adjustments** provides brightness, contrast, saturation and a muted aerial shortcut. MapLibre and Cesium render the adjustments differently. These styling controls apply to exploration. The existing print preference governs imagery source selection for new figures.

Choose the bookmark icon beside **Map themes** to save, apply or delete a named theme or restore the default map. Themes are local to the current browser and dataset. They store basemap choice, tone, opacity, overlay order and styling, monitoring visibility, 2D marker settings, layout and core scene settings (perspective, scale, opacity, ruler and units). They leave data filters and scientific symbology alone. Use Saved Views for a specific investigation and camera position where available. Clearing site storage removes saved themes.

### Terrain and environmental layers · DT1 and DT2

**Explore above and below ground together.** In 3D or Split choose **X-ray** to see samples through LiDAR terrain, or **Cutaway** to open a movable window at the current view center. Use **Place cutaway** on the terrain or Split map, then adjust its shape and size. [Try the DT4 walkthrough](TERRAIN.md).

[DT3A and DT3B · Vertical references](VERTICAL.md) cover the audit, positioning rules and regression checks. In underground views use **3D display → Vertical reference → NAVD88** to compare elevations across wells. PFAS defaults to local depth.

Open **Map → Terrain → Explore 3D terrain** in either Cape Cod workspace. Surface defaults to **Natural**, which drapes the selected basemap over LiDAR terrain. If you choose Hillshade or Elevation, that style stays active until you change it or clear the overlays. For imagery alone, select Natural and turn off monitoring locations, contours and environmental layers in **Layers**. Toggle 5 m contours, water bodies, streams, wetlands and wellhead protection in **Layers** and **Terrain**. Hover for ground height in metres NAVD88 and feature names. In PFAS choose **Underground** to return to samples below local land. See [coverage, source data and developer notes](TERRAIN.md).

### Subsurface display · R10F.4

In PFAS **3D** or **Split**, click **3D · 3× depth** in the upper left of the 3D pane. Adjust the land surface independently of 2D imagery, change vertical scale, or switch the ruler and 3D sample label between feet and meters. Source records in the inspector retain their original units. The ruler follows the selected well and hides crowded labels when viewed from above. Turn off **Highlight selected well** to show neighbors at full contrast.

**Overview** fades the surface to 85%, **Oblique** and **Reset** to 38%, and **Underground** hides it. A visible basemap is needed for the PFAS surface. The flat reference represents local land at each well. It cannot be used to infer topography or compare absolute elevations.

For nitrate and chloride, **Map → 3D scene → Well display → Grid reference** switches between depth below ground and NGVD29 elevation. Underground fades out terrain and leaving it restores the previous nonzero terrain opacity.

In PFAS depth views choose a compound and **Concentration**, then use the legend or **Filters → Interval category**. Each displayed depth is classified independently, including in screening status and magnitude modes. Repeated samples at that depth use the selected period. Unknown depths stay out of the depth view. Surface and 2D maps use locations. In Split, legend counts refer to 3D intervals.

### PFAS 3D navigation · R10F.3

In **3D** or **Split**, drag to pan, right-drag or Shift + drag to rotate and tilt, and scroll to zoom toward the pointer. The opening camera and **Reset** frame the densest neighborhood of measured locations within 500 m of a well (at least four locations). This changes the camera only. **Perspective → Overview** fits all filtered locations with measured depths. **Oblique** and **Underground** show the selected profile or the main cluster. Click a sample to inspect it and use **Focus well** to return to the full profile after exploring.

By default, depths remain relative to each well's local land surface. Zoom and center are linked in Split. Vertical panning at shallow viewing angles moves the camera up and down without changing any measurements.

### Interactive basemaps · R10F.2

Open **Map → Basemap** in either Cape Cod workspace. The gallery controls 2D, 3D and both panes in Split. Source, opacity and print preference are saved in this browser. PFAS groundwater 3D in local depth mode uses a translucent surface at local land zero. The nitrate terrain control remains independent.

- **Automatic** starts with Esri imagery. Repeated tile failures advance to MassGIS 2023, online USDA NAIP and CARTO light. PFAS then tries the bundled aerial. If sources run out, the data remain visible without imagery. Choose **Retry** to restart.
- Pick a source directly to keep it fixed. **Local NAIP → Zoom to coverage** shows the bundled photo around the three PFAS areas. Beyond that footprint the background is blank. Online mosaics can contain mixed acquisition dates.
- **Use for new figures and reports** starts new previews with the selected source at full opacity. Automatic runs the print recovery sequence independently. CARTO is for browsing and uses Automatic in print. You can override the choice in the studio.

### Figure and report basemaps · R10F.1

For a dependable three-area PFAS demonstration, choose **Local NAIP · PFAS AOCs** under Report basemap before generating the draft. The image ships with the demo and needs no external imagery service. The app itself still needs a web server. Interactive exploration tiles are separate.

Use the basemap selector in Figure Studio preview or PFAS report setup and preview. In Report Studio the selection applies to the location map and all analytical sheets. Figure edits inherit the report background. The setting lasts for the open workspace or preview.

- **Automatic** requests Esri World Imagery, retries once, then tries the local NAIP photo where the whole frame fits, MassGIS 2023 aerials and online USDA NAIP. A slow external service can trigger a fallback even when the interactive map works.
- Choose an individual source to keep it consistent. An explicit source stays selected on failure. Esri World Street Map and No basemap are also available. Local coverage is limited to the PFAS demonstration area.
- **Retry missing imagery** retries failed sheets while keeping successful ones and existing edits. Nitrate/chloride sheets have individual retry controls. If all sources fail, PFAS sheets retain a labeled schematic and the overview uses a grid. Nitrate/chloride export requires a background or an explicit No basemap choice.
- Open **Validate report → Map imagery → Show details** for per-map credits and request outcomes. Review mixed sources, acquisition dates and geographic alignment before issuing a report. Source labels describe the background, not the sample collection date.

See [imagery provenance and network behavior](ARCHITECTURE.md#figure-imagery) before using a nonpublic study area.

### Batch production and QA

Under **Reports → Site layer**, select AOCs 1–3, turn on **Batch production**
and choose **Create 24 figures**. Demo selects annual nitrate and chloride
peak sheets for 1997, 2007, 2012 and 2016. Change the years or add paired
tables for the latest sampling date in each year. Draw & pick also offers
batch production. Batch mode requests analytical sheets even for an area saved
as a location map. Every selected combination stays in the package, including
years with no results. A non-detect with a reported limit counts as a result.

The production review lists every sheet. Choose a row to inspect it. Reopen
**QA review** to see updated findings and download **QA CSV**. A layout score
of 100 and a Review status can coexist. The layout score only checks geometry.

- **Blocked** prevents set export for missing imagery or attribution, inconsistent
  or missing units, table collisions, covered symbols, missing or duplicate
  numbers, membership mismatch or a change to the planned batch chemistry/year.
- **Review** allows export. Check empty analytical sheets, leader conflicts
  and text below 9 points at the original 17 × 11 print size. These checks do
  not assess scientific adequacy or detect all visual readability issues.
- **Loading** waits for imagery. **Pass** means no blockers or review findings.

Partial gaps are informational unless **Expect results for every selected
group, analyte and year** is checked. Coverage counts reported results across
the requested station groups and analytes on each analytical sheet. A missing
result alone cannot tell us whether sampling was scheduled. The demo has
120 of 224 results (53.6%) and 104 gaps across 24 passing sheets.

**Show all locations** keeps the full network and labels. **Sampled locations
only** hides groups with no reported result. **Context locations** keeps those
groups as muted symbols without tables. All three use the same coverage
denominator. A paired table with one reported analyte stays visible.

Large runs are partitioned into PDF volumes targeting up to 32 sheets each.
A single index and its details stay together even when larger. Select, review
and export each volume separately. The PDF and QA CSV cover the current volume.
Individual sheet changes should be exported before closing the preview.

### Figure setup and layout

**Leader routing and review**. SiteLens places the tables, then compares
straight and bent leaders to multiple attachment points on each table edge.
It favors short, axis-aligned paths and tries to avoid tables, unrelated
station symbols and other leaders. Results are heuristic. Click the layout
score to review the findings. The score starts at 100, subtracts 25 per
overlapping table pair or table covering a station, and subtracts 10 per
leader conflict, with a floor of zero. Checks include clearance buffers.
A score of 100 indicates no detected geometry problems. Review readability,
basemap features, boundary visibility and scientific content separately.

**Edit leaders** shows hollow handles for adding bends and solid handles
for moving them. Double-click a solid handle to restore that leader.
**Reset leaders** clears manual bends for this layout. **Auto layout**
also releases locked tables. Save a setup to retain edits. Manual bends
remain at their sheet coordinates when tables move. Editing handles and
red review highlights never print. Leader warnings allow export while
table overlaps and covered symbols block it.

**Reports → Site layer** offers four demonstration polygons. North, East,
West and High density are illustrative groupings of USGS monitoring locations. They have no
regulatory status and do not delineate contamination. Check one or more areas
or click a polygon. Create the figures, review each tab and use **Export set PDF**
for a multipage file. Individual PDF and SVG files remain available.

To save a custom area, use **Draw & pick**, create a figure, enter a name in the
preview and click **Save setup**. Use a new name to copy a demo. SiteLens stores
the polygon, exact interval IDs, figure number, settings and manual placements in
this browser for Cape Cod v1.1. A new name creates a copy. Updating or removing
a saved item asks for confirmation. Clearing site data removes these setups.
They are not shared through GitHub. Use **Reuse settings** to apply the same
presentation to a different selection while keeping its own geographic layout.
Saved and demo selections are independent of live map filters.

Open **Reports → Create map figure** for a SiteLens 17 × 11 inch landscape sheet.
In 2D or Split, keep the central preset, select the current map view, click
opposite corners of a rectangle, draw a polygon or choose **Pick wells**.
Click a coordinate to toggle all eligible intervals there. **Edit boundary**
moves a vertex in two clicks. Explicit coordinate changes override the shape.
The boundary indicates geographic context and may exclude manually added wells.

Map filters are off by default. **Filter results** starts with all matching
groundwater positions across the network. The filter checkbox restricts the
eligible intervals within an existing selection. Map criteria select intervals,
while the figure independently chooses chemistry and dates from their history.
Counts cover both analytes in 1994–2017. Selection survives panel changes until
reload. Wider map context changes only the printed frame. Each callout groups
selected positions sharing the USGS station prefix and number. Dense analytical selections generate a sheet index and detail maps.

**Try AOC 4** under Reports → Site layer. The default set shows 52 groups
and 545 intervals in an index and seven detail sheets. Use **Detail content**
to choose chemistry or a two-date comparison across the set. Adjust
**Tables per detail** to change the partition before creating the figures.
An index frame represents the actual printed map extent. Adjacent extents
can overlap. Each station group and its selected intervals belong to exactly
one detail per area. The locator inset highlights that frame. An analytical
table still summarizes results per group. It does not list every interval.

Automatic mode keeps up to 12 paired or 15 peak tables on one page. Larger
paired selections use up to eight tables per detail. The partitioner favors
geographic gaps, landscape fit and similar counts. Check each page's layout
score and adjust density if needed. Location-only figures remain single sheets.
**Save area set** on the index saves membership, initial settings and capacity.
Per-sheet changes and manual placements can be saved separately with **Save
detail**. Review sheet numbering and content after individual page edits.

**Nitrate + Chloride** uses each station’s latest sampling date within the
chosen year or across 1994–2017. Dates can differ across stations. Choose
the shallowest (default) or deepest interval sampled that day. Each column
matches the interval, date and sample ID. **Previous date** looks back in
the same interval, including earlier years. Bold values are detections,
< marks a reported limit and a dash means unavailable. Single-analyte
figures show the highest detection for the chosen year or all years with latest date breaking ties.

Drag a box to lock its placement in the current preview session, double-click to release it or choose
**Auto layout** to reset all positions. Review leaders before exporting. Box
and symbol collisions block export. Both PDF and SVG embed the selected raster when present and retain vector annotation. Remote sources require network access. The scale bar uses Web Mercator ground scale at map center.

## SiteLens Intelligence

Choose **Intelligence → Take me underground** for a seven-chapter nitrate
tour. Pause or choose a chapter to explore at your own pace. Picking a
different interval opens its briefing. Use **Resume tour** to return or
the close button to return to your unchanged workspace. Reduced-motion
preferences start the tour paused and skip camera animation.

Choose a sampled interval and **Investigate this well** to see its full
history for the selected analyte. Eight nitrate intervals feature
prewritten AI-assisted interpretations. Other intervals and chloride
use calculated summaries. Expand the chart, review the original results
and compare other depths at the same coordinate. The trend worker uses
all groundwater intervals across the network. No exploration filters
apply inside this separate investigation. Dates, slopes and adjusted
p-values describe the observed period only. No external AI service is used.

## Trend analysis

Open **Analysis → Trend analysis → Run analysis**. Select a category
to isolate matching intervals and fit the map. Click a marker to cycle depths.
Arrows show significant trends. A double arrow marks opposing trends at different depths. Choose Show all to clear the filter. Switch to Map to restore concentrations. The panel uses all sampling years for the
selected analyte and depth band. Review the screening assumptions in
[Scientific methods](SCIENTIFIC_METHODS.md).

Choose **Rate of change** to map the largest absolute Sen’s slope at each location among matching intervals. Blue indicates declining concentrations and red indicates rising concentrations. The slider changes the color limits. **Significant only** restricts the map to adjusted p ≤ 0.05. Click a marker to inspect individual depths. Hover or focus a sample in the chart for its date and reported value. **Expand chart** opens a full-screen view.

### Trends in 3D

Run Trend analysis, switch to **Split**, then pick a marker with cameras
linked. Reopen **Analysis** if the panel collapsed. Choose **3D view →
Underground** to orbit the selected interval. Select a screen or a depth
profile row to inspect its full sampling history. The 2D marker summarizes
a location. Each 3D interval has its own direction or rate color. A purple
↕ in plan view can correspond to both orange ↑ and teal ↓ underground.
Profile rows marked Off fall outside the current trend display.

The same category, significance and rate controls apply to both views.
The interval count is network-wide, before camera clipping and isolation.
Use **Show all** and clear **Significant only** to compare all directions.
Return to **Map** for concentration display.

## Quick Plume

Open **Analysis → Plumes** in 2D. Try nitrate, 2016 and 0–5 m elevation (NGVD29)
using the suggested preset. Choose **All**, review the inputs and click
**Generate plume**. For a subset, pick points manually or select them
with a rectangle or polygon. Those shapes select locations only. The
model calculates its own extent. Edit the selection and regenerate to
check sensitivity to particular wells.

Each coordinate contributes its highest detected groundwater concentration
in the chosen year and band. Peaks can represent different dates and
depths. Missing and below-limit results never become zeros. Omitting
non-detects can bias predictions high. Review the excluded locations.

Inverse distance weighting defaults to power 2 and uses up to 12 nearest eligible
coordinates in local metric coordinates. Predictions require at least
three within the search radius (default 500 m) and stay inside the convex
hull of eligible points. Blank areas lack support. The model does not
account for barriers or groundwater flow. Contours are exploratory
estimates, not verified contamination boundaries.

Adjust colors, opacity and contour levels on the map. Saved configurations
are local to this browser and recompute when opened. Export GeoJSON for
input points and contour lines. Run `node checkidw.mjs` for numerical
checks and `OSG_URL=http://127.0.0.1:4861/OSG/ node checkplume.mjs`
against a running Pages build at that address for browser checks.

### Reading the surface

The histogram counts supported prediction nodes in 24 equal-width bins.
Its horizontal concentration axis stays linear. The color ramp beneath
it shows how those concentrations map to colors. Try Logarithmic to
separate low positive values, Quantile for relative rank, or Custom to
space chosen concentrations evenly along the ramp. Color changes leave
the IDW values and contour levels unchanged. Hover over the map to read
a prediction interpolated on the same triangles used for contours.

Automatic contours combine ten percentile levels with three evenly
spaced levels, dropping duplicates and endpoints. Spacing in µmol/L
uses multiples of the chosen interval. Alternatively enter a list of
levels. Up to 50 levels can be applied. Labels repeat where space permits.
The white outline traces the edges of fully supported cells. Open
contours can end there. Optional line smoothing rounds corners on
screen only. GeoJSON retains the original unsmoothed lines.

Under Model settings, Fine doubles the long grid dimension from 280
to 560 cells. Changing resolution resamples IDW and can shift contours
and coverage edges. It adds no sampling information. Saved plumes
retain their contour levels. Choose Automatic to update older saves.

### Plume cartography

Choose **Rounded** for adaptive levels snapped to convenient numbers.
Major labels take priority over minor labels and repeated values are
spaced apart. The floating legend starts collapsed on small screens.
**Grayscale map** lightens and desaturates the basemap only. **Round edge**
softens the white coverage outline without changing the mask. Disable it
to inspect the exact cell edges.

To change IDW power, use **Edit locations → Model settings**, select a
power from 1 to 3 and generate again. Higher powers give nearby wells
more influence. Compare runs with the same inputs, radius, resolution
and contour levels. The power is saved with the plume and recorded in
GeoJSON metadata. Older saves default to 2.

### Figure Studio · R9F

Open **Reports** on either map. Resize the panel by dragging its edge or
collapse it while navigating. To demo PFAS, start with unfiltered groundwater
and choose **AOC 1 · West → Generate preview**. Select additional AOCs to
produce a set. The three demo rectangles are illustrative, not regulated areas.
Clear them to draw or pick individual coordinates. Active filters apply even
when reusing a saved setup. Setups live in this browser. Check the current
screening choice and filters on reuse.

**Nitrate and chloride**. In Reports choose Draw & pick or Site layer, enable
analytical callouts and choose Presentation. Pick Executive presentation for
numbered tables without lines, or Engineering standard for perimeter tables
with leaders. Use Proximity to place tables closer to wells or Balanced for
a mix. In preview, adjust the style and use **Apply style to set** to repeat
it across a multi-sheet volume. Each sheet retains its own locations and
edits. Save setup includes the presentation. Check the selected paper size
and QA before printing. Nitrate and chloride retain their own interval
selection, paired results and comparison dates.

**PFAS**. Each table represents one coordinate. The default uses the shallowest measured
interval and its latest eligible sample, standard eight compounds and landscape
11 × 17 paper. **Two dates** matches site ID and depth. **Two depths** compares
samples collected on one date. See [selection rules](SCIENTIFIC_METHODS.md#pfas-figure-selection).
Black bold values are detections, gray shading marks detections above the EPA
tap water RSL, and an asterisk marks a non-detect with a limit above the RSL.
These are screening comparisons only.

**Navigation**. Wheel or pinch to zoom at the pointer. Use the percentage
field, preset list or zoom buttons for precise changes. Drag the background
to pan. Hold Space, use the middle mouse button or switch to Pan to drag
over tables safely. Use Fit selection for a selected location and table,
then Fit page to return. Drag the overview when zoomed in. Exports always
render the entire sheet.

**Presentation**. Perimeter with numbered markers and leaders is the default.
Choose Proximity or Balanced to use interior space. Select placement in setup
to plan page capacity. Changing placement in the preview preserves the sheet
contents and may use interior slots when the perimeter is full. Templates
apply placement and marker settings across the set. Turn Leaders off for
numbered identification. Short ticks connect offset badges to the exact
coordinate. Traditional and Well IDs use leaders. When a well ID has no clear
space along its leader the ID remains in its table. Hover highlights the pair.

**Editing**. In Select mode drag a table to lock it. Select a line to add
a bend, drag handles, double-click a handle to remove it, or choose an
attachment side. Rearrange preserves locks. Reset leader affects the
selection. Reset layout affects the current sheet. Ctrl/Cmd+Z and Ctrl/Cmd+Y
undo and redo. Save layout stores the set in this browser, separately from
Save setup. Restore layout matches coordinates, map frame and table dimensions
so new results can reuse the geometry without copying old values. The latest
save replaces earlier layouts for matching geometry.

**Review**. Inspect the sheet and QA CSV for sample issues, table overlaps,
obscured locations and leader conflicts. Crossings are warnings. Resolve
overlaps and unplaced badges before export. A schematic label indicates
missing imagery. Export SVG or PDF for one sheet, or a full set PDF.
More than 13 compounds requires additional sheets.

### Report Studio · R10E.2

Open **Reports → Report Studio** or [start in Cape Cod PFAS](https://murph-jacobs.github.io/OSG/pfas/#report).
From nitrate/chloride this switches datasets. Choose one or more of the three
demo AOCs, edit the title and select sections. Generate report opens a
full-screen draft with a page outline, zoom controls and temporary reviewer
notes. Use Print for browser printing or Save as PDF. Notes survive a return to setup for
the same selection until you leave Report Studio. The location map uses the report basemap with a labeled coordinate grid fallback.

This groundwater report uses **all** eligible samples within the selected
areas and active map filters. Figure Studio selects representative samples,
so totals can differ. The browser assembles drafts without calling a live AI service.

Choose Full investigation, Executive briefing or Technical review. Reorder
sections with the arrows and optionally include a linked contents page in the
preview. Page numbers update automatically. Area profiles generate one page
per selected AOC, ranking up to five compounds by locations above a screening
level, then by above-level result count. The default full three-area report has 23 pages. With the AI investigation briefing disabled it has 21.

Full investigation and Technical review include Detection frequency,
Concentrations and EPA levels, and Screening by area. Select any of these
individually for an Executive briefing. The area matrix shows exceedances
among locations with conclusive results for each compound. The executive
summary uses all sampled locations. Check denominators before comparing areas.

**Figure Studio maps and subsurface profiles** are included in Full investigation
and Technical review. Select the shallowest or deepest sample depth and
optionally include all screened compounds. By default, maps use the standard
eight PFAS or the single selected compound. The 13-compound set splits dense
areas across sheets. Open a Map page, choose **Edit figure**, make changes in
Figure Studio and select **Apply to report**. Edits stay with the same scope
and map settings until Report Studio closes. Use Sheet PDF or SVG for a
standalone figure. For mixed-size printing use Chromium Save as PDF and
check that the appendix sheets are 11 × 17 landscape and text pages are Letter.

Depth profiles show observed points, ordered west to east and spaced evenly.
The numbers refer to the default numbered map callouts. The profile includes
all eligible measured depths, dates and selected compounds. Map callouts
select one sample per eligible coordinate, so the two views can differ.

**Document preview** fits Letter pages and 11 × 17 landscape figures
individually. Choose Fit width or a percentage, scroll over the page to
zoom at the pointer, double-click to magnify or drag to pan. Expand preview
hides the side panels. Restore panels to see sheet coverage, depth rule,
compounds, screening criteria and imagery. Edit figure is in the details
panel, or the toolbar when the panel is hidden. Page changes return to Fit
page. Preview zoom never changes printed dimensions.

**Narrative style** offers Project manager, Technical and Data only. The
first two add editable paragraphs on the executive summary, AOC profiles
and findings pages. Open **Review narrative** in the toolbar to compare
a draft with its supporting measurements, edit the paragraph or restore
the original. Apply narrative updates preview and print. Edits remain in
memory for this selection and style until you leave Report Studio. Data
only omits the assisted passages and retains the original calculated text.

SiteLens selects AI-assisted wording prepared during development and inserts
facts computed locally. It sends no data to a language model and requires
no API key. Reviewer edits are labeled and are not automatically validated.

### Validate a PFAS report · R10F

In Report Studio, generate a draft. After maps finish loading, select **Validate report** beside Print. The dialog lists errors first, followed by items for review, passed checks and skipped checks. Expand analytical coverage for compound counts. Select a page link to inspect the corresponding evidence. After editing, run validation again.

- **Error** means a consistency check failed. Resolve it before relying on the draft.
- **Review** calls for judgment. For example, the three-area demo has 380 missing or incomparable results and 832 unresolved non-detects. These reflect the data available for screening. A missing basemap also prompts review.
- **Passed** applies only to the stated check. **Skipped** means the relevant content was omitted.

SiteLens recounts analytical results, compares selected criteria with the packaged EPA table, checks displayed draft passages, flags manual text, inspects current callout geometry and leaders, and verifies page and figure numbering. The source check uses sample identifiers and the import fingerprint. It does not establish publisher authenticity or check for newer screening tables. Prepared interpretations, reviewer edits, map readability and final print layout still need human review. Validation runs locally and does not change the report or block printing.
