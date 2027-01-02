# SiteLens in Remediation Experiment

## Current direction · DI4 public application review

[Gelman Sciences](https://murph-jacobs.github.io/OSG/gelman/) is the third SiteLens application. The owner approved the complete DI4 browser dataset for public review through GitHub Pages. All three applications share a dataset selector. Preserve the Cape Cod readers and isolated SM9.2 reference. See [application architecture](ARCHITECTURE.md), [setup](DEVELOPER_SETUP.md) and [deployment](DEPLOYMENT.md). Keep source archives, database files and internal evaluation material separate. DI5 and VR2 remain paused. RR7 is live. RR8 and SM9.3 remain deferred.

## Reporting Reimagined

The [RR7 public report](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/) covers all seven interactive chapters with a focused study of 71 groundwater samples. The proposed client deliverable pairs a readable investigation with a fixed PDF. Interactions should explain a finding the author has already established. The owner chose third-person consulting language and approved A for executive findings, B for technical discussion and especially C for investigation through questions. See the [writing standard](REPORT_NARRATIVE_GUIDE.md), [RR1 manuscript](RR1_PFAS_REPORT.md), [design](RR1_REPORT_DESIGN.md) and [latest status](HANDOFF.md). Existing Report Studio behavior is unchanged.

## Public demonstration through PM2.15

Use the homepage V7 film and six interactive showcases for stakeholder walkthroughs. Explore, Analyze and Deliver show the workflow. Flight Studio, Hazard Index and the chloride curtain illustrate individual tools. The gallery presents six outputs. Under the hood links evidence, methods, architecture and the reference model. Keep examples distinct from live calculations and explain uncertainty, screening limits and internal validation. See [media recovery](VIDEO_PRODUCTION.md) before changing video assets.

## Enterprise context after SM9.2

The envisioned routes are either EQuIS EIA report exports into Microsoft Fabric in Azure or the internal data warehouse feeding Fabric Gold views. Both would map to the canonical model. The export format is flexible. Determine which feed owns each domain and check overlapping chemistry. The shared contract could be implemented as governed views. A separate database is optional. Any pilot belongs in private infrastructure.

For demonstrations, distinguish measurements from calculations and reviewed interpretations. Record what the viewer tried, where the evidence became unclear, what they would need for their site and which decisions justify further work. Keep identifying client details out of public Git.

SiteLens began as Open Source Geospatial (OSG). The goal is to demonstrate what open-source mapping can do for environmental remediation teams. The project owner works in digital delivery and demonstrates SiteLens to scientists and GIS practitioners. Explain environmental assumptions and invite technical review.

## A demonstration worth preserving

1. Find a location in MapLibre and see the selected interval in Cesium. Compare co-located screens and their sampling histories.
2. Draw a transect, inspect projected observations, pin analytical results and export a legible cross section. The report examples from practice use leader lines connecting chemistry boxes to wells and borings.
3. Select monitoring locations for one period and elevation band. Inspect which measurements enter the model, where coverage stops and how display choices affect interpretation.
4. Eventually compare interpolation methods on identical inputs and assess trends at individual intervals.

Practitioners often start with a point shapefile. SiteLens currently selects locations from the Cape Cod release. External point import, client EDD ingestion and lithology modeling are future possibilities. Chemistry and screen data alone cannot establish stratigraphic contacts. Keep confidential project data out of the public demonstration.
