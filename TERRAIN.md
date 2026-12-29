# Cape Cod terrain and environmental layers

DT1 and DT2 are optional display layers in the existing **Map** panel. Use **Terrain → Explore 3D terrain** with groundwater in PFAS for a Johns Pond view. Try **Layers → Water bodies** and **Wetlands & bogs**. Hover over a visible feature to see the local DEM height and available names. In Split, turn on **Zone II protection** and compare the same outline on the map and the terrain. Use **Surface** to inspect the 3D terrain and zoom out for a wider view. The rectangle covers 70.63° to 70.49° W and 41.57° to 41.70° N.

- Change relief to **Hillshade** or **Elevation**, or select **Natural** (the default) to drape your chosen basemap without relief colors. A 5 m contour overlay is available independently. The sliders adjust visual opacity. Layer settings last for the current page.
- PFAS terrain uses white location markers, with the selection in gold. **Underground** in the camera menu returns to profiles referenced to local land zero. Below-ground sample elevations have not been reconciled to the terrain. DT3 remains separate. Terrain scale adjusts relief and the depth control adjusts sampling profiles.
- Nitrate/chloride uses the existing vertical scale for wells and terrain together. Entering the terrain view enables surface markers and opaque terrain. Reduce terrain opacity or choose Underground to see the profiles. Surface symbols use the DEM for display. Reported well elevations and analytical data remain unchanged.
- **Clear terrain & layers** removes the new visualization. It does not change data filters. These layers are for exploration and are independent of report and figure backgrounds.

## Data and limitations

[USGS 3DEP](https://www.usgs.gov/3d-elevation-program) project MA CentralEastern 2021 B21, UTM zone 19, tiles x36y461, x36y462, x37y461 and x37y462. The source is a 1 m bare-earth DEM. The packaged grid uses the 4 m overviews resampled to 2,560 × 3,200 cells, about 4.5 m on the ground. This is a modern topographic reference for all sample years. Water surfaces do not provide bathymetry. Terrain tapers at the outer ~220 m of the clip to avoid cliffs. The hover value is the source grid estimate in metres NAVD88 before exaggeration and taper. Grid precision of 0.1 m is an encoding choice, not a survey accuracy claim. The 5 m lines are visual elevation bands derived from adjacent grid cells. The color ramp spans 0–80 m. [MassGIS acquisition information](https://www.mass.gov/info-details/massgis-data-lidar-terrain-data).

Cesium receives approximate ellipsoid heights via a 17 × 17 sample of NOAA GEOID18. This is separate from the NGVD29 interval grid. Do not subtract a PFAS sampling depth from the hover readout for scientific use.

Environmental layers come from public MassGIS and MassDEP feature services. Geometry is clipped and generalized for display. Use the source datasets for exact boundaries, current designations and regulatory decisions.

- [MassDEP hydrography, 1:25,000](https://www.mass.gov/info-details/massgis-data-massdep-hydrography-125000) supplies water bodies (polygon codes 1, 6, 8, 9), wetlands and bogs (2–5), and streams, ditches and channels (arc codes 4, 5, 6, 11).
- [MassDEP wetland outlines and hydrologic connections](https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/MassDEP_Wetlands_Outlines_and_Labels/FeatureServer/1) include shorelines and closure lines. They come from a separate mapping product and may not align exactly with the filled polygons.
- [Wellhead protection](https://www.mass.gov/info-details/massgis-data-massdep-wellhead-protection-areas-zone-ii-zone-i-iwpa) distinguishes approved Zone II areas and interim wellhead protection areas. Overlap alone does not establish exposure.

## Reproduction and checks

The three display assets under public/land are versioned on main and loaded on demand. The eight-file demo snapshot and setup procedure are unchanged. No extra service, credentials or GIS installation is needed to run SiteLens.

Only for refreshing the assets, run `/usr/bin/python3 scripts/land.py` from the repo root with GDAL 3.6+, its Python bindings, curl, NumPy and Pillow. It caches inputs in data/raw/land. Use a fresh cache to retrieve updated sources. The script pages through the feature services, repairs invalid geometry before clipping and uses the verified NOAA grid. Live services can change. Review refreshed assets and compare coverage before committing. Do not commit raw downloads. RGB in relief.png encodes decimetres above −10 m in red/green and shaded relief in blue. Keep it lossless.

Run `OSG_URL=http://localhost:4520/OSG/ node checkland.mjs` against the production preview. It checks both workspaces with remote basemaps disabled. Run checkbasemaps.mjs and checksurface.mjs separately for regression coverage.
