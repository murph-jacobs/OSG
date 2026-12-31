# SM1–SM7 · Cape Cod scientific capability audit

[Public edition](https://murph-jacobs.github.io/OSG/methods/) · [Manual](https://murph-jacobs.github.io/OSG/methods/SiteLens-Methods.pdf) · [Interval checks](https://murph-jacobs.github.io/OSG/methods/holdouts.csv)

Application baseline dac1bce. SM1 inventories the decision points below. Chapter 2 implements SM2 as a self-assessment. SM3 documents inputs, equations, exclusions and uncertainty. SM4 provides the public reader and entries from the homepage and training. SM5 uses the actual HI function, 1995 survey and spatial holdouts. Chapters 18–19 cover SM6. SM7 prints all chapters and a linked contents page. Chapter 20 identifies the evidence and reproduction limits.

| Workflow | Source and decisions | Transfer and verification |
| --- | --- | --- |
| Data preparation | scripts/schema.sql, scripts/checks.sql, pfas/core.mjs and scripts/package-pfas.mjs. Release-specific keys, sample purpose, unit and tuple conventions. | Replace the importer, reconcile a duplicate and bounds. Check observation counts separately from station counts. |
| Explore, analysis filters, Home, Split and Views | main.tsx, criteria.ts, pfas/model.mjs and MapStudio.tsx. Spatial grouping, interval peak and legend selection change visible sets. Home resets navigation. | Replace bounds and initial filters. Validate an overlapping location at two depths. Recheck browser retention on shared devices. |
| Terrain, cutaways, survey and geology | Land.tsx, vertical.ts, calibration caches, TERRAIN.md and GEOLOGY.md. Modern elevation and reviewed log intervals. | Rebuild terrain, datum control and coverage masks. Test missing logs and water. No inferred aquifer solid. |
| Sections, figures and intelligence | sectionData.ts, sectionProfiles.ts, Callouts.tsx, SavedSections.tsx, Intelligence.tsx. Projection and annotations are distinct from observations. | Review corridor, offsets, axis and units. Replace curated stations, story text and cameras. Verify exported PDF/SVG scale. |
| Trends and plan-view interpolation | trends.ts and plume.ts. Current band affects adjustment. Calendar year and location selection affect IDW. | Review censoring, autocorrelation and spatial support. Numerical checks do not validate environmental inference. |
| Head contours and surface | head1995.json, groundwater.ts, GroundwaterSurface.ts. Nine qualified inputs and fixed triangulation. | Rebuild geometry, datum conversion and well qualification per event. Quashnet UX10E remains historical exploratory evidence. |
| PFAS analysis, map and HI | pfas/core.mjs, epa.json, hazard.mjs and hiMap.mjs under pfas/. RSL status, concentration and mixture are different classifications. | Renew criteria and unit mapping. Verify near-threshold, flagged, missing and censored samples. |
| PFAS figures and reports | pfas/report.mjs, pfas/reportQA.mjs and SCIENTIFIC_METHODS.md. Sheet selection differs from summary populations. | Replace rectangles, imagery and narrative. Reconcile a paired result with QA and area totals. |
| Flight Studio | FlightStudio.tsx, FlightPresets.tsx, FlightRibbon.tsx and pfas/flight.mjs. Viewpoint, highlights and the chosen interval are separate. | Replace route, campaign filter, camera, elevation and allowable lateral and vertical distances. |
| Chloride curtain and nitrate decision | chlorideField.ts, ChlorideCurtain.ts and scripts/methods-validation.py. Single and adjacent-group removals. | New analytes and routes need separate holdouts. A finer grid cannot increase information. |

## Rebuild and release

1. Restore the demo following DEVELOPER_SETUP.md. Use the numerical commands in chapter 20. Run python3 scripts/methods-validation.py from the root. The output contains derived interval tests for the two public analytes only. Check the diff, expected metrics and chapter text together. The file has a fixed simple schema without embedded commas. Do not pass private rows to this workflow.
2. Run npm run build:pages and serve dist using the preview command in DEPLOYMENT.md at http://127.0.0.1:4791/OSG/. With OSG_URL unset run node checkmethods.mjs --print to write dist/methods/SiteLens-Methods.pdf. Chrome is configurable with CHROME. Confirm 21 pages and review rendered pages. The PDF is a Pages artifact and is removed by a subsequent clean build.
3. Stage dist/methods, landing and guide entries and their changed hashed dependencies including landingScene. Use the production worktree process in DEPLOYMENT.md. Compare preexisting assets byte for byte. Do not update app.html or pfas/ for this release.
4. Run node checkmethods.mjs against the assembled and live roots with OSG_URL ending in /OSG/. Keep the generated PDF in dist for byte comparison. Exercise landing, guide and training checks. The guide uses an absolute production Quick Start download, so check that download on the production origin.

## Evidence boundaries

The CSV contains 268 interval targets × two holdout designs × two analytes. The nitrate midpoint is a validation scenario only. Chloride tests target the observation coordinates and nitrate tests the projected route. Results are internal checks. The website reports prior 1995 and Quashnet comparisons separately from the reproducible snapshot checks. Source study chronology and later display decisions are recorded in SCIENTIFIC_METHODS.md. An independent field review, a jurisdiction-specific regulatory update and an enterprise data connection are outside this edition.
