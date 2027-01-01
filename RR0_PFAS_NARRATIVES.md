# At what depth did PFOS concentrations peak?

**Cape Cod, Massachusetts · September 19–21, 2022**

Reporting Reimagined · RR0 editorial review · [Writing guide](REPORT_NARRATIVE_GUIDE.md) · [USGS data release](https://doi.org/10.5066/P145WXTD)

These original, AI-assisted passages demonstrate a possible reporting voice. SiteLens selected five profiles from public data. This is a draft for discussion, with no agency endorsement or professional sign-off. The passages are alternatives and excerpts, not consecutive sections of an issued report.

## A · Executive summary

Two monitoring locations on western Cape Cod had nearly identical peak concentrations of perfluorooctane sulfonic acid (PFOS). At MA-MIW 214, the highest concentration occurred about 37 feet below land surface. At MA-MIW 211, it occurred about 76 feet down. A map showing only the highest value at each location would hide that difference.

We reviewed 71 groundwater samples collected September 19–21, 2022. The laboratory detected PFOS in 44 samples, with at least one detection at each of the five locations. Because the review covers only one visit to each location, we cannot tell whether the differences persisted.

## B · Technical discussion of the same finding

The highest PFOS concentrations measured at MA-MIW 211 and MA-MIW 214 were 343 and 342 nanograms per liter (ng/L), respectively. At MA-MIW 211, the highest result occurred at 76.32 feet below land surface. At MA-MIW 214, it occurred at 36.77 feet.

The contrast was particularly clear in the samples collected near 97 feet. At MA-MIW 211, the laboratory measured 186 ng/L at 96.37 feet. At MA-MIW 214, it reported 1.3 ng/L at 96.94 feet. The latter result was above the method detection limit of 0.93 ng/L but below the reporting level of 1.9 ng/L. The laboratory identified PFOS in that sample, although the concentration is less certain.

Each depth is measured from the local land surface. To compare the elevations of the samples, both locations must first be referenced to the same vertical datum.

## C · A finding from one profile

### What did the deeper samples show at MA-MIW 215?

The laboratory did not detect PFOS in samples collected 76.16 and 86.17 feet below land surface. It reported both results as less than 1.8 ng/L. If sampling had ended there, the profile would have missed two deeper detections. The next two samples contained 9.1 ng/L at 96.18 feet and 3 ng/L at 106.19 feet.

Those four samples illustrate why a pair of non-detects cannot establish the lower boundary of PFOS in groundwater. We know the results at the sampled depths. The concentrations between them remain unknown.

## D · A figure caption

### PFOS at MA-MIW 212 · September 21, 2022

The shallowest sample, collected at 26.71 feet below land surface, contained 475 ng/L of PFOS, the highest result among the five profiles. The laboratory flagged this result for dilution. The next two samples contained 1.9 ng/L at 36.73 feet and 120 ng/L at 46.74 feet. Each symbol represents a separate sample.

## E · Explaining an unresolved screen

### Why couldn't we classify six samples?

We applied the 2024 four-compound Hazard Index method retrospectively to the September 2022 samples. The index was above the screening benchmark of 1 in 28 samples and at or below 1 in 37. For six samples, the laboratory results left both outcomes possible.

One of those samples came from 106.38 feet below land surface at MA-MIW 211. Of the four compounds in the index, the laboratory detected only PFHxS. Its contribution to the index was 0.64. The laboratory reported the other three compounds as non-detects. At concentrations below their reported limits, those compounds could still contribute enough to bring the index above 1. Counting them as zero would give a more definite answer than the measurements support.

PFOS is assessed separately from the four compounds in this screen. These screening results cannot establish exposure or determine drinking water compliance.

**Reading key for the screening example.** PFAS means per- and polyfluoroalkyl substances. PFOS is one member of this family. The four [mixture components](SCIENTIFIC_METHODS.md) are perfluorohexane sulfonic acid (PFHxS), perfluorononanoic acid (PFNA), hexafluoropropylene oxide dimer acid (HFPO-DA) and perfluorobutane sulfonic acid (PFBS).

## F · Conclusion and an option for follow-up

A comparison of the highest PFOS results alone would give little reason to distinguish MA-MIW 211 from MA-MIW 214. The depth profiles show why both locations merit a closer look. Near 37 feet, the higher concentration was at MA-MIW 214. Near 76 feet, the higher concentration was at MA-MIW 211.

If the next monitoring round is intended to assess whether that pattern persists, consider sampling both depth intervals at both locations again. Keep the individual sampling points consistent and check that the laboratory methods and reporting limits are comparable. That would allow a direct comparison with September 2022. Establishing a longer-term trend would require additional rounds.

---

## Editorial review

- **A and B** give the reader the same finding at different levels of detail. Does the opening explain the consequence quickly enough? Would the project team prefer the two concentrations in the opening paragraph?
- **C and D** test a question-led explanation and a short figure caption. C is the proposed tone for guided exploration. D assumes a future figure that displays discrete samples.
- **A and E** use “we” for the work of the report authors. **F** uses conditional language for a possible action. The report authors performed the reanalysis. They did not collect the field samples.

**Proposed interactions for discussion only.** “Compare the profiles” would first show the two maxima, then the pair near 97 feet with the reporting level visible. “Inspect the deeper samples” would mark the four observations at 215 without filling gaps. “Check the calculation” would show the four contributions at 211. A print reader would see the labeled profiles and a calculation table. No interaction is required to understand the passages.

## Evidence for reviewers

The sample selection is a deliberate illustration of vertical variation. It excludes other September work, other visits and other installations sharing a location number. It is independent of the three-area, all-date [Report Studio investigation](PFAS_INVESTIGATION.md). The comparisons were selected after examining the data. They do not estimate how common these patterns are elsewhere.

Use the restored USGS v2.0 demo file `public/pfas/samples.json` from [the pinned snapshot](scripts/demo-snapshot.json) at `9d76da579619b05ee2a0792c31ba4bd29e2cb19f`. Select groundwater only, September 19–21 inclusive, names beginning with MA-MIW 211 through 215 followed by `-M01-`. Each group has one coordinate pair, a single sampling date and one result per sampled depth. SGS Orlando analyzed the samples. The browser export excludes QA rows. No independent validation of laboratory data packages is implied.

| M01 profile | September day | Samples | PFOS detected | Non-detects | Maximum (ng/L) | Depth (ft below land) | USGS ID of maximum |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 211 | 19 | 15 | 12 | 3 | 343 | 76.32 | 413814070304206 |
| 212 | 21 | 14 | 10 | 4 | 475 d | 26.71 | 413814070303801 |
| 213 | 21 | 14 | 6 | 8 | 173 | 37.05 | 413815070303502 |
| 214 | 20 | 15 | 10 | 5 | 342 | 36.77 | 413815070303302 |
| 215 | 20 | 13 | 6 | 7 | 223 | 46.09 | 413817070303003 |
| **Total** | | **71** | **44** | **27** | | | |

The 44 detections include four with the `n` flag and one with `d`. A `<` remark identifies a non-detect. Retain the bound and the original flag separately. All compound concentrations below are in ng/L.

| Passage | Supporting records and checks |
| --- | --- |
| A, B | The two maximum depths differ by 39.55 ft. The samples near 97 ft are 413814070304208 and 413815070303308. The latter PFOS tuple is 1.3, blank remark, n, 0.93, 1.9. Do not calculate a precise ratio with this low-level detection. |
| C | At 215, IDs 413817070303006 through 413817070303009 in depth order report <1.8, <1.8, 9.1 and 3. Do not extrapolate through unsampled intervals. |
| D | At 212, IDs 413814070303801 through 413814070303803 report 475 d, 1.9 and 120. This is the maximum of the selected profiles only. |
| E | ID 413814070304209. PFHxS 6.4, PFNA <2, HFPO-DA <4 and PFBS <2. Using [the existing method](pfas/hazard.mjs), the lower bound is 6.4/10 = 0.64. The upper bound is exclusive at 0.64 + 2/10 + 4/10 + 2/2000 = 1.241. Recheck [EPA rulemaking](https://www.epa.gov/sdwa/proposed-pfas-rescission-rule) before any release. |
| F | Near 37 ft, 211 measured 153 at 36.28 ft and 214 measured 342 at 36.77 ft. Near 76 ft, 211 measured 343 at 76.32 ft and 214 measured 138 at 76.85 ft. These are nearby local depths on different days. No interpolation or alignment by elevation was used. |

**Vertical review remains open.** At MA-MIW 213-M01-03RT (413815070303503), the reported midpoint of −20.99 ft NGVD 29 plus 47.07 ft of depth gives 26.08 ft. The [land reference](vertical-closure.json) is 36.05 ft. The September 2020 record at the same ID and depth lists a midpoint of −10.97 ft NGVD 29. Use that earlier value only as a lead for checking the records. The discrepancy is −9.97 ft. Retain the chemistry and reported depth, flag the record and review the source before relying on its position in an elevation-aligned comparison. Do not silently correct it. See [vertical reference policy](VERTICAL.md).

### Reproduce the review

From the repository root, follow [developer setup](DEVELOPER_SETUP.md) and run `node scripts/setup-demo.mjs --check`. With Node 24, the following read-only check prints the original records in depth order, including the sample time, PFOS tuple, screening bounds and vertical review flag. The tuple order is value, remark, flags, method detection limit and reporting or quantitation limit. Use `python -B scripts/check-hazard.py` for the independent full-release arithmetic check.

```sh
node --input-type=module <<'JS'
import data from './public/pfas/samples.json' with {type:'json'}
import {position, validate} from './pfas/core.mjs'
import {hazardIndex} from './pfas/hazard.mjs'
import {sampleHeight} from './vertical.ts'
const rows = validate(data).samples.filter(s => s.type === 'GW' &&
  s.date >= '20220919' && s.date <= '20220921' &&
  /^MA-MIW\s+21[1-5]-M01-/.test(s.name))
const counts = {}
for (const [name, group] of Object.entries(Object.groupBy(rows, s => s.name.split('-M01-')[0]))) {
  const detected = group.filter(s => s.results.PFOS[1] === '')
  console.log(name, group.length, detected.length, Math.max(...detected.map(s => +s.results.PFOS[0])))
  for (const s of group.sort((a,b) => a.depth - b.depth)) {
    const hi = hazardIndex(s)
    counts[hi.status] = (counts[hi.status] ?? 0) + 1
    const h = sampleHeight(s, position(s))
    console.log(s.id, s.date, s.time, s.depth, s.results.PFOS, hi.status, hi.lower, hi.upper,
      h ? (h.review ? ['review', h.closure] : 'ok') : 'unpositioned')
  }
}
console.log(rows.length, counts)
JS
```
