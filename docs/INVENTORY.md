# SiteLens feature inventory

Guide planning baseline • Cape Cod demo • application revision 67730f1

N/C means Nitrate / Chloride. PFAS instructions assume Groundwater. Only the linked Quick Start route is covered by the UG2 capture test. Other rows identify topics and source references for future walkthroughs.

| Task | Workspace and entry | What to teach or verify | Source or test |
|---|---|---|---|
| Start | Both · Enter SiteLens | Choose Cape Cod dataset. The toolbar and tools change with it. | checklanding.mjs |
| Read the map | N/C · 2D | Distinguish peak per coordinate from a dated sample at one depth. Select a point and inspect its intervals. | main.tsx |
| Read the map | PFAS · 2D | Numbers count distinct compounds above criteria at a coordinate across matching samples. Check medium and date first. | pfas/model.mjs |
| Navigate | Both · search and map | Drag to pan, scroll to zoom. Distinguish centering from filtering. | checkmapstudio.mjs |
| Style | Both · Map | Themes, monitoring symbols, basemap choice, terrain relief, contours, environmental layers and opacity. Check attribution and availability. | MapStudio.tsx |
| Filter | Both · toolbar and Filters | Review analyte, year, depth and active filters. Clear all before changing tasks. | main.tsx, pfas/Workspace.jsx |
| Compare views | Both · Split | Pan the 2D side with cameras linked. Inspect the selected interval in 3D. | checkpfas-ui.mjs |
| Inspect depths | Both · 3D | Explore perspectives, well focus, depth scale and exaggeration. Separate elevation from depth below land. Missing depths may be omitted. | checkpfas-depth.mjs |
| Inspect terrain | Both · Map and 3D | Compare imagery, terrain, above-ground wells and movable cutaways. Check the elevation reference. | checkcut.mjs |
| Compare geology | Both · Map → Layers | Compare boring logs and geological sections. Identify gaps and distinguish logs from modeled surfaces. | GEOLOGY.md |
| Draw transect | N/C · Sections | Draw a short line, tune corridor width, pin two intervals, move labels and save. Explain projection distance. | SavedSections.tsx |
| Estimate a plume | N/C · Analysis | Choose year and band. IDW predicts between observations. Check support, radius and legend before interpretation. | Plumes.tsx |
| Investigate trends | N/C · Analysis | Choose Mann–Kendall, inspect interval history, significance and Sen’s slope. Separate insufficient evidence from stability. | Trends.tsx |
| Screen PFAS | PFAS · Analysis | Review EPA reference, HQ, coverage, non-detects and unresolved limits. Do not infer exposure or compliance. | pfas/core.mjs |
| Review a briefing | N/C · Intelligence | Follow featured nitrate measurements to the source intervals and review limitations. | Intelligence.tsx |
| Choose locations | PFAS · Sites | Inspect groups and verify which locations remain after filtering. | pfas/Workspace.jsx |
| Plan figures | Both · Reports | Choose area, compounds, events and depths. Confirm location count and eligible dates before generating. | Reports.tsx, pfas/Studio.jsx |
| Edit figures | Both · preview | Review placement, numbered tables, leaders, manual edits and conflicts. Check image credits before exporting. | checkstudio.mjs |
| Compile a report | PFAS · Reports → Report Studio | Select areas, review evidence, maps, depth profiles and draft narrative. Check missing imagery and print layout. | pfas/ReportStudio.jsx |
| Reuse work | N/C · Views and both figure workflows | Test browser-local persistence and distinguish saved settings from exported files. | checkreports.mjs |
| Recover | Both | Confirm workspace, clear active filters, return to 2D and check network imagery before diagnosing missing data. | DEVELOPER_GUIDE.md |
