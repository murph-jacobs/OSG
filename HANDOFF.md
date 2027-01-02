# SiteLens handoff for Remediation Experiment

## Current direction · DI4 public application review

[Gelman Sciences](https://murph-jacobs.github.io/OSG/gelman/) is the third SiteLens application. The owner approved the complete DI4 browser dataset for public review through GitHub Pages. All three applications share a dataset selector. Preserve the Cape Cod readers and isolated SM9.2 reference. See [application architecture](ARCHITECTURE.md), [setup](DEVELOPER_SETUP.md) and [deployment](DEPLOYMENT.md). Keep source archives, database files and internal evaluation material separate. DI5 and VR2 remain paused. RR7 is live. RR8 and SM9.3 remain deferred.

[VR1 visual archive](https://github.com/murph-jacobs/OSG/tree/2cd34802be359016371f8961b6f78994d7212d3a) · The separate sitelens-vr1-review branch preserves the PDF, offline HTML, four PNGs, artwork ZIP and checksums. For recovery only, clone that branch separately with --single-branch --depth 1 and run `sha256sum -c SHA256SUMS`. Keep it out of main and Pages.

The owner approved the broader [VR0 · Beyond the Surface](VR0_BEYOND_THE_SURFACE.md) narrative. The [VR1 storyboard](VR1_STORYBOARD.md) has been reviewed by the owner. Lead with one fictional industrial landscape and seven themes. Keep the Cape Cod comparison in Reporting Reimagined. Read the [VR and CSM roadmaps](VISION_ROADMAPS.md) and [technology outlook](TECHNOLOGY_OUTLOOK.md). VR2, public implementation, scientific modeling and the pilot await separate approval. RR7 remains live. RR8 and SM9.3 remain deferred.

## Current decision · RR8 deferred

The owner chose to pause after RR7. Preserve the live demonstration and gather stakeholder feedback. Read the [RR8 repeatable authoring plan](RR8_AUTHORING_PLAN.md) for the proposed phases, interview questions and candidate second study. No implementation is approved.

## RR7 · Reporting Reimagined on the homepage

The [homepage section](https://murph-jacobs.github.io/OSG/#reporting) follows Capabilities and precedes the gallery. The hero and desktop/mobile navigation jump to it. The main action and footer open [PFAS at depth](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/). The companion download is the existing 13-page Edition 02 PDF. The original six interactive showcases and the separate gallery report remain in place.

Start with MA-MIW 214. Switch from PFOS to PFOA to see the 20.05-foot difference in peak depth. Select a numbered pin, callout or compound row. Full map transfers the compound and location. Customize this table transfers the two measured depths. Compare depths opens the selected compound near 97 feet at 211 and the selected location, using 214 as the comparison when 211 is selected. The section and screening links open the original guided views.

Use checkrr7.mjs, checklanding.mjs, checkrotation.mjs and checkgallery.mjs per DEPLOYMENT.md. Verify the report links against the assembled Pages tree. The homepage consumes the pinned study and requires the local aerial image. No change to the report, PDF, applications or V7 master was needed. Await feedback before choosing the next milestone. RR8 remains proposed. Keep independent technical review separate from public demonstration.

## RR6.2 · Reporting Reimagined

[Figure 1A](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#analytical-map) opens with the five PFOS peaks. Select **Customize figure** to change locations, depths and compounds. The [PFOA comparison near 97 ft](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#map-depths?compound=PFOA&depth=96.37) distinguishes a detection from an upper bound. Try [five compounds at 211](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#map-compounds?site=211&show=PFOS,PFOA,PFHxS,PFNA,PFBA&depths=76.32,96.37) or [the three tied PFNA peaks](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#analytical-map?compound=PFNA&site=211). Share copies the selected figure link. Reset restores the authored view. The 13-page Edition 02 PDF retains the original PFOS map and QR destination. The homepage and apps remain separate.

Use the September subset of the pinned snapshot. All 71 samples have 28 results each. The findings panel uses calculations and third-person text from mapModel.mjs. Keep non-detects, qualifiers and missing reporting levels distinct. Check the original report suite and checkrr62.mjs per DEPLOYMENT.md. Formal issuance remains subject to independent review. Await owner feedback before RR7.

## RR6.1 · Reporting Reimagined

[Figure 1A](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#analytical-map) follows Table 1 in chapter 2. The numbered study map stays in place. Select a location or peak to examine the September results. [Compare depths](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#map-depths) at 211 and 214, then [compare three compounds](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#map-compounds) at 214. Concentrations open the same laboratory records as the profiles. On narrow screens the peak view places the selected box below the map. Preserve the 212 dilution flag and the below-reporting-level detection at 214. All depths use local land surface. Peaks represent different depths.

[Edition 02](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/SiteLens-PFAS-at-Depth.pdf#page=4) contains 13 US Letter pages. Page 4 is the landscape exhibit with a QR link to Figure 1A. Generate and verify it after the final Pages build per DEPLOYMENT.md. Run checkrr2.mjs through checkrr6.mjs and checkrr61.mjs on the assembled release and live site. Keep the generated PDF on gh-pages. The report remains a demonstration pending independent technical and regulatory review for formal issuance. Await owner feedback before RR7 homepage work.

## RR6 · Reporting Reimagined

Edition 01 paired the seven interactive chapters with 12 US Letter pages, five analytical figures, a sample register and 12 clickable QR codes. The cover and footer offer downloads. Use DEPLOYMENT.md to regenerate after the Pages build. Verify both formats together before changing facts, routes or figures. Keep the PDF on gh-pages only. Technical approval for formal issuance remains separate. Await direction before RR7 homepage presentation.

## RR5 · Reporting Reimagined

The [Hazard Index figure](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#screening), [follow-up](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#followup) and [data and methods](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#sources) complete the seven interactive chapters. The figure starts with the full range at MA-MIW 211, 106.38 ft. Switch to detected only and back, inspect all six unresolved samples and expand the four contributions. The 2024 historical comparison gives 28 above 1, 37 at or below 1 and six unresolved. Keep the open upper bound and the distinction between screening and compliance. EPA announced proposed rescission in May 2026. Recheck the linked rulemaking before formal issuance.

Use the verified snapshot, python -B scripts/check-hazard.py and checkrr2.mjs through checkrr5.mjs per DEPLOYMENT.md. The study imports the existing hazard engine at build time. Keep the six examples and the explanatory copy in sync with the pinned data. RR6 subsequently added the companion PDF. Independent technical review and approval for issuance remain separate. Homepage promotion remains proposed for RR7.

## RR4 · Reporting Reimagined

[Figure 04](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#section) covers all five September profiles. The measured section follows 211 through 215 in order. Play the guided tour or use [peaks](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#section-peaks), [shallow contrast](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#section-shallow), [non-detects](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#section-limits) and [deeper detections](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#section-deep). Each point opens the RR3 record dialog. The 212 dilution flag and 213 depth reference note remain in force.

Keep the local-depth convention explicit. The axonometric views use flattened NAIP imagery, discrete results and exaggerated vertical spacing. The grid is a depth guide. No interpolation, verified elevation alignment or flow direction is implied. Run checkrr2.mjs through checkrr4.mjs locally and live per DEPLOYMENT.md. RR5 followed with screening, conclusions and limitations. PDF and homepage work remain separate.

## RR3 · Reporting Reimagined

The public report now includes chapter 3 and the depth investigation in chapter 4. Compare [211 and 214](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#profiles), inspect [the qualified detection](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#profiles-97), compare [three compounds](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#compounds) and explore [all 13 samples at 215](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#lower-full). Each result opens a laboratory card. The figures use local depth, explicit upper bounds and n qualifiers. The longer space at 215 represents the final 30.13 ft sampling gap.

Run checkrr2.mjs and checkrr3.mjs with OSG_URL after the Pages build and on the assembled and live sites. See [deployment](DEPLOYMENT.md). Retain the original snapshot and the 213 methods note. RR4 followed with the measured section and guided underground views. Screening, follow-up, formal review, PDF and homepage integration remain separate work.

## RR2 · Opening chapters

**[PFAS at depth](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/) is a public preview for owner review.** Draft 01, SL-CC-2022-09, includes the cover, navigation, executive summary, study area, Table 1 and sources. Use the direct link. The homepage remains at PM2.15 and the two applications, Report Studio and V7 are unchanged. SM9.3 remains deferred.

The owner chose the storyboard navy and mint. Keep visible labels and distinct symbols. Compare 211 and 214 by depth below each local land surface. Follow [the six samples at 215](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#deeper) from two non-detects to [two deeper detections](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#detections), the question emphasized on storyboard page 3. A map marker or table row opens the same location card. Inspect [212](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#location-212) for the dilution flag. The [213](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#location-213) card shows the 173 ng/L peak at 37.05 ft. The [depth reference note](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/#sources) explains why the separate 47.07 ft sample contributes to chemistry totals but is excluded from elevation comparisons. The owner prefers internal review tasks kept out of public report copy. Preserve qualifications that affect a displayed result next to it.

After [setup](DEVELOPER_SETUP.md), check the snapshot, build Pages and run `node checkrr2.mjs` with OSG_URL set as in [deployment](DEPLOYMENT.md). The [report build](reports/cape-cod-pfas-2022/study.mjs) verifies the PFAS source hash. The report has fixed narrative and measurements. No live AI or application filters are involved.

**Await feedback.** RR3 linked analytical figures and later phases require separate approval. The full profiles, section, mixture screening chapter, companion PDF and homepage introduction are still proposals. Technical review and a current regulatory review remain open before formal issuance.

## RR1 · Manuscript and design

The owner approved the RR0 editorial approach. Use third-person consulting language throughout, sample A for executive findings, B for technical discussion and especially C for question-led investigations. The [permanent guide](REPORT_NARRATIVE_GUIDE.md) and [worked passages](RR0_PFAS_NARRATIVES.md) reflect that direction.

Read [PFAS at depth](RR1_PFAS_REPORT.md) and the [design, evidence and acceptance criteria](RR1_REPORT_DESIGN.md). Draft 01 pairs the 211 and 214 profiles, changes compounds at 214, examines the two deeper PFOS detections at 215 and explains an unresolved mixture result at 211. All findings must be readable without interaction. Keep the reviewed data revision and PDF consistent when built. Owner approval of the writing style is separate from scientific review and issuance.

The four-page static design study was supplied in the RR1 conversation as SiteLens-RR1-Storyboard.pdf. It is a review export outside Git. The design notes preserve the four views, colors, data source, controls and fallback behavior. RR1 was a design milestone. The interactive preview followed in RR2.

## RR0 · Evidence and reproduction

Reproduce the selection with the read-only check at the end of the review set after [demo setup](DEVELOPER_SETUP.md). September 19–21, 2022, MA-MIW 211–215 M01 only, 71 groundwater samples, 44 PFOS detections, 27 non-detects. Retrospective mixture screening gives 28 above, 37 at or below and 6 unresolved. One vertical reference at 213-M01-03RT needs review before elevation-based interpretation. Do not substitute the 2020 midpoint. Do not reuse the all-date R10E.1 area statistics. Recheck the regulatory context before any public release.

See [the roadmap](ROADMAP.md) for proposals. Keep the editorial source on main.

## PM2.15 · Homepage release

PM2.15 shipped on main `a4ba3fd` and gh-pages `36b6ec4`. Check current tips before starting work.

**Media handoff** · [Film and audio recovery](VIDEO_PRODUCTION.md) maps the published film, six showcase clips, original narration, music, mixes, frames and capture scripts. The [V7 archive](https://github.com/murph-jacobs/OSG/releases/tag/sitelens-production-v7) at `d705e6a` passed a 2,785-file restore and byte-identical master rebuild. The earlier V6.1 archive holds the original scene sources. No archive download is needed for orientation.

**Presentation work** · PM2.2 captured 16 Flight Studio angles. PM2.3 integrated the synchronized chloride transect, halos, inspection cards and separate PFOS sequence into V7. PM2.4–9 delivered six interactive showcases with shared visual guidance. PM2.10–15 improved discovery, gallery, architecture, evidence and navigation. See the sections below for reproduction notes.

Homepage navigation shares seven links across desktop and compact layouts. Run checklanding.mjs against the Pages build to check menu dismissal, section navigation, the desktop breakpoint and playback. The Under the hood link retains #sources for existing bookmarks.

## PM2.14

The [evidence explorer](evidence/) compares two public Cape Cod sites and illustrates internal QW2016 holdout tests. Run node evidence/extract.mjs to compare the snapshot with both readers’ input files. Use --write only after reviewing source changes. The aerial map uses USGS National Map Imagery Only tiles at zoom 15, x 9961–9966, y 12207–12209. The validation view reads the existing methods/holdouts.csv and links the methods guide. No model or screening rules changed.

## PM2.12 and PM2.13

Under the Hood links the architecture explorer. The current flow follows MIW 346. Enterprise choices are alternatives. EQuIS EIA reports would enter Microsoft Fabric in Azure, or the internal warehouse would feed Fabric Gold views. Both would map to the canonical SiteLens model. Neither route is implemented. No adapters or private data were added.

## PM2.10 and PM2.11

The homepage links six demos and presents six gallery outputs. The gallery uses two PDF downloads and four analytical JPGs. Run scripts/gallery.mjs against a local OSG_URL preview when recapturing the analytical panels. Review the close-up positions in index.html if the layouts change. Keep the PFNA sheet and report PDFs on Pages.

## PM2.9

The six showcases share features/Guide.jsx and guide.css. Pair each interactive cue with a usable control in its section. Retain static labels for reduced motion. Run node checkdiscovery.mjs with OSG_URL plus the four showcase checks in DEPLOYMENT.md.

## PM2.8.1

Deliver #legend uses 12 PFNA results from West sheet 1. For this example, export Sheet SVG with EPA 13, local NAIP and PFNA concentration. Run node scripts/deliver-figure.mjs with the SVG path to embed fonts in the gallery PDF and refresh interactive data. Render the PDF to figure.jpg at 3200 px width and figure.webp at 600 px. Keep the PDF on gh-pages. The general in-app PDF exporter is unchanged.

## PM2.8

[Deliver](capabilities/deliver/) leads with Figure Studio. Two silent V7 clips illustrate the workflow. The draggable table uses seven results from MIW 346 on 2023-12-12. The gallery sheet and 23-page report use 13 compounds. Verify playback, values, interactions and PDF downloads with `node checkdeliver.mjs`.

## PM2.7

The Analyze trends map uses USGS National Map imagery and interval coordinates. SDW 473 has two depths at one pin. Selecting a depth updates the chart and card.

[Analyze](capabilities/analyze/) pairs a V7 excerpt with interactive nitrate interpolation, three time series and individual PFAS screening alongside the mixture index. Run `node checkanalyze.mjs` to compare the snapshot with the application calculations and check responsive interactions.

## PM2.6.1

Explore opens on an isolated 3D sample. The cross-section walkthrough and draggable demonstration show eight pins across four wells. The section uses all-years peak nitrate, distinct from the single-day inspector. Run checkexplore.mjs for the 24 projected intervals, dates, readings and interaction checks.

PM2.5 and PM2.6 introduce [capability navigation and Explore](capabilities/). The inspector compares eight SDW 475 intervals from December 5, 1995. Verify the 16 values against the public snapshot with `node checkexplore.mjs`. The tour and enlarged views are from SiteLens production media.

Start with [orientation](CODEX_START_HERE.md) and fetch current tips. PM2.3 published the five-minute V7 demo (source `beb598b`, Pages `881bda1`). PM2.4 links the homepage to three illustrated showcases in [features](features/) with media in [public/showcase](public/showcase/). The Hazard Index examples use four analytes from three public Cape Cod groundwater samples and the existing Mixture component. Preserve the web film on Pages. The [production archive](https://github.com/murph-jacobs/OSG/releases/tag/sitelens-production-v6.1) covers V6.1. SM9.2 remains the latest model milestone.

**No implementation milestone is approved.** SM9.3 compatibility adapters and automated reconciliation are deferred. The owner wants to weigh real demand before building further infrastructure. Recommend demonstrating the public proof of concept, gathering feedback and identifying a candidate pilot. Ask what the audience needs before proposing more development. UG4 and a short enterprise walkthrough remain optional ideas.

### What to carry forward

- Karin’s feedback shaped UX1–UX12. Preserve the clear links between intervals, concentration colors, legends, hover cards and the hybrid inspector. Home preserves analytical filters. UX13A was an assessment.
- Flight Studio supports both datasets. Show the chloride demonstration preset for the supported QW2016 transect and experimental curtain, then the 799 m PFOS route. Keep nitrate and PFAS measurement-only in flight. Halos emphasize detections. The chloride curtain is a section with no inferred lateral thickness. Keep the nine-well 1995 surface separate from Quashnet.
- SM1–SM8 cover scientific methods, validation and in-app explanations. SM9 through SM9.2 cover the reference design, visual redesign, migration assessment and RC2. Review [training](https://murph-jacobs.github.io/OSG/docs/), [methods](https://murph-jacobs.github.io/OSG/methods/) and [implementation](https://murph-jacobs.github.io/OSG/model/). The two technical PDFs serve different purposes from the pending complete user manual.
- SM9.1 found that station-only PFAS joins inflated 28,853 results to 64,692. RC2 reconstructed 28,853 PFAS and 31,888 nitrate/chloride mapped results once each. Counts establish reference-load integrity only. Preserve raw numeric strings and datum metadata. A PFOS test changed 315 observations to 318 after string normalization and to zero without altitude metadata. See [elevation review](https://murph-jacobs.github.io/OSG/model/#elevations).
- The public readers still consume the original exports. Enterprise access, durable source IDs, adapters and side-by-side application validation remain open. No private EQuIS report or Fabric Gold schema was assessed.

## SM9.2 · Canonical reference 1.0 RC2

Run python scripts/canonical.py with Graphviz and pinned exports before the SM9.0.1 build and print steps. Six ERDs cover 30 tables. RC2 changes keys and requires a fresh isolated load. Use mapped_result for batch-safe maps. No production reader uses this schema. Future adapter work must test exact display strings, sample IDs, flight order and elevations against the original readers. Never infer a datum or treat demo lab groups as enterprise test IDs.

## SM9.0.1 · Implementation guide

Source in model/ shares methods/style.css. SQL and standalone vectors remain in public/model/. After npm run build:pages serve dist under /OSG/ and run node scripts/check-model.mjs http://localhost:19891/OSG/ --print to generate dist/model/SiteLens-Implementation.pdf. Check PDF headings and diagrams. Publish the model directory and referenced assets together. Repeat the check on Pages without --print. No changes to RC1 or application adapters.

## SM9 · Canonical model RC1

See public/model/ and run python scripts/canonical.py with Graphviz after snapshot setup. Both reference loads run in memory. Application adapters and private source contracts remain pending.

## Historical handoff · SM8

Both application headers and Flight Studio include Methods. Hover the flask or select it to pin. Escape dismisses the card first. Local buttons explain inspector results, groundwater, trend and plume controls. Links open the existing methods chapters in a new tab. Keep HI sample previews independent from Map meaning. Run node checkscience.mjs with OSG_URL pointing at the assembled Pages root including /OSG/ and optional SHOTS ending with a slash. No model, screen, dataset or save schema changed. SM9 followed this release.

## SM1–SM7

See [Methods release notes and capability audit](methods/README.md). The public methods/ section and 21-page PDF share a source. After every Pages build for methods, run the print step before staging. Verify the CSV, PDF, guide and landing links. The lab remains a public historical demonstration. SM8 follows this edition.

## FL6E

Keep nitrate measurement-only. See SCIENTIFIC_METHODS.md for grouped validation. No public app changes.

## FL6D.2

Open Flight Studio and choose a one-click demo above the manual planner. Standard flight and Concentration halos use 10 m/s. Sample inspection uses 5 m/s. These use the current analyte for QW2016 at −5 m NGVD29 or the planner compound for PFAS 2022 groundwater at 0 m NAVD88. The two additional QW2016 buttons switch temporarily to chloride at 5 m/s. Chloride transect shows the full section. 3D chloride curtain follows the flight from the side. Both use the existing masked estimates. Edit route restores the manual plan. Smaller screens use the analytical ribbon height.

Run `node checkpresets.mjs` with OSG_URL set to the assembled or live root ending in /OSG/.

## FL7A regression checks

Choose Chloride → Flight Studio → Demonstration → Elevation → Start flight → 3D chloride curtain. Use `node checkcurtain.mjs` with OSG_URL pointing to the assembled or live root, and `node checkfield.mjs` for cell coverage.

## FL6D.1 regression checks

Check the full and following chloride transects around station 217 m. Run `node checkfield.mjs` for the support mask, shading and contour checks, plus the browser workflow below. The original FL6D numerical field remains unchanged.

## FL6D regression checks

Choose Chloride → Flight Studio → demonstration → Elevation → Start flight. In the open transect click Interpolation +. Try Expanded and Full route, hover between dots, then compare a measured dot and the unsupported right edge (high route station). Run `node checkfield.mjs` and `node checkchloridetransect.mjs` with OSG_URL set to the assembled or live root. See SCIENTIFIC_METHODS.md for scope.

## FL6A regression checks

In either flight, toggle Halos beside Slow near wells. Intensity starts at 65% and lasts for the current flight. Run `node checkhalos.mjs` with OSG_URL pointing at the assembled or published root with a trailing slash. Check both datasets with halos enabled and disabled.

## FL5 regression checks

Flight Studio shows a collapsible horizontal concentration scale in the transect header. Run `node checkflightlegend.mjs` with OSG_URL set to the assembled or live site root with a trailing slash. It checks PFOS, nitrate and chloride across four widths. The scale reuses the existing concentration classes. ND means nondetect. The browser remembers explicit legend visibility under `sitelens.flight.legend`.

## FL4B.1 regression checks

Check PFOS at 161, 165 and 194 m for MIW 345 → 241 → 344 on the desktop test viewport. MIW 241 is a measured fallback below the route. See the FL4B.1 methods for pitch and visibility rules.

PFAS → Flight Studio opens the 2022 PFOS pilot. See [FL4B methods](SCIENTIFIC_METHODS.md#fl4b--pfas-flight-studio). Set OSG_URL to the assembled or published site root with a trailing slash. Run `node checkpfasflight.mjs` for the stop, inspection and custom route checks and `FULL=1 node checkpfasflight.mjs` for continuous playback. Run `node --experimental-strip-types checkpfasflightdata.mjs` with Node 24 to verify the source rows. Keep the nitrate/chloride flight regression checks.

Flight Studio previews analytical data on hover over a transect point, well label or header reading. Click a result to pause and pin. Escape dismisses the preview. Check the assembled release and live site with `OSG_URL` and `node checkribbon.mjs`, including detection, nondetect, moving preview and click behavior.

Run `node checkforward.mjs` against the assembled Pages tree using OSG_URL to audit the full demo, handoff distances, inspector and gold column agreement, and visibility. The test uses a 1906 × 895 browser window. `node checktracking.mjs` checks FSW 567 at 170 m and FSW 591 at 175 m. Viewport size affects when an interval exits the view.

Flight Studio defaults to Analytical transect labels when the ribbon is open. Run `node checkribbon.mjs` with OSG_URL for sizing, station synchronization, inspector linking and the 455 m demonstration. Compact hides column labels and Expanded increases vertical separation.

Flight Studio links the inspected interval to its projected Cesium point. A solid leader marks a visible sample. A dashed leader indicates a directional cue. Camera-relative visibility can differ from distance along the route. The connector hides when the inspector is stacked or scrolled away. Run `OSG_URL=https://murph-jacobs.github.io/OSG/ node checktracking.mjs` for automatic visibility and manual behind-camera inspection. Run `node checkforward.mjs` with the same OSG_URL to log the entire 100 ft terrain-following demo at 10 m/s with slowdown. Set FIXED=1 for fixed elevation.

The nitrate/chloride [analytical flight ribbon](SCIENTIFIC_METHODS.md#fl3a--analytical-flight-ribbon) reads the flight camera distance. Test the assembled Pages tree and the live release using `OSG_URL` with `node checkribbon.mjs`. The chart starts collapsed on narrow or short screens.

Flight Studio in app.html opens an isolated Cesium scene and MapLibre route planner. Test the nitrate QW2016 demo and a drawn chloride path with `OSG_URL=http://127.0.0.1:4791/OSG/ node checkflight.mjs` and repeat on Pages. See [flight methods](SCIENTIFIC_METHODS.md#fl1--underground-flight). Run checkflight2.mjs with the same base URL for terrain following, speed changes, point selection and saved route reloads. Saved paths use the browser key sitelens.cape.flights.1 and are separate from Saved Views.

UX12 adds nitrate and chloride sample cards in app.html. See [chemistry cards](SCIENTIFIC_METHODS.md#ux12--chemistry-cards). Run `OSG_URL=http://127.0.0.1:4900/OSG/ node checkchemistry.mjs` against a Pages preview, then repeat with the live base URL. Sample cards toggle independently of the PFAS app.

UX11D.1 scopes the light analytical table to the pinned PFAS inspector. Keep the floating preview dark.

[UX11C](SCIENTIFIC_METHODS.md#ux11c--pfas-sample-cards) adds groundwater Hazard Index cards on the map, 3D points and depth profile. Run `node checkmixture.mjs` with OSG_URL pointing to the Pages preview. The [UX11D map](SCIENTIFIC_METHODS.md#ux11d--hazard-index-map) adds coloring, sample filtering, legend counts and Saved Views. Run `node checkhi-map.mjs` against the assembled Pages release and live PFAS route via OSG_URL.

Requested follow-up for later: bring the interactive hover cards and expanded inspector to the nitrate/chloride map with dataset-specific measurements, depths and qualifiers. Additional Quashnet surfaces are deferred.

UX10D extends the same historical survey to 3D and Split with a translucent surface. Preserve the shared triangulation and [vertical calibration](VERTICAL.md). Run `node checksurface3d.mjs` with OSG_URL set to the Pages preview and inspect the two screenshots.

UX10C.1 links Underground pan and zoom in both directions in nitrate/chloride Split. Keep MapLibre echo suppression and independent orbit. PFAS shares navigation automatically. Run `node checkunderground-link.mjs` with OSG_URL set to the Pages preview.

[UX10C](SCIENTIFIC_METHODS.md#ux10c--groundwater-elevation-preview) adds optional 27 September 1995 nine-well contours to the nitrate/chloride 2D map and the map side of Split. Preserve the mask, survey date, original NGVD 29 values and independent chemistry filters. Quashnet stays separate.

Preserve the [interactive CSM vision](PRODUCT_VISION.md#interactive-3d-conceptual-site-models) and [planned architecture](ARCHITECTURE.md#planned-csm-architecture) when making design decisions. The roadmap is provisional.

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

Start with [Codex orientation](CODEX_START_HERE.md). D2 documents continuity and publishing only. The last website milestone was UG3D (source 1201df6, Pages fb7656b). Fetch current tips before relying on these historical references.

The online guide covers exploration, analysis, Figure Studio and Report Studio. Only Quick Start has a printable guide. UG4 remains in the backlog. Reuse the guide content for a separate printable manual with linked contents, readable annotations and consistent pagination. Preserve online layouts and existing downloads.

For a report regression check select all three PFAS areas, default screening and filters, Full investigation, Project manager, briefing enabled and shallowest standard maps. Expect 71 locations, 381 samples, 13 compounds and 23 pages including three landscape sheets. See [training checks](docs/README.md).

## Earlier releases

Older next-step statements describe their release dates. Use the current handoff above for planning.

UG3D adds [Report Studio](https://murph-jacobs.github.io/OSG/docs/#reports) with seven chapters, 43 sections and 35 annotated screenshots. See docs/README.md for reproduction and checks. The printable download remains Quick Start.

UG3C adds [Figure Studio](https://murph-jacobs.github.io/OSG/docs/#figures) with six chapters, 32 sections and 20 annotated images. Capture and test instructions are in docs/README.md. UG3D Report Studio is next.

UG3B adds [four analysis chapters](https://murph-jacobs.github.io/OSG/docs/#plumes) with 19 worked sections. Next is UG3C Figure Studio, followed by UG3D Report Studio.

UG3A adds eight illustrated Explore chapters to the [online guide](https://murph-jacobs.github.io/OSG/docs/#navigation). See docs/README.md for capture and validation. UG3B covers analysis, UG3C Figure Studio and UG3D Report Studio.

UG2.5 publishes the [online guide](https://murph-jacobs.github.io/OSG/docs/) from docs/index.html. The old HTML address now redirects. See docs/README.md and checkguide.mjs. Full chapters remain future work.

UG1 and UG2 add the [documentation framework and illustrated quick start](docs/README.md). Preserve SiteLens-Quick-Start.html and .pdf in the Pages root. The full manual and in-app help remain future work.

LP4 and LP5 add the output gallery and technology footer. Restore the sample PDFs from gh-pages as described in DEVELOPER_SETUP.md before a fresh deploy. Verify with checkgallery.mjs.

LP2 adds the rotating Cape Cod model in landingScene.js. Run checkrotation.mjs against the Pages preview alongside checklanding.mjs. LP2.1 shares controls across WebGL and Canvas 2D. Reduced motion starts paused and data saver offers manual loading.

LP1 adds a lightweight landing page with the captioned V6 film. Use app.html for nitrate/chloride and pfas/ for PFAS. Preserve gh-pages:lp/film.mp4 on deployment (see DEVELOPER_SETUP.md). Run checklanding.mjs against the Pages preview.

[DT5D](GEOLOGY.md) adds a shared depth and elevation guide to movable cutaways. See LogInspector.tsx, logProbe.ts and geology.ts. Keep volumes deferred until independent evidence supports interpolation.

[DT5C](GEOLOGY.md) adds a geological cross-section viewer to both groundwater workspaces and the nitrate/chloride transect tools. Keep independent logs and chemistry separate.

[DT5B](GEOLOGY.md) adds optional mapped surface units and three independent MassDEP logs. Map → Layers → Geology → Compare borings in 3D opens the paired cutaway. Test both routes with node checkgeology.mjs on the Pages preview and node checkcut-geometry.mjs.

DT4.2 moves cutaway placement out of sample selection. Cutaway.tsx owns the settings and Split overlay. cutGeometry.ts defines the shared local geometry for the Cesium clipping planes and MapLibre footprint. Run node checkcut-geometry.mjs and OSG_URL=http://localhost:4521/OSG/ node checkcut.mjs against the Pages preview. Preserve independent placement when changing camera presets.

DT4.1 adds wellLabels.ts for 3D annotations. Run checklabels.mjs and checkvertical-ui.mjs with OSG_URL pointing at the Pages preview ending in /OSG/. Keep PFAS sample-specific screening separate from multi-visit point classification.

[DT4](TERRAIN.md) adds X-ray and Cutaway to both groundwater workspaces. twin.ts owns the perspective list and terrain clipping. Run OSG_URL=http://localhost:4521/OSG/ node checktwin.mjs with the production preview to check both scenes, scaling and clipping cleanup.

[DT3A and DT3B · Vertical references](VERTICAL.md) cover the audit, positioning rules and regression checks. In underground views use **3D display → Vertical reference → NAVD88** to compare elevations across wells. PFAS defaults to local depth.

MS5 and MS6 add shared MapThemes.tsx. Run checkthemes.mjs against the Pages preview for both datasets, including style persistence, preset transitions and deletion. Preserve analytical color meanings, separate print preferences and the dataset-specific sitelens.themes.v1 storage keys.

MS1–MS4 share MapStudio.tsx across main.tsx and pfas/Workspace.jsx. Run checkmapstudio.mjs, checkland.mjs, checkbasemaps.mjs, check3.mjs and checkstyle.mjs with OSG_URL pointing to the production preview (including the trailing slash). PFAS visibility only changes rendering. Report selection keeps access to monitoring locations.

DT2.1 shares CameraTools.tsx and cameraTools.css between both 3D and Split views. Overview retains the nitrate saved-view key `Network`. Run `OSG_URL=http://localhost:4521/OSG/ node checkperspectives.mjs` against a Pages preview on port 4521. Keep the NGVD29 well reference separate from NAVD88 terrain and PFAS local depths.

DT1 and DT2 add [LiDAR terrain and environmental layers](TERRAIN.md) to both Map panels. Run checkland.mjs against the Pages preview. The terrain is optional and the three display assets ship with main.

R10F.4 adds PFAS 3D display controls, an adaptive depth ruler and surface fades. Nitrate and chloride grids default to depth in feet. Run checksurface.mjs, checknavigation.mjs, checkpfas-ui.mjs, check3.mjs and checksplit.mjs with OSG_URL pointing at a Pages preview with trailing slash. Run sequentially on software WebGL.

R10F.3 adds PFAS camera framing and linked panning, and updates nitrate underground gestures. Run checknavigation.mjs, checkpfas-ui.mjs, check3.mjs and checksplit.mjs with OSG_URL pointing to the Pages preview (include the trailing slash). R10F.4 surface controls and DT0 remain separate.

R10F.2 shares Map → Basemap across both datasets. After restoring the snapshot and building for Pages, run `OSG_URL=http://localhost:4510/OSG/ node checkbasemaps.mjs` against the production preview on port 4510. It blocks external sources to exercise recovery. Run checkimagery.mjs for print coverage.

R10F.1 adds automatic recovery and selectable backgrounds for Figure Studio and PFAS reports. Restore the eight-file snapshot before building. Run checkimagery.mjs, checkreports.mjs and checkstudio.mjs against the Pages preview. The first test blocks external services and simulates successful remote responses. Confirm that dist/pfas/naip-aoc.jpg is present and matches the manifest before publication.

R10F adds Validate report in the PFAS preview. Run node checkreportqa.mjs and the checkreports.mjs browser suite in [Developer setup](DEVELOPER_SETUP.md). Test altered totals, unverified samples, edited text, label conflicts and image fallback. The eight checks run on demand. Validation is advisory and excluded from print.

R10E.2 adds a two-page AI investigation briefing based on the [PFAS investigation](PFAS_INVESTIGATION.md). With the three default AOCs and all groundwater records the full report has 23 pages. Pages 4–5 follow the executive summary. Data only omits both pages. Repackage older samples.json files with scripts/package-pfas.mjs after moving the previous file aside. The briefing checks the release and EPA rule digest in pfas/briefing.mjs. Revalidate the findings before changing that digest. Run node checkreports.mjs against the Pages preview.

Phase 7.0 adds Analysis → Trend analysis. Run node checktrends.mjs
against Vite and python3 scripts/validate_trends.py with SciPy.
The full network has 2,211 groundwater intervals. Nitrate has 379 tested,
391 indeterminate and 1,441 insufficient. Chloride has 712 tested,
42 indeterminate and 1,457 insufficient. Phase 7.1 direction mapping and category isolation are live.
Phase 7.2 includes slope mapping and expandable charts. Phase 7.3 links trend symbols and depth profiles in Split and 3D. Run node checktrend3.mjs with Vite. Phase 7.4 adds section trend displays, callouts and vector reports.
Run checkreport.mjs with TREND_REPORT=direction or TREND_REPORT=rate
and without the variable for peak chemistry. Phase 7.5 adds shared Analysis controls for contaminant, plume year and vertical range. Phase 7.6 adds unified exploration filters, persistent status and saved criteria. Run node checkfilters.mjs against Vite on port 3000 or set OSG_URL. The first Intelligence release adds interval briefings and a seven-chapter Cesium tour. Run node checkstories.mjs against the Cape Cod exports and node checkintel.mjs against Vite on port 3000. Validate any edited narrative against the measured data. Temporal comparison and saved analyses remain planned. See ROADMAP.md.

Read [AGENTS.md](AGENTS.md), [project goals](PROJECT_CONTEXT.md), [architecture](ARCHITECTURE.md), [design principles](DESIGN_PRINCIPLES.md), [methods](SCIENTIFIC_METHODS.md) and [roadmap](ROADMAP.md). The [README](README.md) includes the user guide.

## Start in a new workspace

For D1 use [Developer setup](DEVELOPER_SETUP.md) for the full procedure and [Developer guide](DEVELOPER_GUIDE.md) for the component map and reuse example. The following commands assume a fresh clone with published history and Node 24.22.x.

```sh
node scripts/setup-demo.mjs
node scripts/setup-demo.mjs --check
npm ci
node checkidw.mjs
npm run dev
```

The snapshot includes both datasets. Use the documented ZIP route for main-only mirrors. Older notes below describe the release at each milestone. Current setup and page counts above take precedence.

With Chromium at /usr/bin/chromium and the server on port 5173, run `node checkplume.mjs` in a second terminal. Other useful checks include checksplit.mjs, checksection.mjs and checkreport.mjs. Use `npm run build:pages` for the production build. For a release, publish dist contents with .nojekyll to gh-pages separately from source on main. Verify the live assets. Previous cloud browser checks encountered external tile certificate failures.

## Reproduce the reference case

Open Analysis → Plumes, select nitrate, 2016, elevation 0–5 m NGVD29, All, then Generate plume. With 500 m radius, Standard grid and power 2, expect 55 eligible coordinates, 7,265 supported nodes and median prediction about 38.82 µmol/L. Try Logarithmic, Turbo and Rounded. Expect two separated areas of coverage. These are regression checks for this release.

## After Phase 7

Phase 6.3 is proposed. Mann–Kendall is available. Kriging remains proposed. Begin with an ordinary kriging comparison inside Plumes. Keep existing IDW available. Decide how to fit a variogram, reject inadequate support or unstable fits, communicate uncertainty and compare identical inputs with a shared scale. Test the solver independently before UI integration. Avoid interpreting smoother contours as greater accuracy.

When extending trend analysis, work at the interval level and decide how to handle censoring, changing reporting limits, ties, uneven sampling and seasonality before assigning trend labels.

Figure Studio uses Figure.tsx for the fixed central reporting polygon. Run node checkfigure.mjs on Vite port 3000. Set SYSTEM_CA=1 for the cloud test browser when Esri requires the system trust store. FIG_DIR overrides the default /tmp export directory.

## Figure Studio R2

Reports → Create map figure defaults to paired nitrate and chloride. See
README for selection rules and year scope. Sample matching lives in
sampleTable.ts. The tableLayout.ts search tries multiple station orders
to reduce overlaps and leader crossings. Manual locks are local to each
table size. Check leaders visually before release. Run node checksample.mjs
and node checkfigure.mjs with the dev server running. FIG_IMAGE accepts a
local JPEG of the same Esri extent for offline browser testing. FIG_DIR
sets the export folder. Single-analyte peak figures remain available.

## Figure Studio R3 / R4

Reports.tsx owns the interactive MapLibre overlay. App retains geometry,
coordinate overrides and the filter toggle across panel switches. Selection
is temporary. Saved areas and reusable configurations are next. The central
preset retains previous local locks at default scale. Custom locks last
while the builder stays mounted. See README for interval vs result scope.
reportingArea.ts validates boundaries and calculates imagery extent and scale.
Figure.tsx consumes selected screens and limits automated callouts to 30
groups to bound layout time. Location sheets have no such cap.
Run node checkarea.mjs, node checksample.mjs, node checkfigure.mjs on Vite
port 3000 and npm run build:pages. FIG_IMAGE stubs imagery for geometry/UI
tests only. Use live imagery when reviewing custom geographic exports.

## Figure Studio R5

SiteLayer.tsx lists three illustrative AOCs and locally saved snapshots.
siteLibrary.ts owns the versioned key, defaults and demo geometry. Each saved
setup retains interval IDs and boundary geometry separately to preserve
coordinate overrides and eligibility without reapplying live filters. Figure.tsx
supports standalone and embedded sheets. Only ready sheets can export together.
Run node checksites.mjs and node checklibrary.mjs in addition to R4 checks.
For a system-CA imagery test, run URLS=1 node checksites.mjs, fetch each exact
URL from /tmp/1.url through /tmp/3.url with curl to /tmp/aoc1.jpg through
/tmp/aoc3.jpg respectively, then run URLS=1 node checklibrary.mjs. FIG_DIR
sets the PDF destination. No aerials or user library data belong in main.

## Figure Studio R6

tableLayout.ts places boxes using straight lines as an initial estimate.
leaders.ts then tests candidate edge attachments and paths, revisits routes
in reverse order and scores the final geometry. The score is for sheet
geometry only. Figure.tsx and SiteLayer.tsx remove preview-only SVG elements
before export. Optional bends use the same frame and width keys as locks
and load from R5 setups without requiring migration. Run node checkleaders.mjs,
the R4 checks and the R5 checks. The library test also covers manual edits,
SVG cleanup, saved bend restoration and reset.

## Figure Studio R7

Book.tsx is shared by Site layer and dense Draw & pick selections. sheetPlan.ts
keeps station groups together, uses screen membership to assign details, and
computes their printed extents via frame(). SheetIndex.tsx draws the index
and footer locators. AOC 4 is an illustrative polygon. The paired default has
one index and seven details. The table limits are heuristics. Review individual
pages for conflicts. Per-sheet edits are independent of the saved area set.

Run node checkatlas.mjs and node checkbook.mjs as well as the R4–R6 checks.
For cached imagery run URLS=1 node checkatlas.mjs, download the URLs from
/tmp/atlas.urls in order as /tmp/detail0.jpg through /tmp/detail7.jpg, then run
URLS=1 node checkbook.mjs with Vite on port 3000. FIG_DIR controls PDF output.

## Figure Studio R8

Book.tsx uses production.ts for batch expansion, volume boundaries and the
per-sheet audit. Both the drawn selection and Site layer expose batch options.
Figure.tsx supplies current geometry and analytical coverage to the rendered
sheet. sheetImagery.ts shares requests during preview. The QA CSV is scoped
to one volume. Keep the distinction between missing results and non-detects.

Run node checkproduction.mjs plus node checkbatch.mjs on Vite port 3000,
using URLS=1 and the R5 image cache if needed. FIG_DIR controls the sample
PDF and CSV destination. Re-run R4–R7 checks and npm run build:pages. The
24-page demonstration has partial sampling coverage on all sheets. R8.1 treats
104 partial gaps as information (120/224 reported). Expect 24 Pass by
default and 24 Review with the explicit completeness check enabled.
Verify that changing location display preserves coverage and that sheets
without results require review. Do not commit generated packages.

## PFAS explorer

See [PFAS.md](PFAS.md) for packaging and local tests. Before building
for Pages restore both cape/ and pfas/samples.json from gh-pages or
regenerate from original sources. EPA only, November 2024 RSL snapshot.
Do not run GitHub Actions or open PRs without explicit approval.

## Unified PFAS workspace

P2.1–P3.3 use the shared dataset header. See PFAS.md for restore and test
commands. Choose Map → Explore 15 depths for the MA-MIW 211 example.
The default Cesium depth diagram aligns local land to zero. It is not absolute
elevation. Preserve gh-pages:pfas/samples.json when deploying.

## R9E · Figure Studio

Reports uses Studio.tsx and studio.css on both datasets. FigureMark.tsx
is the shared vector title block mark. PFAS reporting uses pfas/Studio.jsx,
plan.js, production.mjs and Proof.jsx. Start with unfiltered groundwater,
Reports, AOC 1, Generate preview. See README for demo and limitations.
The old setup key remains readable. Old sample-by-sample capacity is superseded
by automatic sheet planning, and legacy date selections remain available.
Saved presets store demo indices or picked coordinates, not an analytical
snapshot. Editor.jsx keeps undo history in the preview and saves geometry only on
explicit Save layout. Viewport.jsx handles navigation. leaders.mjs computes
the paths shared by preview, export and QA. The view transform must stay out
of exported SVG and PDF. Run node checkeditor.mjs for navigation, editing,
layout persistence and SVG equivalence checks.

Run node checkselection.mjs, node checkstudio.mjs and the existing PFAS,
figure and batch checks. Set OSG_URL to the Pages preview root including
the trailing slash. The default studio test exercises schematic fallback.
SYSTEM_CA=1 with Node system CA and proxy flags requests Esri imagery.
Verify the release preserves both datasets on gh-pages.

## R9F · Shared Figure Studio

Both datasets use studio/ for presentation, editing, layout, leader routing,
navigation and export. studio/Cape.jsx adapts nitrate/chloride station groups
to the editor. Keep chemistry, sampling rules and QA coverage with the dataset.
Saved Cape setups may lack presentation or studio fields. Preserve legacy
locks and bends. Apply style to set affects the open volume.

Run node checkeditor.mjs for PFAS and DATASET=cape node checkeditor.mjs for
nitrate/chloride. FIG_IMAGE can supply a local JPEG for offline Cape tests.
Also run checkfigure, checklibrary, checkbatch, checkbook and checkstudio
(.mjs) against the Pages build.

## R10A · Report Studio

Run node checkreports.mjs against the Pages preview at localhost:4399/OSG/.
The PFAS deep link is pfas/#report. Studio.tsx shares navigation, pfas/Studio.jsx
manages map boundaries, pfas/report.mjs summarizes screened records and
pfas/ReportStudio.jsx renders a draft and browser print sheets. R10A notes lasted
only until preview closes. Figure Studio and its saved setups remain separate.

## R10B · Report assembly

pfas/report.mjs expands the selected template and ordered sections into pages.
The cover is fixed, contents are optional and profile IDs follow the AOC.
Reviewer notes persist across setup changes for the same map scope until
Report Studio closes. Run node checkreports.mjs and inspect /tmp/rs.pdf
for the three-area, 12-page print case. Keep the page masthead separate
from the app header styles.

R10B presentation update uses Figure Studio's frame for the PFAS report
map. Run checkreports.mjs offline and with SYSTEM_CA=1 node --use-system-ca
--use-env-proxy checkreports.mjs for the Esri print check. The executive
percentage counts unique locations with confirmed EPA screening exceedances.

## R10C · Report analytics

pfas/AnalysisPages.jsx registers the frequency, magnitude and matrix sections
with string IDs separate from the numbered AOC profiles. Full investigation
with all three areas now prints 15 pages. Run node checkreports.mjs, also
with SYSTEM_CA=1 node --use-system-ca --use-env-proxy for aerial imagery.
Check pages 10, 11 and 13 of /tmp/rs.pdf. See SCIENTIFIC_METHODS.md for
the different sample and site denominators.

## R10D · Report figures

pfas/ReportFigures.jsx uses the PFAS planner, Sheet, Proof and underground
point groups. Run the R10C checks plus checkstudio.mjs and checkpfas-depth.mjs.
The R10E.2 three-area default has 23 pages with maps on 21–23. Confirm mixed paper sizes with pdfinfo. ReportStudio moves the
dialog out of the modal layer during printing so Chromium respects named pages.
Map edits are scoped to the current Report Studio session and map configuration.

## R10D.1 · Document preview

pfas/ReportViewport.jsx handles scale, pointer navigation and panel expansion.
Keep screen-only sizing separate from named print pages. Run checkreports.mjs
to exercise fit modes, zoom anchoring, pan, resizing, orientation and figure
editing. Verify Letter and landscape sheets with pdfinfo -f 20 -l 23 /tmp/rs.pdf.

## R10E · Assisted report narratives

pfas/narrative.mjs selects prepared AI-assisted passages and recomputes their
facts from scoped PFAS results. No runtime model or API key. The Reader in
pfas/ReportStudio.jsx tracks revisions by audience, selection and page. The
review dialog in pfas/Narrative.jsx shows evidence, supports restoring the
original draft and never changes map data. Run checkreports.mjs and inspect
pages 3–5, 8–10 and 19 of the default three-area report. Include tests for
missing depth and no comparable detections when changing narrative rules.
