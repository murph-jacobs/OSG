import printSource from "./quick-start/guide.html?raw";
import { Compass, Layers, ScanLine, FileText, LifeBuoy } from "lucide-react";
const doc = new DOMParser().parseFromString(printSource, "text/html");
const pictures = import.meta.glob("./quick-start/images/*.jpg", {
  eager: true,
  import: "default",
});
const notes = [...doc.querySelectorAll("aside")];
export const images = [...doc.querySelectorAll("figure")].map((f) => {
  const img = f.querySelector("img");
  const num = (element, field) => parseFloat(element.style[field]);
  const width = num(img, "width");
  return {
    src: pictures["./quick-start/" + img.getAttribute("src")],
    alt: img.alt,
    pins: [...f.querySelectorAll("i")].map((i) => ({
      label: i.textContent,
      x: ((num(i, "left") - num(img, "left")) / width) * 100,
      y: ((num(i, "top") - num(img, "top")) / width) * 160,
    })),
  };
});
const quick = [...doc.querySelectorAll("h2")].map((h, i) => {
  let node = h.nextElementSibling,
    html = "";
  while (node?.matches("p")) {
    html += node.outerHTML;
    node = node.nextElementSibling;
  }
  return {
    id: ["open", "depths", "split", "compare", "reset", "preview"][i],
    title: h.lastChild.textContent.trim(),
    html,
    image: [0, null, 1, 2, 3, 4][i],
    note: i === 2 ? notes[0].innerHTML : i === 5 ? notes[1].innerHTML : null,
  };
});
function entry(id, title, body, image, keywords = "") {
  return { id, title, html: "<p>" + body + "</p>", image, keywords };
}
export const topics = [
  {
    id: "quick-start",
    group: "Getting started",
    icon: Compass,
    name: "Quick Start",
    title: doc.querySelector("h1").textContent,
    lead: doc.querySelector("h1+p").textContent,
    steps: quick,
  },
  {
    id: "navigation",
    group: "Explore",
    icon: Layers,
    name: "Maps and 3D",
    title: "Navigate above and below ground",
    lead: "Choose a workspace, then keep a single well in view as you move between the aerial map and the subsurface.",
    steps: [
      entry(
        "datasets",
        "Choose your dataset",
        "Use the menu beside the SiteLens logo. Choose <b>Cape Cod · PFAS</b> for screening and the 15-depth example. Use <b>Nitrate / Chloride</b> to draw a sampling transect, model a plume or investigate trends. The left toolbar changes with the dataset.",
        0,
      ),
      entry(
        "cameras",
        "Pan and orbit underground",
        "Select <b>Split</b> to keep your bearings. Drag the 2D map to move the linked views. In the underground view, drag to pan, scroll to zoom and hold <b>Shift</b> while dragging to orbit. Click a colored sample to inspect its depth.",
        "1",
        "camera rotate tilt moving",
      ),
      entry(
        "scale",
        "Read the depth scale",
        "A vertical scale of 3× stretches the display to separate samples visually. A sample labeled 76.32 ft is still 76.32 ft below local land. An elevation uses a separate vertical reference and can be negative.",
      ),
    ],
  },
  {
    id: "screening",
    group: "Analyze",
    icon: ScanLine,
    name: "PFAS screening",
    title: "Read the PFAS screening map",
    lead: "A map marker summarizes a location. The inspector lets you check one sample at a time.",
    steps: [
      entry(
        "markers",
        "What do the red numbers mean?",
        "Use <b>Groundwater</b>, <b>All screened</b> and <b>Screening status</b>. Each red number counts distinct compounds detected above their screening levels in the matching samples. Repeated detections of one compound count once. Click the marker to see the list.",
        1,
        "dots circle exceedance",
      ),
      entry(
        "results",
        "Check one result against the RSL",
        "Choose a depth in <b>Location details</b> and scroll to <b>Selected sample</b>. Compare each result with its own regional screening level (RSL) in ng/L. The Cape Cod example uses EPA tap water levels to screen groundwater. A result above a level calls for review. It does not establish exposure or a violation.",
        2,
      ),
      entry(
        "limits",
        "Why is a result unresolved?",
        "A less-than sign indicates a non-detect. If the reporting limit exceeds the screening level, the result cannot tell you which side of the threshold the concentration falls on. Do not treat it as zero.",
      ),
    ],
  },
  {
    id: "figures",
    group: "Deliver",
    icon: FileText,
    name: "Figure Studio",
    title: "Prepare a PFAS figure",
    lead: "Build a map for a reporting area and check how the analytical tables connect to monitoring locations.",
    steps: [
      entry(
        "areas",
        "Choose a reporting area",
        "Open <b>Reports → Figure Studio → Area</b>. AOC means area of concern. These demonstration boundaries define the selection, not a contamination boundary. Select West and check the location count before generating a preview.",
        3,
      ),
      entry(
        "leaders",
        "Move a table and adjust its leader line",
        "In the preview, choose <b>Select</b> and turn <b>Leaders</b> on. Drag a table to lock its position. Double-click the table to release it. For a line with bends, select the table and drag a teal bend handle. Follow the line to the matching yellow number. Use <b>Pan</b> to move the sheet without moving a table.",
        4,
        "edit callout label textbox reposition",
      ),
      entry(
        "export",
        "Check the sheet before export",
        "Zoom in on crowded locations. Check the review bar for overlaps, obscured points and disconnected lines. Confirm the imagery and date on each table. Choose <b>Sheet PDF</b> for this page or <b>Export set PDF</b> for the complete set.",
      ),
    ],
  },
  {
    id: "help",
    group: "Reference",
    icon: LifeBuoy,
    name: "Troubleshooting",
    title: "Get back on track",
    lead: "Start with the dataset and active filters before changing any analysis settings.",
    steps: [
      entry(
        "missing",
        "Why are my locations missing?",
        "The 15-depth shortcut sets a well search and filters the year to 2022. Choose <b>2D → Clear all</b>. Check for <b>All years</b> and an empty search box. In PFAS groundwater with all compounds, the map should return to 127 locations.",
        0,
        "filters gone invisible reset disabled west",
      ),
      entry(
        "no-depth",
        "Why are fewer points visible in 3D?",
        "The underground view needs a measured depth. Check the omission count above the map. Return to 2D to see locations with missing depth or surface water samples.",
      ),
      entry(
        "imagery",
        "What if the aerial image is blank?",
        "Open <b>Map → Basemap</b> and try another imagery source. Check your connection if multiple sources fail. In Figure Studio, check the preview’s own basemap selector and review the imagery credit before export.",
        "4",
        "tiles satellite unavailable",
      ),
    ],
  },
];
