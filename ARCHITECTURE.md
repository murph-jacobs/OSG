# Current implementation

## Gelman Sciences · DI4

The [shared selector](DatasetIdentity.tsx) routes to `app.html`, `pfas/` and `gelman/`. The [Gelman workspace](gelman/main.tsx) reads a checksum-pinned gzip snapshot. Its [exporter](scripts/export-gelman.mjs) checks a read-only DI3 SQLite build, groups independent histories by station and adds local Census roads and water. Only the browser snapshot is deployed. The [setup script](scripts/setup-gelman.mjs) restores that file for development.

The 2025 demonstration selection from [Michigan EGLE](https://www.arcgis.com/home/item.html?id=7b30bbde36384b218f074b6b2c91c6a3) includes 396 location rows grouped as 393 stations, 349 derived screens, 3,736 geological intervals, 22,640 water readings and 25,718 1,4-dioxane observations. Source credits include The Mannik and Smith Group and RockWare. The backdrop uses 2024 U.S. Census Bureau TIGER/Line roads and area water for Washtenaw County.

[MapView](gelman/MapView.tsx) renders Michigan South coordinates in feet (EPSG 2253) and orthographic bore columns. [Analysis](gelman/Analysis.tsx) displays histories, geological intervals, reported screens and a section of two to six stations. Dates can differ across stations. A screen midpoint indicates approximate placement only. Section columns share an elevation scale and use equal spacing with distances labeled. No contacts or plume are inferred.

## Reporting Reimagined

The [homepage preview](reportPreview.js) loads when #reporting approaches the viewport. It shares the report’s study module, projected positions, peak calculation and fragment serialization. It presents five locations and three compounds. The analytical table pairs the PFOS peak with the PFOA and PFHxS peak at 213 and 214. Where all three peaks coincide, the second column shows the sample near 97 feet. Compact layouts retain all five numbered pins and show only the selected callout. Report, chapter and PDF links work independently of preview loading.

The [report entry](reports/cape-cod-pfas-2022/) is a standalone Vite page. Its [build module](reports/cape-cod-pfas-2022/study.mjs) checks the RR1 source hash, runs the PFAS validator and selects the five M01 profiles by date, medium and location. It orders the samples by local depth and compiles a small subset into the page. Restore the [demo snapshot](DEVELOPER_SETUP.md) before building. A source revision requires reconciliation with the narrative and tests.

The browser uses authored chapters, selection-dependent findings, local Inter fonts and the same georeferenced aerial raster as the PFAS workspace. The location diagram and table remain available if the image fails. Navigation uses URL fragments for findings, location cards and the 11 guided views in Profiles.jsx. The charts and laboratory dialog use the same result tuples and sample identifiers.

AnalyticalMap.jsx uses aerial.mjs to share the study map’s Web Mercator raster coordinates. Each resize updates the raster crop, numbered markers, scale and leader lines together. Three URL fragments select the peak, depth and compound views. The laboratory dialog accepts the same sample objects as the profiles. The ReportLab generator in edition.py reads study.mjs and projects the same coordinates onto a landscape page for Figure 1A. Only the built edition belongs on Pages.

The Figure 1A explorer embeds all 1,988 result tuples for the 71 selected samples. MapControls.jsx provides the options. mapModel.mjs calculates findings, retains tied detections, matches actual samples in common nominal depth bands and validates fragment parameters. Compare depths orders the two locations west to east. The multi-compound box uses one location and two actual depths, preserving column order on reload. A change of location uses the same depth bands when available. The filter hides bounds in the display only. The text and laboratory cards use the same data, without a live language model. The QR destination retains the unfiltered PFOS view.

Screening.jsx shows both detected contributions and strict upper bounds. The report build calls pfas/hazard.mjs on every selected sample and retains component data for the six unresolved results. Counts come from the complete selection. The detected-only display never changes classification.

Section.jsx computes approximate cumulative horizontal distances on a local tangent plane and rotates the five positions with the georeferenced NAIP image for the guided views. HTML sample buttons share the SVG projection. All vertical positions use local depth at two CSS pixels per foot. Camera transitions respect reduced motion. The standalone report uses preset views without loading Cesium or the application flight planner. This entry has no runtime data service, AI call, WebGL requirement or connection to the user's saved reports.

## Reference model boundary

The [architecture explorer](architecture/) illustrates the live public flow and two alternatives for a future enterprise deployment. EQuIS EIA reports would pass through Microsoft Fabric in Azure to the canonical model. Alternatively the internal warehouse would feed a Fabric Gold layer mapped to that model. Gold views are specific to the warehouse example. Neither proposed integration operates here.

The [implementation guide](https://murph-jacobs.github.io/OSG/model/) uses model/index.html, model/model.js and model/model.css with the shared Methods stylesheet. Its six interactive ERDs read public/model/model.sql. The RC2 generator scripts/canonical.py writes SQL and vectors and tests both public loads in memory. Run regeneration in an isolated checkout when assessing reproducibility.

The 30-table reference design is independent of both runtime data readers. The mapped_result view binds a sample to its specific position. Retain batch and station checks, raw depth and coordinate text, lab limits, event membership and source provenance. Preserve existing saved identifiers and flight ordering in any future adapter. Demo composite keys and lab groupings need replacement with governed identifiers for refreshes.

[Orientation](CODEX_START_HERE.md) · [Deployment](DEPLOYMENT.md) · [Guide architecture and checks](docs/README.md)

The public build has separate entry points for the landing page, app.html, pfas/, docs/, methods/ and model/. The [methods edition](methods/README.md) imports the HI calculator and historical heads, reads public interval tests and uses the same chapters for print. The guide combines Quick Start with chapters.js, analysis.js, studio.js and reports.js through docs/topics.js. Its web interface lives in docs/web.jsx. Shared build chunks can change across entries. Preserve the published assets outside main.

Science.tsx renders contextual method summaries via portals in the active dialog or document, with references to the public chapters. The groundwater illustration and list use head1995.json. Cards consume context from the workspace and never write to the scientific engines or saved configurations.

MapThemes.tsx composes display snapshots and validates stored themes per dataset. Land.tsx draws ordered layer styles into a shared overlay. liveBasemap.ts applies imagery adjustments to MapLibre and Cesium. Nitrate 2D symbols use circle and signed-distance square layers, and PFAS uses HTML markers. No theme service or API key is required.

MapStudio.tsx hosts shared layer controls and camera presets. The workspace supplies its own monitoring details, scene controls and camera callbacks. Land.tsx owns relief and overlay state, and liveBasemap.ts owns imagery preferences. Layer search and visibility do not modify analytical inputs.

[Terrain and environmental layers](TERRAIN.md) use Land.tsx for lazy grid decoding, terrain provider, environmental geometry, hover identification and shared 2D/3D overlays. scripts/land.py refreshes the optional display assets.

`liveBasemap.ts` supplies a shared browser store and subscriptions for MapLibre and Cesium. Provider changes replace imagery in place. Each view removes its own listeners on teardown. Only preferences persist. The active fallback is transient. `BasemapGallery.tsx` exposes these controls, and `sheetImagery.ts` handles separate print requests.

SiteLens is a static React and TypeScript application built with Vite. Python and DuckDB prepare data offline. Interaction and modeling run in the browser.

| Area | Entry points | Responsibility |
| --- | --- | --- |
| Data | scripts/build.py, scripts/schema.sql, scripts/checks.sql, scripts/terrain.py | Verify inputs, normalize observations and generate terrain |
| Packaging | vite.config.js | Copy six processed exports and Cesium resources into public, proxy development tiles |
| Exploration filters | Filters.tsx, criteria.ts | Query individual samples and intervals, draw areas, store named criteria |
| Intelligence | Intelligence.tsx, Globe.tsx, TrendChart.tsx | Curated narratives and computed interval summaries in an independent full-network scene, with chapter camera transitions |
| Workspace | main.tsx | Group coordinates, filter records, synchronize cameras and selection, prepare plume inputs |
| Exploration | Explore.tsx, Symbology.tsx, Globe.tsx | Filters, symbols, depth exploration and Cesium rendering |
| Sections | Transect.tsx, sectionData.ts, sectionProfiles.ts, Section.tsx | Draw, project, derive profiles and inspect intervals |
| Figures | Callouts.tsx, SavedSections.tsx, Report.tsx | Annotations, persistence and PDF/SVG output |
| Plumes | Plumes.tsx, plume.worker.ts, plume.ts, PlumeMap.ts | Selection and settings, background prediction, numerical routines and map overlays |

The worker receives coordinate/value pairs and model settings. The grid drives colors, hover estimates and contour extraction. MapLibre displays the raster below a canvas overlay of observations, lines and labels. Keep expensive model fitting outside the render loop.

Saved configurations use browser storage. Plumes use `sitelens.idw.v1` and recompute when opened. A different browser profile or origin can have different saves. Git does not transfer them.

Production uses the `/OSG/` base path and fetches Esri and CARTO tiles directly. Vite proxies development tiles. Diagnose external requests separately from WebGL and overlay rendering.

## Figure imagery

[The shared loader](sheetImagery.ts) consumes the EPSG:3857 rectangle from reportingArea.ts. It shares matching in-flight requests, cancels unused requests and checks image decoding and dimensions. Automatic Esri attempts each have 4.5 seconds. Other attempts have 10 seconds each. Explicit remote sources retry once. Only failed requests are resubmitted on manual retry. Successful sheet images are held in memory. The report validator checks credits and image elements, not pixel content, currency or survey accuracy.

The local background is a public-domain USDA NAIP mosaic served by [USGS The National Map](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer). The unmodified [JPEG request](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=-7851300,5105700,-7847300,5108100&bboxSR=3857&imageSR=3857&size=3000,1800&format=jpg&f=image) covers the PFAS AOCs at 3000 × 1800 pixels. A 0.75 pixel per projected meter scale and north-up Y inversion map complete sheet extents into this image. The mosaic can change. Use the digest-pinned copy in the Pages snapshot for reproduction. Do not infer acquisition dates from the service update date.

[MassGIS spring 2023 orthophotography](https://www.mass.gov/info-details/massgis-data-2023-aerial-imagery#use-and-restrictions) uses the [state tile service](https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/orthos2023/MapServer). The client combines adjacent Web Mercator tiles and crops to the same rectangle. An incomplete tile set fails the whole sheet. No Esri or MassGIS tiles are bundled.

Online exports disclose the requested extent to the selected services. Automatic recovery may use server.arcgisonline.com, tiles.arcgis.com and imagery.nationalmap.gov. Verify provider terms, any additional attribution required for the area and corporate network policies. Local NAIP and No basemap avoid external requests for that figure, but the underlying interactive map can still request tiles.

## Planned CSM architecture

Build reusable scientific models upstream of rendering. Preserve source IDs, dates, units, horizontal and vertical references, quality flags and measurement support (point or interval). Record conversions separately. Each derived surface or volume should identify its input subset, method, parameters, version, validation results, uncertainty and spatial coverage. Keep expert edits and their rationale separate from observations.

Begin with a groundwater surface for one compatible event and hydraulic unit. Share the same supported geometry and gaps across 2D contours, 3D, sections and exports. Chemistry filters must leave hydraulic inputs unchanged. Apply vertical exaggeration only at display time. A gradient alone cannot establish flow paths. Require a hydrogeological basis for flow interpretations.

Persist model references and display choices independently. Flag missing or changed inputs on reopen. Keep processing local where feasible and benchmark larger grids before choosing additional infrastructure. See [product vision](PRODUCT_VISION.md#interactive-3d-conceptual-site-models).
