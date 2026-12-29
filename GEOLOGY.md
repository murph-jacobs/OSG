# Cape Cod geology

## DT5D • Inspect a movable cutaway

Choose **Map → Layers → Geology → Compare borings in 3D** in either groundwater workspace. In an existing Cutaway, open the shape and size settings, enable **Show boring logs**, then close settings. The inspector lists only reviewed logs inside the footprint. Collapse it to hide the guide markers. When no reviewed logs fall inside, **Go to paired borings** moves and locks the opening at the two deep logs. An empty footprint says nothing about the materials present.

- Move **Depth** from 212 to 250 ft to compare the two materials. Click a colored cylinder segment or its corresponding strip to choose that interval's midpoint. The strip provides access even to thin or obscured intervals. The selected boring ID is underlined.
- **Elevation** compares the logs at one estimated NAVD88 elevation in metres. Switching references uses the first listed boring as the anchor. Each boring uses its own estimated 3DEP ground elevation. A turquoise guide marks the chosen position only within logged material. It is drawn above the scene for legibility.
- At 280 ft the eastern log has no description. The guide skips that column. Logged intervals, remaining report depth and space beyond the log are distinct. Borehole widths are symbolic. No contact is projected onto the cutaway walls and no chemistry record is assigned to a boring.

Run `node checkprobe.mjs`, `node checkcut-geometry.mjs` and, against the Pages preview, `node checkgeology.mjs` and `node checkcut.mjs`. The shared guide updates Cesium markers without replacing terrain, moving the camera or rebuilding the columns.

## DT5C • Geological cross-sections

In either groundwater workspace choose **Map → Layers → Geology → Geological cross-section**. Start with **Deep borings**. At 212 ft below local land both logs report silty sand. Move **Compare materials** to 250 ft to see the difference. The dashed line is a reading guide. No geological contact is drawn between the logs.

Select **Groundwater · WCR 272556** to inspect chemistry close to an independent boring. The default corridor extends 50 m on each side. Hover over an observation or use the reading selector to resolve overlaps. The depth view starts at each location's local ground. The elevation view uses metres NAVD88, estimated terrain at the boring coordinates and the [vertical reference rules](VERTICAL.md) for chemistry. Review flags and estimates appear on selected readings. Unsupported elevations are omitted.

In nitrate/chloride, draw or reopen a line in **Sections**, then choose **Layers → Geological cross-section**. The current transect uses its existing corridor as a starting value. Changes in this viewer leave the saved section, report and filters unchanged. PFAS supports the two presets. Chemistry uses filtered peak values per interval for nitrate/chloride and individual groundwater samples with measured depths for PFAS. The three reviewed logs remain independent of chemistry filters.

Both views use sectionData.ts. Each coordinate projects to the nearest finite segment in a local east/north approximation. Distances along the line accumulate in metres from A. The offset is unsigned and includes endpoint distance beyond the line. Several readings can project to the same station. Contact depths use the deeper interval at shared boundaries. No interpolation fills gaps.

Run `node check-projection.mjs` and `node checkvertical.mjs`. With the Pages preview at localhost:4521/OSG/ run `node checkgeo-section.mjs` and `OSG_URL=http://localhost:4521/OSG/ node checksection.mjs`.

## DT5B • Explore geology

In either groundwater workspace open **Map → Layers → Geology**. Toggle **Surficial geology** for the ten mapped units, expand the legend and hover over land for a unit name. Choose **Compare borings in 3D** to open a locked rectangular cutaway around 03MW1072 and 03MW1073. Focus an individual log to move the opening. Turn off **Boring logs** to hide columns and gold map rings. The regular camera menu and cutaway controls remain available.

The three records below are independent of chemistry selections. Colors use reported material names. Column width is symbolic. Heights use estimated local 3DEP ground with the scene geoid correction, logged feet converted at 0.3048 m/ft and the current vertical exaggeration. The last six feet of 644306 remain blank. Adjacent identical rows for 272556 are merged. No lithology is inferred between logs.

The committed display grid public/land/units.png needs no live service. To regenerate, export layer 1 linked below as WGS84 GeoJSON intersecting the terrain box, including MAPUNIT. Run `python3 scripts/surface-units.py export.geojson` with GDAL Python bindings at the repository root. The grid samples pixel centers at roughly 4.5 m spacing, so narrow units and polygon edges can differ from the source. Zero means unmapped. The remaining codes follow the palette order in geology.ts. Use original polygons for analysis.

## DT5A • Investigation

**Original DT5A recommendation** — Add a switchable surficial geology layer and a small collection of reviewed boring logs. Give the logs their own symbols, IDs and a “Compare borings” preset. Keep chemistry attached to its original sampling locations. The current evidence supports inspecting individual logs and leaves large gaps between them.

## A demo worth building

![Two logs show silty sand at 207–219 and 208–218 feet below local land. The second has another interval at 248–278 feet.](dt5a-logs.svg)

Start with the two logs side by side. Highlight the shallowest silty sand in each. Then move down to 250 ft. The western boring reports fine to coarse sand there, while the eastern boring reports silty sand. This is a useful way to explain why a section needs more than two logs. Local land heights can differ, so even matching depths need not represent matching elevations.

| MassDEP report | Logged material and depth in feet below local land |
| --- | --- |
| [644243 • 03MW1072](https://eeaonline.eea.state.ma.us/EEA/DataLake/V1.0/DataLakeAPI/WellDrilling/generatereport/644243) | 0–207 silty sand and gravel, 207–219 silty sand, 219–285 fine to coarse sand, 285–290 granite from the separate bedrock table |
| [644306 • 03MW1073](https://eeaonline.eea.state.ma.us/EEA/DataLake/V1.0/DataLakeAPI/WellDrilling/generatereport/644306) | 0–208 medium sand, 208–218 silty sand, 218–248 medium sand, 248–278 silty sand. Leave 278–284 unknown. The header lists bedrock at 283 ft without a rock description for that interval. |

Frame roughly 1.2 km around 41.6592° N, 70.5497° W. The closest chemistry coordinates to this pair are approximately 1.38 km away for nitrate/chloride and 1.76 km for PFAS. Use a separate geology preset so the viewer understands the distance.

For a chemistry-adjacent example, [272556](https://eeaonline.eea.state.ma.us/EEA/DataLake/V1.0/DataLakeAPI/WellDrilling/generatereport/272556) reports sand and gravel through 158 ft in eight rows. It plots about 3 m from a PFAS coordinate and 10 m from a nitrate/chloride coordinate. Its reported well depth is 157 ft. Drilling can extend beyond a completed well. Preserve both values and verify identity before linking any samples.

## Coverage in the SiteLens terrain footprint

The audit used WGS84 west −70.63, south 41.57, east −70.49, north 41.70. Count each distinct coordinate once in public/pfas/samples.json (groundwater only) and public/cape/screen_interval.json. Measure approximate horizontal distance using 83,320 m per degree longitude and 111,080 m per degree latitude. A 150 m radius illustrates a 300 m circular cutaway centered on a sampling location. It carries no geological significance.

| Evidence at or near a sampling coordinate | PFAS (127) | Nitrate/chloride (374) |
| --- | ---: | ---: |
| Intersects mapped surficial geology | 124 | 374 |
| Bedrock contact or estimate within 150 m | 47 | 244 |
| Candidate boring log within 150 m | 2 | 13 |
| Candidate boring log within 500 m | 15 | 130 |
| Log with multiple reported materials within 500 m | 0 | 13 |

These counts describe the sources screened here. Older, unindexed or differently formatted records could improve coverage.

### Monitoring reports

The [MassDEP Well Location Viewer index](https://www.arcgis.com/home/item.html?id=8da631cfe74c474b97daaf23505d7fa1) is a partial planning inventory dated April 26, 2023. Query [layer 0](https://services1.arcgis.com/7iJyYTjCtKsZS1LR/arcgis/rest/services/Well_Location_Viewer_Data_4_26_23/FeatureServer/0) by the bounding box above. Of 934 records, 156 monitoring reports plot at 110 unique coordinates. Only monitoring reports were screened. The index flags alone cannot describe a material sequence.

All 156 PDFs were accessible. Using Poppler pdftotext -bbox, screen the overburden table between Lithology and BEDROCK. Match numeric From and To columns near x=96 and 202 points within two vertical points of each other. Join material words centered between x=256 and 362 within ten vertical points of the row. Require a material and increasing depths. This excludes color-only entries, missing depths and separate rock tables. Other layouts can be missed.

- **80 reports at 61 coordinates** yielded **366 candidate intervals**. Of those reports, 64 had continuous rows from zero to the last extracted depth. Only 26 contained more than one material description.
- Sand and gravel accounts for 203 rows. Repeated rows can describe one material over a long interval.
- Eleven logs extend beyond reported well depth. Check original tables, missing intervals, units and depth references before publishing. The screen is provisional. Only selected examples were individually checked.

### Other usable sources

- [MassGIS surficial geology](https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/SurfGeo24k/MapServer/1) • [USGS SIM 3402](https://doi.org/10.3133/sim3402). The query returned 490 polygons. Point intersections place 71 PFAS and 302 nitrate/chloride coordinates on coarse glacial stratified deposits. Leave unmatched sites blank. Clip locally and simplify shared boundaries for display after computing intersections. A mapped surface unit says nothing definitive about its thickness.
- [MassGIS bedrock points](https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/Bedrock_Data_Points/FeatureServer/0) • [USGS SIM 3233](https://doi.org/10.3133/sim3233). Of 594 records, 490 carry a bedrock flag at 488 coordinates. Exclude 104 overburden records as contacts. The largest groups are 386 Fairchild borings and 99 seismic estimates. USE_DTB_M ranges from 44 to 124 m with a median of 87 m. Distinguish drilled and geophysical sources and retain UNCERT_M. Confirm reference surfaces before converting depths to elevations.
- [Bedrock depth service](https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/Bedrock_Depth/MapServer) is a possible interpreted base. Only the service description was checked. The [specific yield atlas](https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/HydrogeologicAtlas_SurfGeo_SY/FeatureServer/78) offers broader hydrogeologic context.

### Research leads

USGS publication and ScienceBase downloads returned HTTP 403 during this review. Catalog metadata supports the following leads. Plates, grid files and model inputs still need inspection.

- [Western Cape Cod hydrogeologic framework](https://doi.org/10.3133/ha741) may provide section references and source boring identifiers.
- [Joint Base Cape Cod model](https://doi.org/10.5066/F77P8XCT) and [companion report](https://doi.org/10.3133/sir20185139) describe regional flow and particle tracking. The 32 computational layers do not establish 32 geological units.
- [Davis Neck core](https://doi.org/10.5066/F7W66JPM) documents one 310 ft core. No link to the SiteLens monitoring network was established.

## Release decisions

1. **DT5B** — Review a small pilot against original reports. Store source, report ID, boring ID, approximate coordinates, raw descriptions, interval depths, units, reference, gaps and review status. Check reuse terms and attribution before packaging. Exclude personal details, addresses and raw PDFs. Keep geology optional in both workspaces.
2. **DT5C** — Project reviewed logs onto a section with distance off the line visible. Offer local depth and, where supported, common elevation using verified ground heights and compatible datums. Label terrain-derived heights as estimates.
3. **DT5D** — Show observed columns inside the movable cutaway. Keep gaps visible and label empty cutaways. Require independent evidence for any interpreted wall.
4. **DT5E** — Defer volumes until a defensible model, uncertainty estimates and validation against withheld logs are available. No continuous 3D lithology dataset was verified here.
