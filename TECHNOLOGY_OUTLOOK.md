# SiteLens technology outlook

## Current direction · Dataset discovery before Blender

The next proposed assignment is [DI0 · Dataset discovery](DATA_INTEGRATION_PLAN.md). The owner identified a candidate package. No data has been provided or assessed. Complete orientation and wait for direction before processing. Keep VR2 paused. DI1–DI5, CSM work and the pilot remain proposals. RR7 is live. RR8 and SM9.3 remain deferred.

**Research proposals only.** Preserve RR7 as the working demonstration. RR8 and SM9.3 remain deferred. See the [VR0 strategy](VR0_BEYOND_THE_SURFACE.md) and [two proposed roadmaps](VISION_ROADMAPS.md) for owner review. Neither website nor model implementation is approved.

## What already works

MapLibre GL JS supports geographic mapping. CesiumJS supports terrain, underground views and flight. Three.js powers the homepage illustration. React, TypeScript, JavaScript and SVG support applications, analytical graphics and reporting. Python supports preparation and independent checks. ReportLab produces the companion PDF, Graphviz supports model diagrams, Playwright verifies browser workflows and FFmpeg supports film production. See [architecture](ARCHITECTURE.md), [scientific methods](SCIENTIFIC_METHODS.md) and [media recovery](VIDEO_PRODUCTION.md).

## Research priorities

Order reflects the opportunity for SiteLens. Each investigation should begin in isolation. Adopt a dependency only if it improves an existing workflow or enables a verified new one.

| Priority | Candidates | Question and initial test |
|---|---|---|
| 1 | VTK, PyVista, vtk.js, ParaView | Can staff inspect a volume using movable slices, clipping planes, voxels, isosurfaces and threshold controls? Prepare a known test volume in Python, check sections and volumes independently in ParaView, and compare vtk.js with Cesium rendering of exported geometry. Test alignment, browser memory and frame times. |
| 2 | LoopStructural, GemPy | Can geologists correlate boring logs, contacts, aquifers and confining units while exposing alternative interpretations? Compare both engines on identical contacts, including withheld observations. Investigate public logs before claiming Cape Cod geology. |
| 3 | Blender, Blender Python API, glTF and GLB | Can one georeferenced scene support cinematic illustrations, reproducible cutaways and browser assets? Test dimensions, local origin, orientation, vertical datum and object IDs after export to Three.js or Cesium. Keep source geometry and scientific metadata separately. |
| 4 | USGS MODFLOW 6, FloPy, MODPATH | Import an existing professionally prepared flow model first. Verify heads, units, budgets and compatible particle tracks. Later consider capture zones, travel times, transport, pumping, extraction and injection scenarios. Require suitable calibration, recharge, boundaries and hydraulic properties. PFAS transport needs additional process assumptions. |
| 5 | DuckDB, DuckDB-Wasm, Apache Arrow, Parquet, GeoParquet | Benchmark browser filtering, historical aggregation and reporting-limit queries against known results. Measure download, memory and latency. Keep statistical inference and censored-data rules independently testable. |
| 6 | GSTools, PyKrige | Compare kriging, variograms, anisotropy, conditional simulations and exceedance probabilities with existing estimates. Use spatial holdouts. Distinguish prediction variance from total uncertainty. Consider candidate sampling locations alongside objectives, access and geology. |
| 7 | deck.gl | Benchmark large point sets, hexagonal summaries, time filters, animated paths and custom GPU layers with MapLibre. Keep native layers where they perform well. |
| 8 | D3.js, Observable Plot, Plotly.js, Quarto | Prototype linked time series, chemical fingerprints, depth heatmaps, distributions and completeness matrices. Test reproducible technical appendices in HTML, PDF and Word alongside the existing report. Similar chemistry alone cannot establish a common source. |

## Additional options by need

- **Reality capture.** OpenDroneMap for photogrammetry, PDAL for LiDAR processing and Potree for point clouds. Compare with Cesium 3D Tiles before adding a viewer. Test survey registration and uncertainty before estimating excavation or stockpile changes.
- **Spatial infrastructure.** QGIS for desktop interoperability, PostGIS for spatial queries, PMTiles for self-hosted maps, GDAL and Rasterio for imagery and terrain, GeoPandas and Shapely for spatial processing and geometry checks.
- **Engineering context.** IfcOpenShell for BIM and Open CASCADE for solids. Investigate OpenSees for structural or geotechnical response only if a project requires it.
- **Scientific computation.** SciPy for numerical methods and optimization, statsmodels for statistical and temporal analysis, PHREEQC for geochemistry and OpenGeoSys for coupled subsurface processes.
- **Scale.** Zarr for chunked multidimensional data and WebGPU for demanding rendering or computation. Test browser support and preserve a fallback.

## Proposed architecture and scientific boundaries

Start with public data and preprocessed files on the static demonstration site. Evaluate Cesium for geographic context, PyVista for geometry, vtk.js for detailed inspection, LoopStructural for interpreted geology and Blender for presentation. Compare alternatives before combining them. Defer simulation and enterprise integration initially.

A future enterprise source could be EQuIS EIA exports into Microsoft Fabric in Azure **or** the internal warehouse feeding Fabric Gold. Either could map into the canonical SiteLens model. Both remain proposals. The reference model is isolated and the production applications retain their existing readers. Curated Parquet data could support DuckDB queries. Python processing could supply scientific meshes and volumes to the visualization, interactive reporting and film workflows. Review access controls before any private deployment.

The long-term conceptual site model could combine ten independently visible layers.

1. Terrain, imagery, buildings and infrastructure
2. Borings, wells, screens and analytical intervals
3. Geological units, contacts and bedrock
4. Water table, aquifers, aquitards and gradients
5. Measured chemistry, source hypotheses and estimated distributions
6. Modeled flow and contaminant migration
7. Potential exposure pathways and receptors
8. Remediation systems and excavation
9. Data gaps, uncertainty and alternative interpretations
10. Historical observations and simulated future scenarios

Identify **measured, interpreted, interpolated, simulated and illustrative** objects with persistent text and shape cues. Retain provenance, units, coordinates, depth references, qualifiers, assumptions and limitations. Local depths alone do not define shared elevations. Label synthetic scenes prominently. Never imply that an illustration validates a plume, exposure pathway or remedy.

## Adoption and licensing

Prefer public-domain or permissive MIT, BSD, Apache 2.0 and ISC options where suitable. Verify the exact release, dependencies, notices, data rights, hosted service costs and distribution model before adoption. Review MPL, LGPL, GPL, EUPL and AGPL obligations, including integration and network use where applicable. In particular compare LoopStructural and GemPy licensing, distinguish Blender software and extensions from original rendered assets, and check Quarto's bundled tools. Open source still carries obligations. No licensing clearance is implied.

## Beyond the Surface

Follow one fictional industrial site from the surface to bedrock, through the interpretation of groundwater and contamination, and into a discussion of possible remedies. Introduce the working demonstration in the communication chapter. The [VR1 storyboard](VR1_STORYBOARD.md) puts optional technical explanations behind the questions that motivate them. Keep funding requests, internal costs and confidential material in a separate internal briefing. No dates or benefits are committed.
