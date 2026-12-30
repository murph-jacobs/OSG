# Developer guide · SiteLens

Start with [a working demo](DEVELOPER_SETUP.md). Pick a workflow below, reproduce its result, then replace one input at a time. The modules are application code. They have no published package API or compatibility guarantees. Review [reuse and attribution](#reuse-and-attribution) before copying components.

## Runtime architecture

```mermaid
flowchart LR
  V[Vite static site] --> A[main.tsx]
  V --> P[pfas/Workspace.jsx]
  A --> M[MapLibre]
  A --> C[Cesium]
  A --> W[Trend and plume workers]
  A --> S[Sections and intelligence]
  P --> G[PFAS location groups]
  G --> M
  G --> C
  G --> R[Report Studio]
  A --> F[Figure Studio]
  G --> F
  F --> E[Shared sheet geometry and editing]
  R --> E
  R --> D[Browser preview and print]
```

The dataset switch navigates between two HTML entry points. Keep the data contracts separate. Map and 3D views within a workspace share selections. Browser storage belongs to the current origin and profile. Report Studio edits live in memory. Git transfers neither.

## Where observations come from

```mermaid
flowchart TD
  U[USGS v1.1 originals] --> B[Python and local DuckDB]
  T[3DEP and vertical grids] --> H[terrain.py]
  B --> K[Six assets in data/processed]
  H --> K
  Z[Pinned snapshot or ZIP] --> K
  K --> V[Vite copies public/cape]
  V --> N[Nitrate and chloride workspace]
  P[USGS PFAS v2.0 CSV] --> I[core.mjs ingest and validate]
  I --> J[public/pfas/samples.json]
  Z --> J
  J --> G[PFAS workspace]
  L[EPA November 2024 tables] --> Q[pfas/epa.json]
  Q --> G
  G --> R[Scoped statistics and reports]
```

The snapshot path skips preprocessing. [INGESTION.md](INGESTION.md) explains the raw tables, hashes and coordinate conversions. [PFAS.md](PFAS.md) covers the separate PFAS schema. The map payload omits field duplicate rows. The prepared duplicate comparison comes from a separate [original CSV investigation](PFAS_INVESTIGATION.md).

## Find a feature

| Workflow | Start here | Integration contract and test |
|---|---|---|
| MapLibre selection and filters | [main.tsx](main.tsx), [criteria.ts](criteria.ts), [Filters.tsx](Filters.tsx) | Preserve source IDs, longitude/latitude order, coincident intervals and filter scope. Exercise checkfilters.mjs and checksplit.mjs. |
| Cesium and split cameras | [Globe.tsx](Globe.tsx), [PFAS depth](pfas/depth.mjs), [Vite](vite.config.js) | Port camera synchronization and selection together. Serve Cesium workers and assets. PFAS uses schematic land-relative depths. Check checkpfas-depth.mjs and check3.mjs. |
| Cross sections | [Transect.tsx](Transect.tsx), [sectionData.ts](sectionData.ts), [Section.tsx](Section.tsx) | Project selected intervals onto a transect and retain distances, corridor width, elevation reference and units. See checktransect.mjs. |
| Mann–Kendall and Sen slope | [trends.ts](trends.ts), [worker](trends.worker.ts) | Pass interval IDs and dated concentration rows to `analyze`. Preserve censoring, date eligibility and multiple-testing scope. See checktrends.mjs and scripts/validate_trends.py. |
| Plumes and contours | [plume.ts](plume.ts), [worker](plume.worker.ts), [PlumeMap.ts](PlumeMap.ts) | Feed `predict` matched coordinate/value pairs. Keep support masks when using `contours`. Run checkidw.mjs. A prediction boundary has no regulatory meaning. |
| Callouts and leaders | [geometry](studio/geometry.mjs), [styles](studio/leaders.mjs), [Editor](studio/Editor.jsx) | Supply projected page anchors, box dimensions and stable keys. Preserve manual locks. See checkselection.mjs. Older layout paths also use tableLayout.ts and leaders.ts, covered by checkleaders.mjs. |
| PFAS screening | [core](pfas/core.mjs), [model](pfas/model.mjs), [criteria](pfas/epa.json) | Keep result tuples, units, medium and source qualifiers. `screen` evaluates one result. `classify` summarizes a group. Run checkpfas.mjs. |
| Report validation | [audit functions](pfas/reportQA.mjs), [validation dialog](pfas/ReportQA.jsx) | Recount raw tuples independently from report summaries. Pass current sheet overrides and mounted report pages. Run checkreportqa.mjs and checkreports.mjs. |
| Automated reports | [report](pfas/report.mjs), [ReportStudio](pfas/ReportStudio.jsx), [ReportFigures](pfas/ReportFigures.jsx) | `summarize` deduplicates shared groups. `assemble` expands sections. The reader adds optional pages, notes, maps and print rules. Run checkreports.mjs. |
| AI-assisted interpretation | [narrative](pfas/narrative.mjs), [briefing](pfas/briefing.mjs), [pages](pfas/Briefing.jsx), [tour](Intelligence.tsx) | Separate computed facts from prepared text. The two-page investigation requires a matching release, rule, geography and scope. New data needs a fresh review. No inference service runs at request time. |

## Worked example · reuse callout placement

The quickest experiment for a GIS team is to isolate placement before integrating live imagery. Save this as a local .mjs file at the repo root and run with Node, or run the equivalent in a module test.

```js
import { slots, arrange, checks, routes } from "./studio/geometry.mjs";

const stations = [
  { key: "MW-01", point: [620, 470] },
  { key: "MW-02", point: [690, 510] }
];
const cells = slots({ w: 180, h: 122 }, "Perimeter");
const boxes = arrange(stations, cells);
if (!boxes) throw new Error("Split the sheet or reduce the selected set");
console.log(checks(boxes), routes(boxes));
```

1. Convert geographic positions into the sheet coordinate system first. See [reportingArea.ts](reportingArea.ts) and [pfas/plan.js](pfas/plan.js). The slot grid assumes SiteLens page dimensions. Adapt those constants for a different frame.
2. Size tables for actual content and fonts. Use [pfas/production.mjs](pfas/production.mjs) for event and interval selection where its USGS assumptions fit.
3. Check placement before routing. The initial checks use straight connections to box centers. Inspect final paths separately, including manual bends, overlaps and the printed result.
4. Compare dense, empty and coincident cases. Keep records that do not fit visible in coverage counts. Use the existing editor and [export code](studio/export.ts) if you need interactive changes and downloadable figures.

## Adapting the science

Read [SCIENTIFIC_METHODS.md](SCIENTIFIC_METHODS.md) before replacing inputs. Test a hand-checked small dataset with repeated visits, multiple screens at one coordinate, a non-detect above the criterion, a missing result and mixed depth references. Validate the units and datum before applying any comparisons. Never silently convert a non-detect to zero. Keep centimeters below a waterbody bottom separate from feet below land. Preserve the source and effective date of every screening table.

## Reuse and attribution

**No repository-wide software license is declared at D1.** Public access alone does not establish a license for internal reuse or redistribution. Confirm ownership and obtain the appropriate permissions before incorporating code in another project. No license has been selected by this handoff.

Direct npm dependency declarations at D1, grouped by the license metadata in [package-lock.json](package-lock.json), provide an initial review list.

| License | Packages |
|---|---|
| MIT | React, React DOM, both React type packages, Vite, jsPDF, svg2pdf.js, Prettier |
| Apache-2.0 | Cesium, TypeScript, Playwright |
| BSD-3-Clause | MapLibre GL JS |
| ISC | lucide-react, simple-statistics |
| OFL-1.1 | @fontsource-variable/inter |

For a release, inventory the resolved dependency tree with `npm ls --all --json` and review transitive licenses, bundled icons, fonts, notices and Cesium third-party assets. Vite copies Cesium license and third-party metadata. For preprocessing review [requirements.txt](requirements.txt), including DuckDB, openpyxl, pyproj, rasterio and their native dependencies. Scientific cross-checks may also require SciPy. Use your organization's approved software review process.

Track data and imagery separately. Retain USGS citations for [groundwater](https://doi.org/10.5066/F7DN448N) and [PFAS](https://doi.org/10.5066/P145WXTD) and the EPA references in [PFAS.md](PFAS.md). The PFAS metadata identifies CC0. Preserve terrain and datum grid provenance from [terrain.py](scripts/terrain.py). Review Esri, CARTO and underlying provider terms for display, printing, caching and redistribution. Keep attribution visible. Review outgoing requests before using sensitive locations. Files served by a static host are accessible to anyone with access to that host.

## LP2 landing cutaway

The landing page loads landingScene.js separately from both GIS workspaces. It draws a stylized 3D illustration with Three.js. If WebGL fails, landingCanvas.js projects the same volume using Canvas 2D. Both renderers use landingRotation.js and the same controls. Reduced motion starts paused. Data saver offers an explicit load button. The static image remains while loading. The aerial texture is a north-up crop of Esri World Imagery centered on MA-SDW 475. The 25 selected locations match the original hero. Spatial selection favors visual separation in the opening view.

Each heroWells.json entry holds normalized east and south coordinates and a list of [top feet, bottom feet, maximum detected nitrate in µmol/L]. A negative value indicates no detected result. The 64 intervals come from the Cape Cod screen and result exports. The approximate normalized offsets from (-70.54443438, 41.63878319) use 83,280 and 111,080 meters per degree, scaled by 0.53/735 and −0.532/735 respectively. The illustration separates the surface from the interval layer and enlarges short screens. Use the app to read actual depths.

Run `OSG_URL=http://localhost:4399/OSG/ node checkrotation.mjs` to exercise mouse, keyboard, emulated touch, idle resume, reduced motion and WebGL context loss.
