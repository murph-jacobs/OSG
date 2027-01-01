import "@fontsource-variable/inter";
import { glyph } from "./art";
import "./style.css";
const current = [
  [
    "water",
    "Public data",
    "USGS • Cape Cod",
    "Start with a groundwater sample",
    "USGS publishes the nitrate and chloride records and a separate PFAS release. Each measurement needs a location, sampling date, units and any laboratory qualifiers.",
    "MIW 346",
    "12 Dec 2023 · 7.93 ft below land",
    "Source records",
    "../methods/#sources",
  ],
  [
    "db",
    "Preparation",
    "Offline processing",
    "Prepare the public files",
    "Python and DuckDB prepare the plume data. A separate packaging script preserves the PFAS results and qualifiers. GitHub Pages serves the prepared files to each application.",
    "PFNA · 91.4 ng/L",
    "Reported result · USGS PFAS v2",
    "Packaging code",
    "https://github.com/murph-jacobs/OSG/blob/main/scripts/package-pfas.mjs",
  ],
  [
    "analysis",
    "Analysis",
    "In the browser",
    "Compare the result with a screening level",
    "For this sample, PFNA exceeds the November 2024 EPA tap water screening level. That comparison alone cannot establish compliance or health risk. The nitrate workspace also supports interpolation and trend tests.",
    "91.4 > 5.9 ng/L",
    "PFNA · Above screening level",
    "Scientific methods",
    "../methods/",
  ],
  [
    "map",
    "Visualization",
    "MapLibre • CesiumJS",
    "Locate the result in three dimensions",
    "The two workspaces use their own readers. MapLibre draws the 2D map and CesiumJS renders terrain and samples in 3D. React links the selected location to its analytical card.",
    "41.63609° N",
    "70.51380° W · Reported coordinates",
    "Explore linked views",
    "../capabilities/explore/",
  ],
  [
    "file",
    "Deliverables",
    "Figures • Reports",
    "Keep the evidence with the map",
    "Figure Studio connects numbered wells to their analytical tables. Report Studio brings maps, results and review notes together in a draft for technical review.",
    "Table 3",
    "West · Sheet 1 · PFNA 91.4 ng/L",
    "Inspect the figure",
    "../capabilities/deliver/#legend",
  ],
];
const shared = [
  [
    "model",
    "SiteLens model",
    "Canonical schema",
    "Preserve the sample’s identity",
    "Map approved records to the canonical model. Link each result to its sample and reported position. Keep original units, qualifiers and laboratory limits so a reviewer could trace any transformation.",
    "30 tables",
    "Isolated reference implementation",
    "Explore the ERD",
    "../model/#schema",
  ],
  [
    "app",
    "SiteLens",
    "Authorized access",
    "Serve approved project data",
    "A future access service and application adapters would enforce project permissions and deliver approved records. Compare maps and analytical outputs with source records before release.",
    "Design stage",
    "Access controls and adapters pending",
    "Pilot checklist",
    "../model/#pilot",
  ],
];
const routes = {
  current,
  eia: [
    [
      "file",
      "EQuIS EIA",
      "Report export",
      "Begin with a versioned report",
      "Where EQuIS is the authoritative source, use an EIA report export. Record the facility, report revision, extraction time and filters. Preserve the original file for review.",
      "Source A",
      "EQuIS report · Proposed",
      "Export specification",
      "../model/#exports",
    ],
    [
      "fabric",
      "Microsoft Fabric",
      "Azure environment",
      "Validate the exported rows",
      "In Fabric, check the exported identifiers, units, depths and qualifiers. Reconcile accepted and rejected rows against the original report before mapping to SiteLens.",
      "Review point",
      "Account for every exported row",
      "Source lineage",
      "../model/#lineage",
    ],
    ...shared,
  ],
  warehouse: [
    [
      "db",
      "Data warehouse",
      "Internal database",
      "Start with the internal warehouse",
      "Where the internal warehouse is authoritative, use a versioned extract that retains sample identifiers, analytical detail and source lineage. This route needs no separate EIA export.",
      "Source B",
      "Warehouse extract · Proposed",
      "Pilot checklist",
      "../model/#pilot",
    ],
    [
      "gold",
      "Fabric Gold",
      "Curated views",
      "Define the Gold layer in Fabric",
      "Publish reviewed warehouse data in read-only Gold views. Check that joins preserve sample and result counts, laboratory limits and coordinates before mapping each field to SiteLens.",
      "Review point",
      "Reconcile Gold views with source rows",
      "Source lineage",
      "../model/#lineage",
    ],
    ...shared,
  ],
};
const $ = (id) => document.getElementById(id);
let route, stage;
function inspect(index) {
  stage = index;
  const rows = routes[route];
  const [, label, , title, body, value, caption, link, url] = rows[index];
  Array.from($("flow").children).forEach((b, i) => {
    b.setAttribute("aria-pressed", i === index);
    b.classList.toggle("visited", i < index);
  });
  $("detail").innerHTML =
    `<div><small>0${index + 1} / ${label}</small><h2>${title}</h2><p>${body}</p></div><aside><small>${route === "current" ? "Cape Cod · Sample trace" : "Proposed · " + (route === "eia" ? "EQuIS EIA" : "Warehouse")}</small><strong>${value}</strong>${caption}</aside>`;
  $("back").disabled = index === 0;
  $("next").textContent =
    index === rows.length - 1 ? "Start again ↺" : "Next stage →";
  $("more").textContent = link + " →";
  $("more").href = url;
}
function render() {
  route = ["eia", "warehouse"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "current";
  const live = route === "current";
  document.body.dataset.route = route;
  $("options").hidden = live;
  for (const a of document.querySelectorAll("nav a,#options a")) {
    const match = a.closest("nav")
      ? (a.hash === "#current") === live
      : a.hash === location.hash;
    if (match) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  }
  $("status").textContent = live
    ? "Current · Public demonstration"
    : "Proposed · " +
      (route === "eia" ? "EQuIS export" : "Internal warehouse") +
      " route";
  $("boundary").textContent = live
    ? "The public applications read the original Cape Cod exports. The canonical model is a separate reference implementation."
    : "Concept only. Choose one authoritative source for this flow. Both alternatives would use the same SiteLens model. No enterprise connection is active and no private data is hosted here.";
  $("flow").innerHTML = routes[route]
    .map(
      ([icon, label, sub], i) =>
        `<button aria-controls="detail"><small>0${i + 1}</small>${glyph(icon)}<b>${label}</b><span>${sub}</span></button>`,
    )
    .join("");
  Array.from($("flow").children).forEach(
    (b, i) => (b.onclick = () => inspect(i)),
  );
  inspect(0);
}
$("back").onclick = () => inspect(Math.max(0, stage - 1));
$("next").onclick = () => inspect((stage + 1) % routes[route].length);
addEventListener("hashchange", render);
render();
