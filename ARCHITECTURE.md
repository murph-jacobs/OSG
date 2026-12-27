# Current implementation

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
