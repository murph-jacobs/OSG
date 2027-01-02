# SiteLens roadmap

## Current direction · DI4 public application review

[Gelman Sciences](https://murph-jacobs.github.io/OSG/gelman/) is the third SiteLens application. The owner approved the complete DI4 browser dataset for public review through GitHub Pages. All three applications share a dataset selector. Preserve the Cape Cod readers and isolated SM9.2 reference. See [application architecture](ARCHITECTURE.md), [setup](DEVELOPER_SETUP.md) and [deployment](DEPLOYMENT.md). Keep source archives, database files and internal evaluation material separate. DI5 and VR2 remain paused. RR7 is live. RR8 and SM9.3 remain deferred.

The owner approved the broader [VR0 · Beyond the Surface](VR0_BEYOND_THE_SURFACE.md) narrative. The [VR1 storyboard](VR1_STORYBOARD.md) has been reviewed by the owner. Lead with one fictional industrial landscape and seven themes. Keep the Cape Cod comparison in Reporting Reimagined. Read the [VR and CSM roadmaps](VISION_ROADMAPS.md) and [technology outlook](TECHNOLOGY_OUTLOOK.md). VR2, public implementation, scientific modeling and the pilot await separate approval. RR7 remains live. RR8 and SM9.3 remain deferred.

## Reporting Reimagined · RR7 homepage presentation

RR0 established the [writing guide](REPORT_NARRATIVE_GUIDE.md) and [six sample passages](RR0_PFAS_NARRATIVES.md). The owner approved third-person consulting language throughout and the roles of samples A, B and C. Question-led exploration (C) is a priority.

RR1 defined [PFAS at depth](RR1_PFAS_REPORT.md) and the [investigation and report design](RR1_REPORT_DESIGN.md). The seven chapters follow 71 groundwater samples at five M01 installations over September 19–21, 2022. The central example follows two non-detects at MA-MIW 215 to the deeper detections. The manuscript and storyboard are drafts. Technical review remains open.

RR2 delivered the [interactive preview](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/) with a numbered aerial map, two executive findings, the study area, location cards and Table 1. Ask reviewers what the similar maxima at 211 and 214 conceal, and what they can infer after seeing the two non-detects and the next two results at 215.

RR3 delivered [linked analytical figures](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#profiles) with four depth comparisons, three compound profiles at 214, the deeper detections and full profile at 215, and laboratory cards throughout those figures.

RR4 delivered the [interactive section](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#section) and four guided underground views with linked laboratory cards.

RR5 completed the seven interactive chapters with the [Hazard Index range](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#screening), six unresolved sample calculations, linked follow-up options and method limitations.

RR6 paired the interactive demonstration with the original companion PDF and direct figure links.

RR6.1 added [Figure 1A](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#analytical-map) with five peak callouts, paired depths, multiple compounds and access to the laboratory records. [Edition 02](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/SiteLens-PFAS-at-Depth.pdf#page=4) adds a landscape exhibit on page 4. Ask reviewers whether they can identify where the higher concentration changes sides between 211 and 214 as sample depth increases.

RR6.2 added [customizable analytical boxes](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#map-compounds), all 28 compounds, selectable pairs of locations and depths, a detections-only display, shareable views and calculated findings in Figure 1A. Ask readers to compare PFOS with PFOA near 97 feet and share the view supporting their interpretation.

RR7 introduced [Reporting Reimagined](https://murph-jacobs.github.io/OSG/#reporting) on the homepage. Five monitoring locations, three compounds and two measured depths per location connect directly to Figure 1A. The section links to the interactive report, Edition 02 PDF, guided section and Hazard Index. Ask readers to switch compounds at 214 and explain which sample had the highest detection.

**Deferred by owner decision.** Revisit the [RR8 repeatable authoring plan](RR8_AUTHORING_PLAN.md) after stakeholder feedback. It covers RR8.0–RR8.7 and the candidate November investigation. No subsequent milestone is approved. No enterprise adapter or runtime AI service is required for the example.

## Product direction · Demonstrate and listen

PM2.2 captured 16 Flight Studio angles. PM2.3 added the V7 film. PM2.4 added Flight Studio, PFAS Hazard Index and chloride curtain showcases. PM2.5–2.6 added capability navigation and an interactive Explore page. PM2.6.1 added focused 3D and a multi-well cross-section demonstration. PM2.7 added interactive interpolation, trends and PFAS screening to Analyze. PM2.8 added Deliver with interactive Figure Studio layout and Report Studio previews. PM2.8.1 added the interactive PFNA color legend and a font-embedded sample PDF. PM2.9 added discovery cues across all six showcases. PM2.10 and PM2.11 connected the demos to a six-example output gallery. PM2.12–13 added Under the Hood, a resource footer and an architecture explorer with two alternative enterprise sources. PM2.14 added interactive source records and model tests. PM2.15 aligned the homepage cards and added compact navigation with all desktop links. The [V7 production backup](VIDEO_PRODUCTION.md) preserves the five-minute master, edit sources and audio separately from the website.

SM9.2 remains the latest model milestone. No development is queued for automatic execution. Recommended next step is to show SiteLens to environmental SMEs, GIS practitioners and project leads. Collect questions, a concrete decision they want to make and a potential pilot site.

- **Deferred** — SM9.3 compatibility adapters. Revisit with owner approval when a pilot or technical review warrants it. Follow with isolated scientific and spatial comparisons before discussing migration. The public demo can continue using its existing readers.
- **Optional** — A short illustrated implementation walkthrough or UG4 complete printable user manual if audience feedback warrants either.
- **Longer term** — Reviewed lithology, aquifers and 3D conceptual site models. See [vision](PRODUCT_VISION.md).

## SM9.1 · Compatibility assessment

In-memory checks retained 60,741 results and reproduced PFAS screening classes. Spatial identity, source fidelity and survey provenance drove RC2. See [handoff](HANDOFF.md) for migration risks.

## SM9.2 · Enterprise readiness

RC2 adds explicit sample positions, source lineage, laboratory test revisions, original elevation fields, transformation review and water survey membership. Both reference releases reconcile. Compatibility adapters are deferred.

## SM9.0.1 · Data model documentation

Shared Scientific Methods styling, interactive source flow, three SQL-backed relationship diagrams, audience paths and printable implementation guide. Enterprise integration and compatibility testing remain future work.

## Scientific methods and Flight Studio history

SM1–SM7 documents the two public snapshots, scientific choices, validation results and implementation review. See [Scientific Methods & Validation](https://murph-jacobs.github.io/OSG/methods/). SM8 adds contextual science cards for both applications and Flight Studio. SM9 introduces a reference canonical model. Private EIA and Gold validation remains a future pilot task.

FL6E completed. Keep nitrate transects measurement-only. Consider numeric peak labels and outlines for elevated measured intervals. Revisit interpolation with denser independent profiles.

FL6D.2 adds temporary one-click flight presets to both planners, including the chloride transect and side-view curtain in QW2016.

FL7A adds an optional 3D concentration curtain to the fixed-elevation chloride demonstration. The section represents an estimate along one route only.

FL6D.1 refines chloride shading and contour labels in the existing demonstration while retaining the original support mask and cell values.

FL6D adds optional experimental chloride interpolation to the QW2016 demonstration at fixed elevation. Nitrate, PFAS, drawn paths and terrain-following flights remain measured-only pending separate evaluation.

FL6A adds optional detection halos with adjustable intensity in both flight datasets. Interpolation remains future work.

FL5 adds a collapsible concentration legend to both flight transects. It leaves sample classification and flight progression unchanged.

FL4B.1 keeps visible PFAS stops in route order and flags the nearest measured fallback within ±5 m when no sample qualifies within ±2 m.

FL4B brings the FL4A West–Central–East route and user-drawn paths to PFAS with single-compound readings. Screening and Hazard Index flight modes remain future work.

FL3C.3 adds analytical hover cards and a depth profile to the interactive transect.

FL3C.2 prioritizes visible stops in route order and retains the approaching interval until the final 5 m or the visibility margin.

FL3C.1 adds well identifiers, measured readings, a gold inspector column and three transect heights to Flight Studio.

FL3B limits automatic flight cards to upcoming stops visible in Cesium. Manual inspection retains directional cues.

FL3A.1 connects the flight inspector to the selected sample with a gold reticle or directional cue while preserving camera motion and analytical colors.

FL3A adds a synchronized analytical cross-section, numeric readings ahead and behind the camera, and point inspection to both Flight Studio vertical modes.

FL2 adds fixed depth below terrain, optional slowdown at qualifying stops, rounded custom routes, saved paths and an interactive interval profile in the nitrate/chloride Flight Studio. Evaluate the demonstration before extending to other datasets.

UX12 extends the dark hover and hybrid inspector to nitrate and chloride in 2D, 3D and Split, including the depth profile.

UX11D.1 keeps the dark hover preview and pairs a dark summary with light analytical rows in the pinned PFAS inspector.

[UX11C](SCIENTIFIC_METHODS.md#ux11c--pfas-sample-cards) adds groundwater Hazard Index cards on the map, 3D points and depth profile. Run `node checkmixture.mjs` with OSG_URL pointing to the Pages preview. The [UX11D map](SCIENTIFIC_METHODS.md#ux11d--hazard-index-map) adds coloring, sample filtering, legend counts and Saved Views. Run `node checkhi-map.mjs` against the assembled Pages release and live PFAS route via OSG_URL.

Requested follow-up for later: bring the interactive hover cards and expanded inspector to the nitrate/chloride map with dataset-specific measurements, depths and qualifiers. Additional Quashnet surfaces are deferred.

UX10D extends the same historical survey to 3D and Split with a translucent surface. Preserve the shared triangulation and [vertical calibration](VERTICAL.md). Run `node checksurface3d.mjs` with OSG_URL set to the Pages preview and inspect the two screenshots.

UX10C.1 links Underground pan and zoom in both directions in nitrate/chloride Split. Keep MapLibre echo suppression and independent orbit. PFAS shares navigation automatically. Run `node checkunderground-link.mjs` with OSG_URL set to the Pages preview.

[UX10C](SCIENTIFIC_METHODS.md#ux10c--groundwater-elevation-preview) adds optional 27 September 1995 nine-well contours to the nitrate/chloride 2D map and the map side of Split. Preserve the mask, survey date, original NGVD 29 values and independent chemistry filters. Quashnet stays separate.

## Conceptual site model program

The [CSM vision](PRODUCT_VISION.md#interactive-3d-conceptual-site-models) guides design. These phases are proposals subject to data and review.

1. Audit groundwater events, validate surfaces and compare contours across views. Evaluate gradients and time changes separately.
2. Support construction details, imported boring logs and observed lithology columns. Investigate additional public geological evidence.
3. Validate interval-based concentration estimates with qualifiers, sampling dates and uncertainty before showing nested 3D plume surfaces.
4. Combine parallel transects, interpreted geological solids, infrastructure, sources, pathways and receptors in an interactive cutaway.
5. Carry evidence, legends and caveats into annotated figures, presentations and Report Studio.

## UX9

UX9 adds PFAS Views and extends nitrate/chloride views with layer and display settings. Browser storage is separate per dataset. Earlier Cape views retain their original fields. Test reload and camera restoration with node checksavedviews.mjs and OSG_URL set to the Pages root.

## UX8

UX8 shows analytical flags and lab limits in both sample inspectors. Run node checkqualifiers.mjs with OSG_URL set to the Pages root. See SCIENTIFIC_METHODS.md for the distinction between bounds and laboratory limits.

## UX7

UX7 filters 3D classes by interval in both datasets. Split keeps the 2D location rule. Run checkintervals.mjs with OSG_URL set to the Pages root. See SCIENTIFIC_METHODS.md for aggregation rules.

## UX6

UX6 adds optional concentration colors and matching SVG/PDF keys to analytical figures in both datasets. See README for the result basis. Run checkfigurecolors.mjs with OSG_URL set to the Pages root.

## UX5

UX5 adds sample-type symbols and a key in both workspaces. See README for codes and shared-coordinate behavior. Test with checktypes.mjs and checkgeology.mjs using OSG_URL. Concentration and screening colors are unchanged.

## UX4

UX4 adds 15° vertical-axis turns (Shift for 5°), N to face north and separate 5° tilt controls to both 3D and Split. Run checkangles.mjs against both workspaces.

## UX3

UX3 separates Overview (84° down, north up) from Oblique (28° down, 32° heading) in both workspaces. The nitrate saved-view key remains Network. Run `node checkangles.mjs` with OSG_URL pointing at the Pages preview for both 3D and Split, then `node checknavigation.mjs` for PFAS gestures. UG4 remains on hold.

## UX2

UX2 adds Home beside Split in both workspaces. Home recovers navigation, exits cutaway and focus, shows the network and keeps analytical filters. Reset in the camera menu still restarts only the current perspective. Set OSG_URL to the Pages preview root and run `node checkhome.mjs` for 2D, 3D, Split, narrow headers and active filters. UG4 remains on hold.

## UX1.1

UX1.1 replaces the UX1 raster bands with [5 m vector contours](TERRAIN.md) in both workspaces. Preserve public/land/contours-v1.bin when publishing. Inspect checkcontours.mjs screenshots at well scale and maximum zoom as well as the overview. In Map → Terrain, enable 5 m contours. Switch between Esri imagery and Esri streets to check white lines with dark edges and maroon lines with white edges. Run checkcontours.mjs and checkland.mjs with OSG_URL pointing to the Pages preview. The shared grid and elevation calculations are unchanged. UG4 is on hold during user feedback review.

## D2 baseline

D2 completes the [repository continuity package](CODEX_START_HERE.md). UG3A–D are live. UG4, a complete printable user manual derived from the online lessons, is proposed only. Confirm the next assignment with the owner.

## Release history

Earlier plans below are historical.

UG3D adds [Report Studio](https://murph-jacobs.github.io/OSG/docs/#reports) with seven chapters, 43 sections and 35 annotated screenshots. See docs/README.md for reproduction and checks. The printable download remains Quick Start.

UG3C adds [Figure Studio](https://murph-jacobs.github.io/OSG/docs/#figures) with six chapters, 32 sections and 20 annotated images. Capture and test instructions are in docs/README.md. UG3D Report Studio is next.

UG3B adds [four analysis chapters](https://murph-jacobs.github.io/OSG/docs/#plumes) with 19 worked sections. Next is UG3C Figure Studio, followed by UG3D Report Studio.

UG3A adds eight illustrated Explore chapters to the [online guide](https://murph-jacobs.github.io/OSG/docs/#navigation). See docs/README.md for capture and validation. UG3B covers analysis, UG3C Figure Studio and UG3D Report Studio.

UG2.5 publishes the [online guide](https://murph-jacobs.github.io/OSG/docs/) from docs/index.html. The old HTML address now redirects. See docs/README.md and checkguide.mjs. Full chapters remain future work.

UG1 and UG2 add the [documentation framework and illustrated quick start](docs/README.md). Preserve SiteLens-Quick-Start.html and .pdf in the Pages root. The full manual and in-app help remain future work.

LP2 adds the rotating Cape Cod model in landingScene.js. Run checkrotation.mjs against the Pages preview alongside checklanding.mjs. LP2.1 shares controls across WebGL and Canvas 2D. Reduced motion starts paused and data saver offers manual loading.

LP1 adds a lightweight landing page with the captioned V6 film. Use app.html for nitrate/chloride and pfas/ for PFAS. Preserve gh-pages:lp/film.mp4 on deployment (see DEVELOPER_SETUP.md). Run checklanding.mjs against the Pages preview.

[DT5D](GEOLOGY.md) adds a shared depth and elevation guide to movable cutaways. See LogInspector.tsx, logProbe.ts and geology.ts. Keep volumes deferred until independent evidence supports interpolation.

[DT5C](GEOLOGY.md) adds a geological cross-section viewer to both groundwater workspaces and the nitrate/chloride transect tools. Keep independent logs and chemistry separate.

[DT5B](GEOLOGY.md) adds optional mapped surface units and three independent MassDEP logs. Map → Layers → Geology → Compare borings in 3D opens the paired cutaway. Test both routes with node checkgeology.mjs on the Pages preview and node checkcut-geometry.mjs.

[DT4.2](TERRAIN.md) adds interactive cutaways in both groundwater workspaces. Place an opening from either pane, change its dimensions or shape, and lock its location while inspecting samples.

[DT4.1](TERRAIN.md) adds well identification, sample details, adjustable label visibility and rounded elevation guides to 3D exploration.

MS1–MS4 introduce shared, resizable Map Studio with Layers, Basemap, Terrain and 3D scene. MS5 and MS6 add environmental styling and ordering, 2D markers, imagery adjustments, six presets and browser-local themes in both workspaces.

DT2.1 brings Surface, Overview, Oblique and Underground presets, display settings, focus, reset, zoom and orbit to both Cape Cod workspaces.

DT1 and DT2 deliver [terrain and environmental overlays](TERRAIN.md). [DT3A and DT3B](VERTICAL.md) add the vertical audit and NAVD88 positioning. [DT4](TERRAIN.md) combines LiDAR and groundwater in X-ray and Cutaway perspectives.

R10F.4 adds independent surface controls, selected-well contrast and adaptive local-depth guides. DT0 public terrain data discovery remains pending.

R10F.3 adds 3D pan, orbit, cursor zoom and PFAS perspective presets. Next are subsurface presentation improvements (R10F.4) and public terrain data discovery (DT0).

R10F.2 adds an interactive basemap gallery, synchronized fallback and opacity in Split, and optional print defaults in both workspaces.

R10F.1 adds figure basemap selection, bounded retries, local PFAS aerial coverage, alternate providers and per-map report diagnostics.

R10F adds on-demand report validation, compound-level coverage details and page links for technical review.

D1 adds [clean installation](DEVELOPER_SETUP.md), verified restoration of both datasets, portable ZIP export and [feature reuse documentation](DEVELOPER_GUIDE.md).

R10E.2 brings the [Cape Cod evidence review](PFAS_INVESTIGATION.md) into Report Studio with an East detail map, West duplicate comparison and paired screening charts.

Keep the map as the home screen. Put advanced controls behind progressive
disclosure, share filters and legends across views, and give analysis and
report previews room to fill the screen. Keep observed data distinct from
interpretation. Check that first-time users can complete each primary task
within a minute without instructions before adding another workflow.

## Delivered through Phase 6.2

| Phase | Workflow | Scope |
| --- | --- | --- |
| 1–3 | Explore | Site inspector, symbology and interactive legend |
| 4–5 | Explore | Saved views, filter visibility, depth and elevation bands |
| 5.5 | Consolidate | SiteLens shell, shared filter bar, tool rail and focus mode |
| 6 | Analyze | Quick Plume with explicit period, band, spatial support and IDW |
| 6.1 | Interpret | Continuous color scales, adaptive contours, coverage and prediction diagnostics |
| 6.2 | Present | Rounded levels, map legend, coverage styling, grayscale and IDW power |

Also delivered are linked 2D and 3D views, saved transects, full-width sections, analytical callouts and PDF/SVG section reports.

## Phase 7.0

Analysis now groups Plumes and Trend analysis. The first trend workflow
screens groundwater intervals and supports visiting results by category.

Phase 7.1 added direction and slope maps, category isolation and a significance filter. Phase 7.2 added expandable interval charts, interpretation and data quality details.

Phase 7.3 added linked 3D trend symbols, depth profiles and interval selection.

Phase 7.4 added trend direction and slope to sections, pins and PDF/SVG reports.

## Proposed work

| Phase | Workflow | Scope |
| --- | --- | --- |
| 6.3 (deferred until after trends) | Compare | Exploratory ordinary kriging alongside IDW using matched observations, grid, coverage and color scale |
| 7.5 | Analysis workspace | Shared inputs, Plumes and Trends tool selector, expandable methods (complete) |
| 7.6 | Filter | Unified exploration filters, scope indicators and saved criteria (complete) |
| 7.7 | Compare | Periods, saved analyses and refinement |
| 8.1 / 8.4 | Intelligence | Interval briefings and guided Cape Cod tour (initial release) |
| R0 / R1 | Figure Studio | Initial predefined area, station callouts and SiteLens landscape PDF and SVG |
| R2 | Figure Studio | Paired analytical tables, prior sampling dates and automatic placement across multiple candidate layouts |
| R3 / R4 | Figure Studio | Editable reporting areas, coordinate selection, filter eligibility, map context, analytical and location figures |
| R5 | Figure Studio | Browser-saved areas, reusable settings, three demo AOCs and multi-area PDF sets |
| R6 | Figure Studio | Automatic leader routing, saved manual bends, conflict highlighting and geometry score |
| R7 | Figure Studio | Spatial sheet splitting, overview index, locator insets and high-density AOC 4 |
| R8 | Figure Studio | Multi-area annual batches, volume planning, sheet QA and CSV, multipage PDF production |
| R8.1 | Figure Studio | Separate coverage from QA, optional completeness checks and three location display modes |
| Planned | Produce | Scientific figure types, report assembly and GIS exports |
| 9 | Analyze | Validated kriging, variograms, cross-validation and uncertainty |
| 10 | Explore | Temporal comparison, clipped volumes and modeled sections |

Phase 6 supports location selection, masked IDW and GeoJSON contours.
Review predictions against held-out observations before quantitative use.
Check the kriging solver against an independent reference before exposing it. Phase 9 expands validation and uncertainty analysis beyond the initial comparison.

## PFAS

P1, P1.5 and P2 cover USGS v2.0 ingestion, EPA November 2024 screening
tables and the interactive 2D map. P2.1–P3.3 add shared navigation, automatic screening, linked schematic depth views and profiles. R9A adds shared Figure Studio navigation, PFAS groundwater callouts and individual sheet export. R9B–D add location selection rules, numbered layouts, locked tables, multi-area PDF production and QA CSV. R9E adds PFAS navigation, presentation styles, leader routing, saved layouts and conflict checks. R9F brings the shared editor, setup templates and paper sizes to nitrate and chloride, including style changes across a volume. R10A adds PFAS groundwater report setup, multi-area summaries, document preview and browser printing. R10B adds automatic contents, report templates, section ordering and individual AOC profiles. R10C adds detection frequency, concentration statistics and an AOC screening matrix. R10D integrates editable Figure Studio map appendices and measured-depth profiles. R10D.1 adds a mixed-size preview with pointer zoom, panning and panel expansion. R10E adds evidence-linked, editable PFAS narratives and audience selection. Use example sheets
only for presentation. All Cape Cod screening criteria must come from EPA.
