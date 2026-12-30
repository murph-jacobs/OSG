# Cape Cod terrain and environmental layers

## DT4.2 · Place a cutaway

1. Pan to an area of interest in either groundwater workspace. Choose **Cutaway** in the camera menu or **Map → 3D scene**. The opening starts at the current view center. In Split, the dashed teal outline marks its footprint.
2. Select **Place cutaway**, then click the terrain or the 2D map. Press Esc to cancel. For a location you have already panned to, open the size button and choose **Center on view**.
3. Click the shape and size button beside **Place cutaway**. Choose Square, Circle or Rectangle. Presets set width or diameter to 100, 300, 500 or 1,000 m. Rectangle presets use half that width for height. Enter custom whole metres from 25 to 3,000 and press Enter. Rectangles align to geographic north.
4. **Lock cutaway location** starts checked. Navigation and well selection leave the footprint fixed. Choose **Center on selected well** for a one-time move. Uncheck the lock to follow well selections. You can always place a new opening explicitly.

An opening can be empty when there are no visible samples. If the initial center is beyond LiDAR coverage, it moves to the coverage edge with a warning. Placement clicks outside coverage are rejected. A footprint near the edge can extend beyond the DEM. The bundled aerial photo has a smaller extent.

The circle uses 32 clipping planes. Split projects their intersections to geographic coordinates using a local WGS84 approximation. The opening shows terrain geometry for exploration. It does not define a reporting boundary or change analytical filters. Dimensions and lock state last within the current workspace session. Re-entering Cutaway uses the current view center.

## DT4.1 · Identify wells in 3D

Open **3D display → Well labels**. **Selected only** follows the chosen interval. **On hover** shows a temporary identifier. **Nearby wells** adds up to eight nonoverlapping labels, prioritizing locations near the center of the screen. **Off** hides the well annotations. The ruler has its own checkbox.

In PFAS groundwater, the callout uses the selected sample date and the active screening criteria. A point can combine repeat visits. Its color can reflect another visit, while the card describes one sample. Elevations marked Calc. or Est. follow the [vertical reference rules](VERTICAL.md). Elevation ticks use round multiples of the spacing, with a separate land mark. The vertical reference is shown once in the scene. A negative elevation means below the datum. Depth measures distance below local land.

Nitrate and chloride callouts show the screen range, peak result and the trend when displayed. The selected vertical reference determines the units and datum. The local depth ruler uses the site's land reference.

DT1 and DT2 are optional display layers in the existing **Map** panel. Use **Terrain → Explore 3D terrain** with groundwater in PFAS for a Johns Pond view. Try **Layers → Water bodies** and **Wetlands & bogs**. Hover over a visible feature to see the local DEM height and available names. In Split, turn on **Zone II protection** and compare the same outline on the map and the terrain. Use **Surface** to inspect the 3D terrain and zoom out for a wider view. The rectangle covers 70.63° to 70.49° W and 41.57° to 41.70° N.

- Change relief to **Hillshade** or **Elevation**, or select **Natural** (the default) to drape your chosen basemap without relief colors. The independent 5 m contours use white lines with dark edges over imagery and maroon lines with white edges on street, CARTO light and blank backgrounds. Colors follow automatic basemap fallback. Zoom in to distinguish individual lines. The sliders adjust visual opacity. Layer settings last for the current page.
- PFAS terrain uses white location markers, with the selection in gold. **Underground** returns to the selected [local depth or NAVD88 reference](VERTICAL.md). Terrain and sampling profiles have separate scale controls.
- Nitrate/chloride uses the existing vertical scale for wells and terrain together. Entering the terrain view enables surface markers and opaque terrain. Reduce terrain opacity or choose Underground to see the profiles. Surface symbols use the DEM for display. Reported well elevations and analytical data remain unchanged.
- **Clear terrain & layers** removes the new visualization. It does not change data filters. These layers are for exploration and are independent of report and figure backgrounds.

## DT4 · Explore terrain and groundwater together

Open either groundwater workspace in **3D** or **Split**. In the camera menu above the globe, or under **Map → 3D scene**, choose a perspective.

- **X-ray** starts at 35% terrain opacity. Orbit to compare the wells with the landscape. Click a sample for its source and elevation.
- **Cutaway** opens a movable window through opaque terrain. The initial size is 300 m square.
- Open **3D display** to fade the ground or change vertical scale. Use 1× for natural proportions. **Surface** closes the window and returns to terrain exploration. **Underground** hides the surface.

For a short PFAS demo, choose **Map → Explore 15 depths** at MA-MIW 211, switch to **X-ray**, then **Cutaway**. Try **Map → Terrain → Elevation** or **Hillshade** if aerial imagery is unavailable. The bundled local photo covers only a small area around Johns Pond.

Both views use [DT3 elevation positioning](VERTICAL.md). A common exaggeration about −28.4 m ellipsoid height keeps the LiDAR terrain and well geometry in the same frame. The ruler may show different units or a local depth. Terrain detail varies with camera distance. DEM and well land altitudes can disagree. The cutaway is a visual opening, with no inferred soil, excavation, lithology or contamination boundary. Clipping affects the terrain only. Filters, measurements, screening, reports and figures are unchanged.

## Data and limitations

[USGS 3DEP](https://www.usgs.gov/3d-elevation-program) project MA CentralEastern 2021 B21, UTM zone 19, tiles x36y461, x36y462, x37y461 and x37y462. The source is a 1 m bare-earth DEM. The packaged grid uses the 4 m overviews resampled to 2,560 × 3,200 cells, about 4.5 m on the ground. This is a modern topographic reference for all sample years. Water surfaces do not provide bathymetry. Terrain tapers at the outer ~220 m of the clip to avoid cliffs. The hover value is the source grid estimate in metres NAVD88 before exaggeration and taper. Grid precision of 0.1 m is an encoding choice, not a survey accuracy claim. The 5 m lines interpolate elevation crossings between cell centers in the untapered grid. The color ramp spans 0–80 m. [MassGIS acquisition information](https://www.mass.gov/info-details/massgis-data-lidar-terrain-data).

Cesium receives approximate ellipsoid heights via a 17 × 17 sample of NOAA GEOID18. This is separate from the NGVD29 interval grid. Do not subtract a PFAS sampling depth from the hover readout for scientific use.

Environmental layers come from public MassGIS and MassDEP feature services. Geometry is clipped and generalized for display. Use the source datasets for exact boundaries, current designations and regulatory decisions.

- [MassDEP hydrography, 1:25,000](https://www.mass.gov/info-details/massgis-data-massdep-hydrography-125000) supplies water bodies (polygon codes 1, 6, 8, 9), wetlands and bogs (2–5), and streams, ditches and channels (arc codes 4, 5, 6, 11).
- [MassDEP wetland outlines and hydrologic connections](https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/MassDEP_Wetlands_Outlines_and_Labels/FeatureServer/1) include shorelines and closure lines. They come from a separate mapping product and may not align exactly with the filled polygons.
- [Wellhead protection](https://www.mass.gov/info-details/massgis-data-massdep-wellhead-protection-areas-zone-ii-zone-i-iwpa) distinguishes approved Zone II areas and interim wellhead protection areas. Overlap alone does not establish exposure.

## UX1.1 contour lines

Use `python scripts/contours.py` with NumPy, Pillow and ContourPy (tested with 1.3.3) after refreshing relief.png. The script extracts positive 5 m levels with marching squares, simplifies paths to a tolerance of 0.12 cells and rounds bends with one corner cut limited to 0.25 cells along each segment. These display lines are approximate. Read point elevations from the terrain grid. Version the binary URL in Land.tsx when replacing geometry to preserve cached clients.

MapLibre draws the lines with a 1.1 pixel core and 2.1 pixel casing. Cesium redraws them into transparent imagery tiles as terrain detail changes. During zoom, coarser tiles may remain visible until detailed tiles load. Both engines load the same local binary on demand. Check both workspaces with `node checkcontours.mjs` against the Pages preview, then inspect /tmp/vector-*.png at full resolution, especially zoom2, zoom4, zoom7 and streets. Run checkland.mjs for terrain and Split.

## Reproduction and checks

The three display assets under public/land are versioned on main and loaded on demand. The eight-file demo snapshot and setup procedure are unchanged. No extra service, credentials or GIS installation is needed to run SiteLens.

Only for refreshing the assets, run `/usr/bin/python3 scripts/land.py` from the repo root with GDAL 3.6+, its Python bindings, curl, NumPy and Pillow. It caches inputs in data/raw/land. Use a fresh cache to retrieve updated sources. The script pages through the feature services, repairs invalid geometry before clipping and uses the verified NOAA grid. Live services can change. Review refreshed assets and compare coverage before committing. Do not commit raw downloads. RGB in relief.png encodes decimetres above −10 m in red/green and shaded relief in blue. Keep it lossless.

Run `OSG_URL=http://localhost:4520/OSG/ node checkland.mjs` against the production preview. It checks both workspaces with remote basemaps disabled. Run checkbasemaps.mjs and checksurface.mjs separately for regression coverage.
