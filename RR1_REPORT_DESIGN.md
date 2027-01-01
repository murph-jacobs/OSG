# Reporting Reimagined · Investigation and report design

**RR1 · Design draft 01 · SL-CC-2022-09**

[Read the manuscript](RR1_PFAS_REPORT.md) · [Writing standard](REPORT_NARRATIVE_GUIDE.md) · [Evidence and reproduction](RR0_PFAS_NARRATIVES.md#evidence-for-reviewers) · [Product principles](DESIGN_PRINCIPLES.md)

RR1 defines the study, narrative, evidence and reading experience. The [RR3 preview](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/) extends through the interactive depth profiles. The full design below remains a proposal for review.

## The decision this report informs

An environmental project manager is preparing for the next groundwater monitoring discussion. If two locations have nearly identical maximum PFOS concentrations, is a single depth at either location enough to describe the investigation?

Start with the two maxima. Compare like depths. Then put the apparent pattern to a harder test at 215, where the next samples change what a reader might infer from two non-detects. Close by identifying which intervals would be useful to revisit and what another round could establish. The intended outcome is a more informed sampling discussion. The demonstration does not prescribe a remediation decision.

## Investigation record

- **Study.** Western Cape Cod groundwater, September 19–21, 2022. Include every M01 observation at MA-MIW 211–215 in that window from the [USGS v2.0 release](https://doi.org/10.5066/P145WXTD). The five profiles offer 13–15 depths per location, one laboratory and a short sampling period. They were chosen after inspection for their instructional value. This is a single-period review. The separate 2024 repeat visits used different laboratories and are outside the report.
- **Source lock.** Use [the demo manifest](scripts/demo-snapshot.json) at snapshot `9d76da579619b05ee2a0792c31ba4bd29e2cb19f`. The expected SHA-256 for `pfas/samples.json` is `98f61542de40d7199ff0e9027c77f4f344533643cdd7a62984b32eb21492a6a6`. Preserve original ID as text, date, time and medium together. Retain lab, source coordinates and datum, depth, midpoint reference, result tuples and flags. Never bind an exhibit to the current application filter or to row order alone.
- **Measures.** PFOS leads. PFOA and PFHxS test whether the same interval represents other compounds. Calculate the four-compound Hazard Index separately with [the existing engine](pfas/hazard.mjs). The 2024 method is retrospective. Recheck [EPA rulemaking](https://www.epa.gov/sdwa/proposed-pfas-rescission-rule) before publication and preserve the method version on this draft.
- **Exclusions.** Other dates, installations, surface water, the three historical reporting rectangles and other datasets remain outside this selection. The public browser snapshot omits QA rows. No field program, client history, source attribution, regulatory finding or time trend is assumed.
- **Identity.** Keep this draft identifier, data cutoff, source, review status and table numbers together. A later issued report needs a reviewed revision shared by the interactive and print editions. Changing the reviewed selection or method requires renewed verification. Keep later corrections traceable.

## Reading sequence

The seven labels below merge the related topics in the initial ten-part outline. Study area includes the monitoring program. Deeper samples includes the section. Follow-up joins conclusions with the options they support. The manuscript holds the full answer even with static figures. The headings and descriptions below are design instructions.

| Chapter | What the reader should understand | Proposed action and corresponding print evidence |
| --- | --- | --- |
| 01 Overview | Similar maxima hide a difference of about 40 ft in **local sample depth**. | “Compare the two profiles” opens 211 and 214 with their maxima selected. Print the two depths with the overview and refer to Table 2. |
| 02 Study area | Five positions represent 71 distinct samples. Sampling coverage varies. | Select any location on an aerial map or in Table 1. Show date, sample count, PFOS detections, qualified maximum and depth. At 212 keep the dilution flag beside 475. Print the numbered map, Table 1 and the three shallow results. |
| 03 Profiles | The higher result changes sides with depth. The highest PFOS sample at 214 also misses two other compound maxima. | Switch between peaks, the two depth pairs and the pair near 97 ft. Inspect the other compounds at 214 in a separate comparison. Print the two profiles and Tables 2–3. |
| 04 Deeper samples | Two consecutive non-detects at 215 do not establish a lower boundary. | Step through the four observations, expand to all 13, then place the profile in the five-location section. Print all four highlighted points with context and Table 4. |
| 05 Screening | The bounds on a mixture can cross 1 even when only one component was detected. | Inspect one unresolved sample, expand the calculation and identify each limit. Print the benchmark, interval, components and Table 5. |
| 06 Follow-up | A different question calls for different sampling points. | Link each proposed comparison back to its exact records. Return to the same paragraph. Print the relevant table numbers and preserve conditional wording. |
| 07 Sources | A reviewer can reproduce the evidence independently. | Make the scoped results, methods, data release, qualification notes and version available together. Provide the corresponding static appendix and working citations when the report is issued. |

## Four key views

### 1 · Opening map

Use the SiteLens mark, Inter Variable and the dark homepage palette (#061824 with #60ebd7 accents). Set **PFAS at depth** above the dates, a short A-style comparison and a single primary action. Place all five positions to the right of the text. Use numbered pins with 211 and 214 emphasized as the selected pair. Their common color denotes selection only. Show the north arrow, metric scale and imagery credit. Avoid boundaries and concentration contours.

For the static study use the verified 3000 × 1800 local USDA NAIP image from USGS The National Map. Apply the Web Mercator bounds and pixel transform in [sheetImagery.ts](sheetImagery.ts) to the original location coordinates. Where an aerial image is unavailable, use the same numbered locations on a scaled outline map with Table 1. Never imply an imagery acquisition date from the sampling dates.

### 2 · Two profiles, one comparison

Move to the light technical palette (#f2f6f7 paper, #14374a text, #006c68 actions). On a wide screen, place a short question and narrative beside the figure. Use a shared, zero-based concentration scale for the two profiles. Draw a row per measured depth with a numeric result. For the pair view, 0–350 ng/L covers both profiles. A view including 212 needs room for 475. Show non-detects as open symbols with the original less-than value, never as a bar of length zero. Label low-level detections with n and its meaning. Avoid connecting observations through unsampled space.

The 37 and 76 ft view marks two pairs together so the reversal is immediately visible. At 97 ft show both results and the method detection and reporting limits at 214. Treat 1.3 ng/L as a qualified detection. Avoid a precise concentration ratio. At 214, Table 3 uses the same two records across all three analytes. A selection change must preserve the original paragraph and provide a return to the cited view.

### 3 · The central question at 215

Use sample C as the model. Keep the answer in the prose and change only the emphasis within the exhibit. All three states must be reachable directly.

1. **Two non-detects.** Show six successive samples from 66.15 to 116.18 ft. Emphasize 76.16 and 86.17 ft with open symbols and the upper bounds. Label the view “6 of 13 samples”. Leave the deeper rows visible.
2. **Deeper samples.** Focus the next two detections at 96.18 and 106.19 ft. Preserve the earlier values and the following non-detect. The caption explains why the two earlier samples could not establish a lower boundary.
3. **Full profile.** Show all 13 observations. Preserve the 30.13 ft gap from 136.20 to 166.33 ft on a scaled depth plot. Keep the four focal points labeled. Let the reader inspect a result and restore the original selection.

A later section or guided flight may use the same sample selections. For a local-depth diagram, zero is local land surface at each location. Label that convention prominently. Never depict a shared elevation or physical flow path from those depths. For elevation-aligned views follow [vertical policy](VERTICAL.md) and omit the unresolved 213 point from aligned geometry with a visible explanation. A simple section showing discrete points is sufficient. No inferred PFAS curtain, plume envelope or interpolation.

### 4 · An unresolved result

Show all three screening counts before focusing on 211 at 106.38 ft. On one dimensionless axis mark the detected contribution of 0.64, the benchmark at 1 and an open upper endpoint at 1.241. Use a label and distinct symbol for each endpoint. Explain that the shaded extension represents possible contributions below reported limits. The alternative table must preserve the strict inequality. Keep the method date and scope visible in both states.

## Evidence checks for the manuscript

Run the [RR0 selection and verification](RR0_PFAS_NARRATIVES.md#reproduce-the-review) after [setup](DEVELOPER_SETUP.md). All identifiers below refer to groundwater in September 2022 and must be resolved together with the date and time. Check complete profiles before citing maxima. Preserve the source qualifiers and result limits on inspection.

| Claim | Source check |
| --- | --- |
| Network | The greatest horizontal separation is 305.49 m between 211 and 215 (GRS 80 ellipsoid). Use the source NAD83 coordinates and calculate geodesic distance, not raw Web Mercator length. |
| Table 1 | 15, 14, 14, 15 and 13 records in location order. PFOS detections 12, 10, 6, 10 and 6. Four n flags, one d flag, 27 non-detects. See RR0 for maximum IDs. |
| Table 2 | Compare 211 on Sep 19 and 214 on Sep 20. Each pair uses matching final ID digits 02, 06 or 08. The ID prefixes are 4138140703042 and 4138150703033. Interpret local depth only. |
| Table 3 | All 15 samples at 214 on Sep 20. ID 413815070303302 at 13:20 gives PFOS/PFOA/PFHxS of 342/49.9/289 ng/L. ID 413815070303304 at 13:50 gives 317/53.6/318. Maximum depths differ by 20.05 ft. All six readings have blank remarks and flags. |
| Table 4 | At 215 on Sep 20, IDs 413817070303005 through 413817070303010 give six consecutive depths. Their PFOS results are 66.5, <1.8, <1.8, 9.1, 3 and <1.9 ng/L. |
| Table 5 | ID 413814070304209 at 15:30 Sep 19. The index is at least 0.64 and strictly less than 1.241. Check 28 above, 37 at or below and 6 unresolved. |
| Vertical exception | ID 413815070303503 at 08:50 Sep 21 has a −9.97 ft discrepancy. Retain the chemistry, including 168 ng/L PFOS. Do not borrow a midpoint from another visit. |

To reproduce Table 3, use the same validated rows and report the maximum of each compound over the complete profile, independently of the two illustrated samples.

```sh
node --input-type=module <<'JS'
import data from './public/pfas/samples.json' with {type:'json'}
import {validate} from './pfas/core.mjs'
import assert from 'node:assert/strict'
const profile = validate(data).samples.filter(s => s.type === 'GW' &&
  s.date === '20220920' && /^MA-MIW\s+214-M01-/.test(s.name))
assert.equal(profile.length, 15)
for (const name of ['PFOS','PFOA','PFHxS']) {
  const hits = profile.filter(s => s.results[name][1] === '')
  const peak = Math.max(...hits.map(s => +s.results[name][0]))
  for (const s of hits.filter(s => +s.results[name][0] === peak))
    console.log(name, s.id, s.time, s.depth, s.results[name])
}
JS
```

## Reading and review criteria

- The report should work from the overview through the sources without opening the application, logging in, changing a layer, playing a film or running an AI model. Avoid a toolbar, free-form filters and a second dashboard.
- On desktop allow about 1,224 px of content with a 455 px reading column, a 54 px gap and a fluid figure. Prefer a single readable column on narrow screens. Keep labels with their measurements. Use a chapter menu, large touch targets and a compact paired table on phones. Support keyboard control, visible focus, text alternatives, reduced motion and a non-WebGL path.
- Use the same sample keys for narrative selections, plots and analytical cards. A card shows ID, date, time, lab, compound, units, depth reference, value, flag, detection limit and reporting level. An expanded result must close back to its trigger. Announce changed values and avoid hover-only information.
- Test whether a reader can explain the peak-depth difference, find the two deeper detections and identify why a mixture classification is unresolved. Distinguish a misunderstanding of the text from a difficulty operating the figure.
- Before release, reconcile the approved manuscript, static tables, interactive selections, eventual PDF and supporting data. Verify desktop and mobile, keyboard, print and fallback states. Require independent technical review, a current benchmark review and release approval. Neither the draft nor the storyboard is a client deliverable.

## RR2 and RR3 implementation boundary

RR2 delivered the publication shell, cover, executive summary and study area at `/OSG/reports/cape-cod-pfas-2022/`. RR3 added three linked analytical figures and sample cards. Use only working navigation and actions. Keep later interactions and downloads out of the published interface until available. Follow [deployment](DEPLOYMENT.md) for live review. See [the roadmap](ROADMAP.md) for subsequent phases.
