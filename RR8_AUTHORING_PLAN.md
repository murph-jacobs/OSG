# RR8 · Repeatable report authoring

**Decision after RR7 — deferred pending stakeholder feedback.** The owner approved preserving this proposal only. No RR8 work is authorized. Keep [Reporting Reimagined](https://murph-jacobs.github.io/OSG/#reporting), [PFAS at depth](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/) and its Edition 02 PDF as the demonstration baseline.

The question for RR8 is whether an environmental professional could produce a second investigation of comparable quality without rebuilding each chapter, figure and print layout. The present demonstration was developed specifically for the September 2022 study. It already meets the initial presentation goal.

## What to learn before committing

Demonstrate the existing report to environmental project managers, senior technical reviewers, remediation professionals, client-facing account managers, digital transformation leaders and, where appropriate, client representatives. Let each person explore a finding and trace it to a laboratory record. Ask three questions.

1. Would you want to receive a report this way?
2. Would this change how you communicate investigation findings to clients?
3. If you could produce one of these reports for your own project, would you?

The third question tests demand for authoring. Ask for a concrete project, the decision the report would support, the current review process and any filing requirements. Record anonymized observations, friction and requests separately from proposed solutions. Keep confidential project information out of the public repository.

After feedback, compare demand for authoring with priorities such as client delivery, enterprise integration or another need raised by reviewers. Continuing to demonstrate RR7 remains an option. Return to the owner for a decision before starting any phase. Neither an enterprise adapter nor a live AI service is a prerequisite.

## Proposed Report Studio experience

Keep [Report Studio](README.md#report-studio--r10e2) available for traditional technical drafts, static analytical figures, tables, written findings, conventional cross-sections and printable PDFs. It already supports area selection, report configurations, section ordering, analytical sheets and draft review.

A proposed **Create interactive report** option would add explorable laboratory records, responsive findings, interactive maps and guided underground investigations. Clients would receive a focused report and a companion PDF suitable for review and filing. Authors would retain control over content and publication.

| Step | Author decisions and output |
|---|---|
| 1 · Define the study | Set the project name, period, objectives, audience and intended decision. |
| 2 · Select evidence | Choose locations, sampling events, compounds and results. Record the source revision, selection rules and exclusions. |
| 3 · Identify findings | Examine significant observations, comparisons, uncertainties and exceptions alongside source records. |
| 4 · Build the story | Choose and order chapters, interactive figures and guided investigations. Set the opening view for each figure. |
| 5 · Prepare the narrative | Draft passages using the permanent writing guide. Accept, revise or reject suggestions and select findings for the executive summary. |
| 6 · Review | Reconcile claims, calculations, tables, maps and laboratory records. Resolve review comments and obtain professional approval for issuance. |
| 7 · Publish | Produce coordinated HTML and PDF editions with the same revision, reviewed findings, figure references and tested QR destinations. |

## Reusable components to evaluate

| Foundation | Candidate for reuse |
|---|---|
| RR2 | Interactive executive summary, study area, sampling map and results table |
| RR3 | Analytical profiles, linked results and laboratory cards |
| RR4 | Measured cross-section and guided underground investigation |
| RR5 | Hazard Index visualization with uncertainty bounds and unresolved cases where applicable |
| RR6 | Professional print layout, matching exhibits and QR links |
| RR6.1 | Analytical maps with linked text boxes and a landscape PDF exhibit |
| RR6.2 | Compound, location and depth controls, shareable views and calculated findings |
| RR7 | Public presentation and discovery through a focused interactive preview |

Preserve the [design principles](DESIGN_PRINCIPLES.md), navy and mint styling, readable typography, labels and shape cues, keyboard access and mobile layouts. Choose components that answer the study question. Keep the homepage preview separate from private project delivery.

## Candidate second investigation

**Beyond the shallow sample**
*An investigation of vertical PFAS distribution in groundwater*

The preliminary November 16, 2022 Cape Cod selection contains 42 land-referenced groundwater samples at MA-MIW 336, 343 and 346. Verify the selection, sample types, quality controls, depth references, qualifiers and suitability against the pinned public source before drafting. This is a candidate study, separate from the September report.

### Did the shallowest sample capture the highest PFOS concentration?

> At MA-MIW 346, the laboratory reported a PFOS concentration of 644 ng/L at 11.93 feet below land surface. The sample collected at 88.25 feet contained 2,260 ng/L, approximately 3.5 times the shallowest result. The laboratory flagged both results for dilution.

This illustrative passage compares two measured depths. Check the full profile before identifying a maximum. One sampling event cannot establish persistence. The author could inspect both records, accept or edit the passage, insert an analytical map, generate a depth comparison and promote the observation to the executive summary.

### Scientific and editorial controls

Follow the [narrative guide](REPORT_NARRATIVE_GUIDE.md) and [scientific methods](SCIENTIFIC_METHODS.md). Use third-person consulting language, executive openings, technical evidence and question-led exploration. Keep calculations deterministic and independently reproducible. Any optional AI assistance would support drafting and interpretation under professional review. The environmental professional remains responsible for conclusions and approval.

Preserve units, sample identifiers, dates, depth references, non-detect bounds, missing values, laboratory flags and screening limitations. Reconcile differences between full-study totals and representative figure samples. Keep the reviewed report and its source selection traceable when readers explore alternate views. Recheck both editions after changing data or methods.

## Proposed milestones

Each phase requires separate approval. These subdivisions preserve the discussion for future planning.

| Phase | Scope | Evidence of progress |
|---|---|---|
| RR8.0 | Authoring architecture and feasibility | Document user needs, existing Report Studio capabilities, reusable parts and gaps. |
| RR8.1 | Reusable report structure and templates | Define study metadata, evidence, chapters, figures and edition settings. Test the structure against the existing report. |
| RR8.2 | Second investigation | Verify the candidate data and try the templates on a different scientific question. Document what still requires custom work. |
| RR8.3 | Interactive authoring interface | Prototype the guided workflow and author-controlled figure selections. |
| RR8.4 | Assisted narrative development | Draft evidence-linked passages, support editorial changes and test uncertain results. |
| RR8.5 | Scientific reconciliation and technical review | Trace statements to records, check denominators and qualifiers and record review decisions. |
| RR8.6 | Coordinated HTML and PDF production | Compare both editions, inspect print layouts and test links and QR codes. |
| RR8.7 | Report Studio integration | Offer the new workflow alongside conventional reporting and verify existing workflows remain intact. |

The first practical test of reuse would be RR8.2. Compare the effort and custom work required for the second investigation with the original demonstration before investing in the full authoring interface.
