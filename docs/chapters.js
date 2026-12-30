import {
  Layers,
  SlidersHorizontal,
  Compass,
  Mountain,
  Pickaxe,
  Route,
  Pin,
} from "lucide-react";
const assets = import.meta.glob("./explore/*.jpg", {
  eager: true,
  import: "default",
});
const captions = {
  overview:
    "Nitrate map with Map Studio on the left and the selected well on the right",
  well: "MA-SDW 475-0090 with the 88.14–90.21 ft interval highlighted",
  water: "Water bodies at 54% opacity over the aerial basemap",
  relief: "Hillshade with water bodies and monitoring locations",
  filter:
    "Below-ground filter with a 109 ft minimum and an active-filter banner",
  views: "Deep nitrate saved under Views in this browser",
  focus: "Linked aerial and underground views with MA-SDW 475 selected",
  surface: "Surface perspective next to the overhead map",
  cutaway: "Cutaway and matching footprint on the linked map",
  geology: "Surficial geology within its Cape Cod coverage area",
  logs: "Two reviewed logs in a cutaway with the depth guide at 250 ft",
  profile: "Geological cross-section comparing two logs at 250 ft",
  line: "A short 270 m transect near MA-SDW 475 with a shaded corridor",
  pins: "Two pinned nitrate intervals at the same station on a six-location section",
};
// Percentage positions on the uncropped captures. The expanded viewer shows the original.
const landmarks = {
  overview: [
    [31, 26, "Map Studio"],
    [54, 47, "Monitoring locations"],
    [94, 39, "Depth profile"],
  ],
  well: [
    [65, 9, "Search by site ID"],
    [80, 58, "Selected interval"],
  ],
  water: [
    [25, 66, "Layer opacity"],
    [63, 60, "Water body"],
  ],
  relief: [
    [29, 41, "Surface style"],
    [26, 57, "Relief opacity"],
  ],
  filter: [
    [44, 10, "Active filters"],
    [27, 64, "Minimum depth"],
  ],
  focus: [
    [29, 53, "Map selection"],
    [52, 50, "Underground column"],
    [80, 58, "Selected depth"],
  ],
  cutaway: [
    [28, 51, "Map footprint"],
    [60, 63, "Exposed samples"],
  ],
  logs: [
    [11, 86, "Compare borings"],
    [49, 34, "Guide depth"],
    [63, 51, "Logged interval"],
  ],
  profile: [
    [49, 67, "Comparison guide"],
    [77, 30, "Depth slider"],
  ],
  line: [
    [31, 30, "Start at A"],
    [48, 46, "Insert a bend"],
    [74, 77, "End at B"],
  ],
  pins: [
    [42, 7, "Corridor width"],
    [16, 24, "Pin interval"],
    [71, 36, "Shallower result"],
    [71, 68, "Deeper result"],
  ],
};
export const illustrations = Object.fromEntries(
  Object.entries(captions).map(([key, alt]) => [
    key,
    {
      src: assets["./explore/" + key + ".jpg"],
      alt,
      pins: (landmarks[key] || []).map(([x, y, text], i) => ({
        x,
        y,
        text,
        label: i + 1,
      })),
    },
  ]),
);
export function step(id, title, text, image, note, keywords = "") {
  return {
    id,
    title,
    html: text
      .split("|")
      .map((p) => "<p>" + p + "</p>")
      .join(""),
    image,
    note,
    keywords,
  };
}
function chapter(id, icon, name, title, lead, steps, workspace = "cape") {
  return { id, icon, group: "Explore", name, title, lead, steps, workspace };
}
export const chapters = [
  chapter(
    "navigation",
    Layers,
    "Maps and 3D",
    "Find a monitoring well",
    "Start in Cape Cod · Nitrate / Chloride. Find a particular well, read its profile and keep the same sample in sight as you go underground.",
    [
      step(
        "datasets",
        "Choose your dataset",
        "Use the menu beside the SiteLens logo. Select <b>Nitrate / Chloride</b> for the measured cross-section and plume tools. Select <b>PFAS</b> for compound screening. Both workspaces include Map Studio, 3D, Split and geological sections.|Start in <b>2D</b>. The left rail opens tools. The bar above the map sets the data you see. The right panel describes the selection. Close the panels with their × controls for a wider map.",
        "overview",
        "In the nitrate workspace, press <b>/</b> to search, <b>F</b> to focus the map and <b>Esc</b> to close a panel. Exit focus to restore the tools.",
      ),
      step(
        "find-well",
        "Find MA-SDW 475",
        "Choose <b>Nitrate</b> and <b>All years</b>. Clear any active filters. Drag the map to pan and scroll to zoom. Click a point to inspect it, or type <b>475-0090</b> in the site search and choose MA-SDW 475-0090. Enter selects the first match.|In the right panel, find <b>Depth profile</b>. Select the 88.14–90.21 ft interval. Look for a peak of <b>1,600 µmol/L</b>. The value describes the selected interval over the chosen period.",
        "well",
        "Shape identifies the sample type. Circles mark groundwater wells and samplers, triangles surface water, diamonds direct push and crosses gas vapor. Gold outlined squares mark separate boring logs when enabled. Color still follows the analytical legend. At shared coordinates the 2D shape follows the site supplying the displayed peak. A 2D point can represent several depths. A colored interval represents a sampled range at a well. A sample adds a date and a result. Check all three before comparing values.",
        "search site ID well location inspector",
      ),
      step(
        "cameras",
        "Pan and orbit underground",
        "Choose <b>Split</b>. The map stays on the left and the 3D scene opens beside it. Choose <b>Underground</b> from the perspective menu. Drag to pan, scroll to zoom and right-drag to orbit. Shift-drag also orbits. The curved arrows turn around the vertical axis by 15° per click or 5° with Shift. Choose <b>N</b> to face north without changing zoom or tilt. The chevrons tilt toward the horizon or ground.|Click a colored interval. Check its identifier against the right panel. Use <b>Focus well</b> for a closer view or <b>Reset</b> to restart the current perspective. For a full overview, choose <b>Home</b> beside Split. It closes cutaways, restores monitoring symbols and links the cameras again. Your filters stay active. If the map is empty, check the filters.",
        "focus",
        null,
        "camera rotate tilt moving home recover reset",
      ),
      step(
        "scale",
        "Read the depth scale",
        "Open the <b>3D</b> display control in the scene. For depth below ground, start at local land and read down. A 3× vertical scale makes a separation easier to see but does not multiply its measured depth.|Elevation is measured from a shared reference surface. In Nitrate / Chloride, check whether the display uses NGVD29 or NAVD88. A negative elevation is below the datum. It does not give the distance below the well head. ",
        null,
        null,
        "negative numbers depth grid exaggeration",
      ),
    ],
  ),
  chapter(
    "map-studio",
    Compass,
    "Map Studio",
    "Build a map you can read",
    "Use a water layer and hillshade to see how monitoring locations relate to the ponds and terrain. These controls are available in both workspaces.",
    [
      step(
        "basemap",
        "Choose the background",
        "Open <b>Map → Basemap</b>. Choose an aerial source for ground detail or a street map for road names. Check the current source above the gallery, especially when Automatic has switched providers.|If imagery is blank, try another source. Local NAIP is useful within its coverage. If you see relief instead of photography, check Terrain and basemap opacity.",
      ),
      step(
        "water",
        "Style a single layer",
        "Choose <b>Layers</b>. Search for <b>Water bodies</b>, check the box, then clear the search. Open the settings beside Water bodies and set opacity to about <b>54%</b>. Roads and shorelines should remain visible through the blue fill.|Adjust fill, outline and line width. If another overlay obscures the shore, use the move controls or hide that overlay. Choose <b>Active only</b> to audit the visible layers. Turn it off to find unchecked layers.",
        "water",
        "Searching the layer list changes the menu. Filtering the monitoring data changes which records qualify.",
        "opacity transparency symbology reorder",
      ),
      step(
        "markers-style",
        "Make the wells stand out",
        "Expand <b>2D monitoring symbols</b> under Monitoring data. Adjust marker scale in small increments. Zoom to a dense group before deciding what size works. Check your changes against the legend, then toggle the monitoring layer off and on to compare the background.",
      ),
      step(
        "relief",
        "Compare hillshade and elevation",
        "In <b>Terrain</b>, choose <b>Hillshade</b> to reveal slopes. Switch to <b>Elevation</b> to read height from the color ramp. Lower relief opacity to see the underlying imagery. Turn on <b>5 m contours</b> for elevation lines. Return to <b>Natural</b> for imagery without relief coloring.",
        "relief",
        "Terrain colors describe the land surface. Groundwater results use the monitoring symbols and their own legend.",
      ),
      step(
        "themes",
        "Reuse an appearance",
        "Open the theme menu at the top of Map Studio. Try <b>Environmental context</b> or <b>Topographic analysis</b>, then inspect the active layers. To keep a custom style, use the bookmark beside the menu, enter a unique theme name and choose <b>Save</b>.|Use a theme for appearance. Use <b>Views</b> in Nitrate / Chloride when you also want cameras and filters.",
      ),
    ],
  ),
  chapter(
    "filters",
    SlidersHorizontal,
    "Filters and views",
    "Control which samples qualify",
    "Reproduce a deep-well view, compare it with the complete dataset and save it in your browser. Start with Nitrate, All years and no active filters.",
    [
      step(
        "period",
        "Set the period first",
        "Choose a single year above the map or open <b>Filters → Sampling period</b> and set From and To. Check the active period above the map. Choose <b>All years</b> for the depth exercise below.|In PFAS, first choose the medium and compound. The 15-depth shortcut applies both a well search and 2022. Clear these when returning to the regional dataset.",
      ),
      step(
        "band",
        "Find deeper intervals",
        "Open <b>Filters → Depth filter</b>. Choose <b>Below ground · ft</b>, set Minimum to <b>109</b> and press Enter. Leave the upper limit at the dataset maximum. The example shows <b>470 of 2,224 intervals</b>. Check the banner if your count differs.|Choose <b>Elevation · m NGVD29</b> instead when comparing intervals at a common elevation. Re-enter the bounds in metres. Return to <b>All depths</b> to remove just the band.",
        "filter",
        "The same depth beneath two wells can correspond to different elevations because their ground surfaces differ.",
        "depth band elevation",
      ),
      step(
        "qualify",
        "Combine chemistry and location criteria",
        "In a 3D depth view, choose <b>Map → Layers → Layer details &amp; display</b> and click a nitrate or chloride class. Only matching intervals remain. Choose <b>Show all</b> to restore them. For PFAS choose a compound and <b>Concentration</b>, then <b>Filters → Interval category</b>. In Split the 2D map uses location peaks and the 3D pane uses individual depths. A well can appear in just one pane.|Under <b>Concentration</b>, At least and At most include the boundary values and apply to detections. Under <b>Detection & sampling</b>, select a result status or minimum matching sample count per interval. Missing means no result for that analyte in the period. A non-detect has a reported upper bound. Open <b>Sample records</b> for dated results and laboratory reporting limits (RL). In PFAS, compare the value after &lt; with RL/MQL under <b>Selected sample</b>. These can differ. A dash means no value was supplied. Open <b>Reading qualifiers and limits</b> for guidance on source flags.|Use <b>Monitoring locations</b> to include or exclude selected sites. For a map boundary, open <b>Spatial selection</b>, choose Rectangle and click opposite corners, or use Polygon and place at least three vertices. Choose <b>Apply area</b>.",
      ),
      step(
        "pause",
        "Compare before and after filtering",
        "Use <b>Pause filters</b> to see the wider dataset, then <b>Resume filters</b> to restore the selection. Check the counts before opening a section or creating a figure. Use <b>Clear all</b> for a fresh start. To keep a combination of criteria first, use <b>Saved filters</b> and give it a name.",
      ),
      step(
        "views",
        "Save and reopen a view",
        "Reapply the 109 ft minimum. Choose <b>Views</b> on the left, enter <b>Deep nitrate</b> and select <b>Save view</b>. Change the map, then choose Deep nitrate from the saved list. Confirm the band and camera return. New views also restore layer visibility, styling and the basemap.|For PFAS, select a compound and year, choose Split, then orbit the 3D view. Open <b>Views</b>, name the view and choose <b>Save view</b>. Reload the page and select its name under Views. Check the compound, year, screening choice and camera. Each dataset has a separate list. Reusing a name asks before replacing a view.",
        "views",
        "Views stay in this browser. Save transect lines and pinned results separately in Sections. A shared app link does not transfer your browser storage.",
      ),
    ],
  ),
  chapter(
    "split",
    Compass,
    "Split and well focus",
    "Keep a well in view",
    "Start in PFAS for a single-column exercise. Switch to Nitrate / Chloride to compare a well with its neighbors.",
    [
      step(
        "linked",
        "Link the surface to the subsurface",
        "In PFAS, choose <b>Map → Layers → Explore 15 depths at MA-MIW 211</b>. The shortcut selects the 2022 samples at one location and opens Split. The selected sample sits inside a turquoise ring. The left map shows where it was collected.|Drag the aerial map a short distance and watch the underground view follow. Drag the divider to give the underground side more room. Use the perspective menu in the 3D pane to change the angle without leaving Split.",
        1,
        "In Nitrate / Chloride, look for <b>Cameras linked</b> in the top bar. Click it to explore the panes independently. Choose <b>Link cameras</b> to reconnect them. The PFAS example links the views automatically.",
        "synchronized dual screens side by side",
      ),
      step(
        "profile-selection",
        "Move between samples",
        "In the PFAS right panel, scroll to <b>Depth profile</b>. Choose PFOS. Select the bar at 26.26 ft and check for 54 ng/L in the PFOS row of <b>Selected sample</b>. Now select the 76.32 ft bar. Look for 343 ng/L. Watch the highlighted point move down the same column.|Use <b>Inspect a sample</b> if points overlap. The profile represents the selected date. The summary above it counts matching samples across the filtered location.",
        2,
      ),
      step(
        "focus",
        "Focus on one well in a group",
        "Switch to Nitrate / Chloride, choose <b>All years</b> and search for <b>475-0090</b>. Select the match and open <b>Split</b>. Choose <b>Focus well</b> to frame the selection. If disabled, select a point with a depth first.|Use <b>Isolate site</b> to reduce clutter where available. Open the 3D display and change <b>Well labels</b> from Selected only to Nearby wells for context. Switch back to Selected only before zooming out.",
      ),
      step(
        "grid",
        "Make sense of the grid",
        "Choose <b>Underground</b> or <b>Focus well</b>. Open the 3D display and enable the grid. Choose Depth and Feet to compare with the interval label. In PFAS the depth reference is called Local depth.|If the ticks read negative values, check the reference and units. A sample 90 ft below land can have an elevation close to zero where land itself is about 90 ft above that reference. Use the well ID and the inspector to confirm which interval you picked.",
        null,
        "If the PFAS display says samples without depth were omitted, open 2D to inspect those records. A missing depth cannot be placed accurately underground.",
      ),
    ],
    "pfas",
  ),
  chapter(
    "terrain",
    Mountain,
    "Terrain and cutaways",
    "Look through the land surface",
    "Use the same location to compare photography, terrain and subsurface samples. The camera menu changes the view while your filters stay in effect.",
    [
      step(
        "perspectives",
        "Choose a perspective",
        "Start in <b>3D</b> or <b>Split</b>. Open the perspective list beside Focus well. Choose <b>Overview</b> for a nearly vertical, north-up view of the network. Switch to <b>Oblique</b> for a low, angled view across the wells. Compare the spacing between depths, then use <b>Underground</b> to inspect samples.|<b>Surface</b> shows the land. <b>X-ray</b> combines translucent terrain with the well columns. <b>Cutaway</b> removes part of the terrain so you can inspect the columns inside the opening. Let the scene finish loading before switching again.",
      ),
      step(
        "photography",
        "See aerial imagery over LiDAR",
        "Choose an imagery source under <b>Map → Basemap</b>. In <b>Terrain</b>, select <b>Natural</b> and turn off contours. Choose <b>Explore 3D terrain</b> or select Surface in the camera menu. For a clean photograph, hide the monitoring layer and any environmental overlays in Layers. Turn monitoring back on before inspecting a well.",
        "surface",
        "This example keeps surface markers on for orientation. If the ground looks gray, check Hillshade, the basemap selection and opacity. Zoom into the area covered by the terrain.",
        "bare earth satellite natural topography",
      ),
      step(
        "xray",
        "Keep roads visible above the samples",
        "Choose <b>X-ray</b>. Reduce surface opacity until the columns are easy to see, then increase it just enough to recognize the roads. Adjust vertical exaggeration gradually. Terrain and samples share the scale in this mode. Use a lower scale to judge the overall landform.",
      ),
      step(
        "place",
        "Move a cutaway to another area",
        "Use <b>Split</b> and pan to the target area. Select <b>Cutaway</b>. Check the dashed footprint in 2D. Choose <b>Place cutaway</b>, then click the desired center on the left map or on the terrain. Press Esc to cancel placement.|Open <b>Cutaway settings</b>. Choose <b>Center on view</b> to move to the camera center or <b>Center on selected well</b> for a specific location. Turn on <b>Lock cutaway location</b> to inspect nearby wells without shifting the opening.",
        "cutaway",
        "If you see a LiDAR coverage warning, reduce the opening or move it farther inside the terrain boundary. The opening is a viewing tool. It does not select samples for a report.",
        "cutaway zoom back original area",
      ),
      step(
        "size",
        "Size the opening",
        "Try a 300 m square first. Switch to Circle and change the diameter, or choose Rectangle and adjust width and height independently. Dimensions run from 25 to 3,000 m. The footprint stays aligned to north as you orbit.|If the opening appears empty, check for monitoring points inside the outline, review filters and confirm that measured depths are available. Choose <b>Oblique</b> to leave the cutaway.",
      ),
    ],
  ),
  chapter(
    "geology",
    Pickaxe,
    "Geology and logs",
    "Compare material at two borings",
    "Both datasets provide reviewed boring logs. Use the same pair in 3D and in profile to see how the reference surface affects your reading.",
    [
      step(
        "surface-units",
        "Inspect the surficial geology",
        "Open <b>Map → Layers → Geology</b>. Turn on <b>Surficial geology</b> and hover over a mapped unit. Reduce opacity to see the underlying imagery. Zoom in if the colored coverage occupies only part of your map.",
        "geology",
        "The polygons describe surface units within the mapped extent. Use boring logs for material at depth. Blank map areas do not establish an absence of sediment.",
      ),
      step(
        "paired",
        "Compare borings in 3D",
        "Click <b>Compare borings in 3D</b>. In the log inspector, start at <b>212 ft</b>. Both logs describe silty sand. Move the depth guide to <b>250 ft</b>. One log now shows fine to coarse sand while the other still shows silty sand.|Select a colored cylinder segment or its strip in the inspector. The guide moves to the midpoint of that interval. The strip is especially helpful for thin layers.",
        "logs",
        "At 280 ft the eastern log has no description. The guide skips it. Do not extend the material above the gap into the unlogged interval.",
        "lithology stratigraphy soil sediment",
      ),
      step(
        "log-profile",
        "Read a geological cross-section",
        "Return to <b>Map → Layers → Geological cross-section</b>. Choose <b>Deep borings · West to east</b>. Move the comparison guide to 250 ft and follow the dashed line. The interval colors should agree with the 3D comparison.|Switch <b>Vertical reference</b> from Depth below local land to Elevation. The first compares the same distance down from each ground surface. The second compares a common elevation in metres NAVD88, using estimated terrain heights.",
        "profile",
        "The columns show observations at the borings. Their drawn widths are symbolic. The dashed guide does not establish a continuous geological contact.",
      ),
      step(
        "nearby",
        "Compare nearby chemistry",
        "Choose <b>Groundwater · WCR 272556</b>. The starting corridor extends 50 m to each side. Hover over a reading or choose it in the observation menu. Compare its distance along the line and its offset before associating it with a log.|In Nitrate / Chloride, open a measured section and choose <b>Layers → Geological cross-section</b> for the current transect. Changing the geological viewer does not rewrite the saved line. PFAS offers the presets and shows individual groundwater samples with depths. The reviewed logs remain independent of chemistry filters.",
      ),
    ],
    "pfas",
  ),
  chapter(
    "sections",
    Route,
    "Cross-sections",
    "Draw a short groundwater section",
    "Use Nitrate / Chloride for a measured chemistry section. Start with a short line across a few wells so depths, colors and labels remain legible.",
    [
      step(
        "draw",
        "Draw a transect from A to B",
        "Set <b>Nitrate → All years</b>, clear filters and search for <b>475-0090</b>. In 2D, zoom in until individual coordinates separate. Choose <b>Sections → Draw transect</b>. Click just southeast of the group to set A. Click northwest across the group to set B. Keep the highlighted well inside the shaded strip.|Aim for roughly 270 m. Drag an endpoint to refine it or use the + handle to insert a bend. <b>Undo</b> removes the last point. Click <b>Done</b> to open the section. For an existing line choose <b>Edit transect</b>.",
        "line",
        "This illustration uses a prepared example line. Your station distances and counts depend on both endpoints. You can practice on any short line with measured intervals.",
        "draw profile transect section",
      ),
      step(
        "corridor",
        "Reduce a crowded section",
        "Set <b>Corridor</b> to ±25 m. That includes points up to 25 m on either side of the line. Check the location and interval counts above the plot. Our example includes six locations and 24 intervals. A longer line or wider corridor can add many more.|For a blank section, increase the corridor in small steps and check the active depth and concentration filters. Choose <b>Edit line</b> to move closer to the wells. If too many labels compete, shorten the line first.",
      ),
      step(
        "read",
        "Read distance, elevation and offset",
        "Choose <b>Concentration</b>. Read distance from A in metres along the bottom and elevation in metres NGVD29 on the vertical axis. Click a colored interval and check the readout below the plot for distance from A and distance off the line.|Use the stacked interval list, previous and next arrows or <b>Table</b> when multiple marks coincide. Choose <b>Show on map</b> to return to the selected interval in plan view.",
        null,
        "A projected point can lie several metres to either side of the line. Two marks at the same station may represent different wells. Check the identifiers before comparing.",
      ),
      step(
        "layers",
        "Add context without losing readings",
        "Open <b>Layers</b>. Enable <b>Land profile</b>, <b>Water profile</b> and <b>Well labels</b> one at a time. Check the water measurement date. A water measurement may come from a different date than the chemistry peak.|Change <b>Missing results</b> from Show to Fade for context or Hide to remove them from the plot. Restore Show before counting intervals. Use <b>Expand</b>, horizontal zoom and <b>Fit</b> to inspect a tight cluster. Vertical exaggeration changes appearance only.",
      ),
    ],
  ),
  chapter(
    "pins",
    Pin,
    "Pin and save intervals",
    "Compare two depths at one location",
    "Continue with the short nitrate section. The two selected intervals near MA-SDW 475 are about 15 ft apart. How different are their nitrate peaks?",
    [
      step(
        "pin",
        "Pin an interval",
        "Choose <b>Concentration → Nitrate → All years</b>. Open <b>Callouts</b> and choose <b>Nitrate</b> for new labels. Click <b>Table</b> and select the row for <b>MA-SDW 475-0090</b> at <b>88.14–90.21 ft</b>. Click <b>Pin interval</b> to return to the plot with the first box.|Open <b>Table</b> again. Select <b>MA-SDW 475-0106</b> at <b>103.62–105.59 ft</b> and click <b>Pin interval</b> again. If the button is disabled, select a measured mark on the plot first. Use <b>Pin location</b> instead to collect the intervals at one coordinate in a single box.",
        "pins",
        "The section axis shows elevation. The boxes show depth below ground. Change the callout depth unit to feet to match the ranges in this exercise.",
        "pin sample interval label",
      ),
      step(
        "compare-peaks",
        "Check both dates before comparing",
        "Read the date beside each nitrate result. Both example peaks occurred on <b>December 5, 1995</b>. The shallower reading is <b>1,600 µmol/L</b>. The deeper one is <b>156 µmol/L</b>. Dividing 1,600 by 156 gives about <b>10.3</b>.|This comparison describes a vertical difference at one location. It does not show a change over time. When other peak dates differ, label that distinction before drawing a conclusion.",
      ),
      step(
        "position",
        "Move callouts without changing samples",
        "Drag a box by its header into clear space. Move the dot on its leader to route it around a neighboring label. Follow the line back to the interval. Use the reset control on one box or <b>Auto arrange</b> for all boxes.|A change to filters or corridor width can hide a pin. Restore the previous settings first. Use the hidden-pin removal control only if you no longer need those annotations.",
      ),
      step(
        "save",
        "Save the section and reopen it",
        "Choose <b>Save</b> in the section header. Enter a transect name such as <b>475 depth comparison</b> and choose <b>Save transect</b>. If prompted to replace an existing entry, use a new name to keep both versions.|Choose <b>Back to map → Sections</b> and reopen the saved item. Confirm the line, corridor and both pinned results. Reopen Callouts if the controls are hidden.",
        null,
        "Saved transects are local to this browser. Saving a view alone does not preserve a section and its callouts.",
      ),
    ],
  ),
];
