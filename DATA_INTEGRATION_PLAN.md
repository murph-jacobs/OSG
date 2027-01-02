# Data integration feasibility · Proposed sequence

## Application review · DI4

Discovery, scientific review and compatibility assessment led to a simplified SQLite demonstration and a repeatable browser export for [Gelman](https://murph-jacobs.github.io/OSG/gelman/). The public release covers the complete selected DI4 dataset. Both Cape Cod readers and the canonical reference remain independent. DI5 and Blender work await separate decisions.

## Original decision before VR2

Can a second environmental data package support a repeatable path from source records to a reviewed site model, existing analysis and client deliverables? Evaluate the package first. Keep the synthetic industrial site as a controlled test for geometry and rendering. A useful data package may support only some of these activities.

For each new package, obtain the source and confirm authorization for DI0 before analysis. Check ownership, permitted use, redistribution and whether this environment is approved for processing. Keep restricted inputs, identifiers, findings and derivatives out of the public repository and Pages. Preserve originals and work on separate copies.

## DI0 · Discovery deliverable

1. Inventory files, sheets, tables, reports and metadata. Record formats, sizes, checksums, counts, time coverage, media and analytes. Distinguish scanned logs from structured intervals. Flag inaccessible files and missing dictionaries.
2. Trace a location through borings, wells, screens, events, samples, results and water levels. Count duplicates, missing identifiers, unmatched records and ambiguous joins. Preserve source keys, raw units, detection qualifiers, limits and methods.
3. Check horizontal coordinates, units, vertical datum, land surface, measuring points, depth direction and interval overlaps. Local depths alone cannot support aligned geometry. Compare water levels by date, screened unit and reference. Do not infer flow from incomparable readings.
4. Where supported, prepare a location map, representative lithology logs, coverage plots and a measured section. Show data gaps and provenance. Separate observed intervals from interpretations. Assess terrain, geology, chemistry, historical and groundwater coverage independently.
5. Compare a sample of the fields with the SM9.2 reference model. Identify direct matches, transformations, missing domains and unresolved assumptions. Estimate reusable work versus site-specific effort.
6. Return a visual assessment with evidence, blockers and a proceed, narrow or stop recommendation for each use. No production import, schema changes, modeling or publication in DI0.

## Conditional follow-up

| Phase | Decision and required evidence |
|---|---|
| DI1 · Scientific and spatial validation | Reconcile units, coordinates, intervals, chemistry and time references. Document exclusions and obtain technical review. |
| DI2 · Canonical compatibility | Specify mappings, relationships, provenance, tests and justified extensions. Review gaps before altering the isolated reference model. |
| DI3 · Ingestion prototype | Load an isolated database. Repeat the import, check counts and selected source values, capture rejected rows and test changed inputs. |
| DI4 · Application compatibility | Test representative maps, analytical cards, sections and report inputs without disturbing the production readers. |
| DI5 · 3D readiness | Identify defensible geometry, model limitations, validation cases and what must remain synthetic. |
| VR2 · Blender feasibility | Test an automated cutaway on controlled inputs. Add real data only where suitable and permitted. |

Review each phase separately. DI0 may justify returning directly to synthetic VR2. DI work does not activate SM9.3, RR8, enterprise feeds or the [scientific CSM program](VISION_ROADMAPS.md).

## VR2 · Reproducibility test

Check availability of Blender, background rendering, memory and CPU performance before considering GPU spending. Local Blender and its Python API require no account, API key or per-call payment. Compute, imagery, licensed assets and engineering time may cost money. No paid service is authorized. Prior automation estimates were hypotheses. Measure manual steps, corrections, runtime and repeatability.

Generate terrain, four geological units, screen geometry and a synthetic concentration volume from versioned inputs. Apply reusable materials, lighting and cameras. Produce a section, exploded view, cinematic still and lightweight GLB. Change a well depth and a geological contact and regenerate without manual scene repair. Verify geometry, scale, coordinate transforms and identifiers independently, then test browser performance. Keep human interpretation and technical sign-off explicit.

Use one reviewed representation for scientific inspection, browser interaction and cinematic output. Preserve the distinction between measured, interpreted, interpolated, simulated and illustrative objects. See [technology options](TECHNOLOGY_OUTLOOK.md) and the [VR1 storyboard](VR1_STORYBOARD.md).
