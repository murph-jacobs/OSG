# UX10A.1 · Public groundwater and subsurface evidence

**Decision.** Advance the 1995 pilot to well-by-well validation. Preserve the original [UX10A findings](GROUNDWATER_AUDIT.md) as the baseline. No hydraulic surface has been accepted. For PFAS, pursue the Quashnet survey and retain a separate regional reference option. Do not substitute the historical nitrate survey.

## Groundwater records

The [USGS Water Data API](https://api.waterdata.usgs.gov/ogcapi/v0/collections) returned 4,285 USGS site IDs in the common study window. Of 14,812 NGVD29 field records, 14,718 had numeric values, Approved status and the single Static qualifier at 1,500 IDs. The NAVD88 series shares the same set of field visit IDs. Never pool the two as independent measurements. A field approval does not establish hydrogeologic comparability.

All 664 historical water site IDs match, including the 68 absent from the released map. Those 68 have 56 distinct USGS coordinate pairs, of which 39 are additional to the other 596 stations. They include 17 GW-TH records. Of 275 previously unmapped readings, 273 match a single eligible agency head within 0.01 ft. Check construction, position accuracy, site type and datum before adding these stations. Station 413801070322703 now has NAVD88 land altitude. Do not subtract depths from it and call the result NGVD29.

### Strongest pilot · September 27, 1995

There are **71 approved static readings at 71 positions**. All 45 mapped and three unmapped historical readings agree with USGS within 0.01 ft. The other 23 stations are new to the water archive. Of the 71, 69 have steel tape and two electric tape measurements. Identical timestamp values should be treated as date evidence only. The records carry both 62610 and 62611 values for each visit. The NGVD29 range is 40.41–49.45 ft.

Construction dates are available for 69 and constructed depths for 68. USGS lists 56 as aquifer type U and leaves 15 blank. Land altitude accuracy fields are 0.5 ft for 41, 0.1 ft for seven and 0.01 ft for 23. These do not quantify total head uncertainty. Recover actual open intervals, evaluate hydraulic unit and measurement conditions, and compare the original 16 candidates with the added wells. Withhold locations and test support across gaps before choosing any contour interval.

### Discrepancies worth resolving first

Across all 8,290 archive rows, 8,094 had a single eligible match within 0.01 ft, 171 had multiple eligible results, 21 lacked one and four differed beyond tolerance. Counts are archive rows. Agencies may share underlying observations, so agreement checks consistency only.

| Site | Local date | Archive ft NGVD29 | USGS 62610 ft |
|---|---|---:|---:|
| 413754070323603 | 1995-12-13 | 27.41 | 42.48 |
| 413754070323603 | 1995-12-21 | 27.39 | 42.50 |
| 413823070324003 | 2006-07-12 | 53.83 | 50.83 |
| 413805070323201 | 2014-10-29 | 43.27 | 44.27 |

The [December 21 comparison well](https://waterdata.usgs.gov/monitoring-location/USGS-413754070323601/) reads 42.12 ft in both sources. The difference between co-located wells is 0.38 ft using USGS, versus 14.73 ft using the archive, with the ordering reversed. Review [the disputed well](https://waterdata.usgs.gov/monitoring-location/USGS-413754070323603/) against source records. Exclude unresolved conflicts. On August 30, 2011, 413832070324309 has two matching USGS values of 51.38 and 51.88 ft. The third archive value of 57.70 lacks corroboration.

## PFAS and modern monitoring

All 475 groundwater IDs match USGS metadata. There are 377 constructed depths, 377 construction dates and 375 land altitudes. Six field heads at three MA-MIW 230 completions date to 2017. No PFAS ID has a screened-in field head during 2020–2024. The window contains 323 eligible regional measurements at 35 stations. September 24, 2020 has 25. Only two of 127 PFAS positions lie within 500 m of any of the 35. Only two PFAS sample dates coincide with these regional measurements. The closest pairs on October 19 and November 16, 2022 are approximately 4.74 and 2.89 km apart respectively.

The [daily mean series](https://api.waterdata.usgs.gov/ogcapi/v0/collections/daily) supplied 8,460 approved depth-to-water values across five stations in 2020–2024. Use these to investigate temporal variability and local gaps. They do not establish spatial coverage.

**Coordinate review.** Sixteen PFAS IDs occur at multiple app coordinates. Of 491 ID/position combinations, 94 at 92 IDs exceed a 30 m review distance from the USGS location, affecting 123 samples. The largest separation is about 391 m. Preserve both positions and check source datums and revisions. Do not snap a sample to another location or infer shared screens.

### Additional public sources

- [USGS Quashnet River survey](https://doi.org/10.5066/P1MZH3RJ) is the priority. [CC0 catalog metadata](https://api.datacite.org/dois/10.5066/P1MZH3RJ) describes a roughly seven-hour survey on March 28, 2023 with groundwater levels and surface stages in a CSV. ScienceBase file access was blocked here. Actual extent, station matches, datum and counts remain unverified. Separate groundwater from river, pond and wetland stages. No qualifying March 28 field heads appeared in this window via the API.
- [Cape Cod Commission two-foot contours](https://gis-services.capecodcommission.org/arcgis/rest/services/wMVP/wMVP4/MapServer/8) and [USGS-hosted ArcGIS contours](https://www.arcgis.com/home/item.html?id=a3799915d64e4f68b28487c5972d5900) returned 56 and 58 intersecting line features, respectively. CONTOUR runs from 2 to 64 ft. ELEV_FTASL can be zero on nonzero lines. The latter item links to a [Hyannis pumping model](https://doi.org/10.5066/P9U5AKLC). Confirm source, date, vertical reference, modeled status and reuse terms before any display. Similar layers may share a source.
- [USGS PFAS geodatabase](https://doi.org/10.5066/P13OCZXC) and [Joint Base Cape Cod flow model](https://doi.org/10.5066/F77P8XCT) are regional context leads. Files were not validated for this pilot.

## Construction, lithology and geology

The [MassDEP index](https://www.arcgis.com/home/item.html?id=8da631cfe74c474b97daaf23505d7fa1) returned 934 reports including 156 monitoring reports. Of those, 139 flag screens. The [earlier report review](GEOLOGY.md) identified 366 candidate intervals in 80 reports at 61 positions. This audit rechecked five PDFs. [272556](https://eeaonline.eea.state.ma.us/EEA/DataLake/V1.0/DataLakeAPI/WellDrilling/generatereport/272556) records a 152–157 ft screen and sand and gravel through 158 ft. It lies about 3 m from a PFAS and 10 m from a nitrate/chloride position. Proximity does not establish identity. [276647](https://eeaonline.eea.state.ma.us/EEA/DataLake/V1.0/DataLakeAPI/WellDrilling/generatereport/276647) shows a 34–39 ft screen and two sand and gravel intervals. Report 609119 gives a screen but no usable endpoints for its fine sand description. Reports 644243 and 644306 give deeper stratigraphic context with the gaps described in GEOLOGY.md.

| Evidence within 150 m | Nitrate/chloride (374 positions) | PFAS (127 positions) |
|---|---:|---:|
| Any indexed monitoring report | 15 | 2 |
| Candidate material log from earlier review | 13 | 2 |
| Bedrock point or estimate | 244 | 47 |

[MassGIS bedrock](https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/Bedrock_Data_Points/FeatureServer/0) returned 594 records, 490 flagged bedrock, including 386 Fairchild boring records and 99 Fairchild seismic estimates. Keep geophysical estimates distinct from observed contacts. [Surficial geology](https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/SurfGeo24k/MapServer/1) returned 490 intersecting polygons. Surface mapping cannot establish subsurface continuity. Prioritize individual log displays and observed contacts over interpolated geological solids.

## Repeat the checks

Use the [verified snapshot](scripts/demo-snapshot.json) at source revision 03a9f40. Query WGS84 bbox -70.63,41.57,-70.49,41.70. Live services may change.

- Under the USGS collections URL use monitoring-locations/items, field-measurements/items and daily/items with bbox, f=json and limit=10000. Follow next links. Field parameters are 62610 (NGVD29 ft), 62611 (NAVD88 ft) and 72019 (depth ft). For daily use 72019 and datetime=2020-01-01/2024-12-31, statistic 00003. Match USGS station numbers as text and field dates in America/New_York. Compare eligible 62610 results before rounding. Never resolve ties by order.
- For GIS use layer query with the same envelope, intersects, inSR and outSR 4326 and all fields. MassDEP uses [layer 0](https://services1.arcgis.com/7iJyYTjCtKsZS1LR/arcgis/rest/services/Well_Location_Viewer_Data_4_26_23/FeatureServer/0). Use all unique screen_interval positions and all PFAS groundwater positions from position() in pfas/core.mjs. Approximate distances use 83,320 m per longitude degree and 111,080 m per latitude degree. Proximity thresholds are descriptive only.
- Retain source attribution, version and access terms. Check redistribution permissions before bundling third-party layers. No application data were changed.
