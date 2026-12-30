import { reportImages, reportChapters } from "./reports";
import { studioImages, studioChapters } from "./studio";
import { analysisChapters, analysisImages } from "./analysis";
import { chapters, illustrations } from "./chapters";
import printSource from "./quick-start/guide.html?raw";
import { Compass, Layers, LifeBuoy } from "lucide-react";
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
Object.assign(
  images,
  illustrations,
  analysisImages,
  studioImages,
  reportImages,
);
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
  ...chapters,
  ...analysisChapters,
  ...studioChapters,
  ...reportChapters,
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
