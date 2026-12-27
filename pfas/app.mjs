import { createMap } from "./map.mjs";
import {
  position,
  cas,
  criteria,
  panel,
  ingest,
  validate,
  screen,
} from "./core.mjs";
const el = (id) => document.getElementById(id);
const tableRow = (parent, values) => {
  const row = el(parent).insertRow();
  for (const value of values) row.insertCell().textContent = value;
  return row;
};
let data,
  page = 0,
  filter = "",
  generation = 0;
const size = 20;
el("dataset").onchange = () => {
  if (el("dataset").selectedIndex) location.assign("../");
};
window.addEventListener("pageshow", () => (el("dataset").selectedIndex = 0));

let active = "",
  refit = true;
const plot = createMap((key) => {
  active = key;
  page = 0;
  render();
  el("counts").scrollIntoView({ block: "center" });
});
el("clearPoint").onclick = () => {
  active = "";
  page = 0;
  render();
};
el("library").replaceChildren(
  ...criteria.map(
    (r) =>
      new Option(r.name + " · " + r.date.slice(-4) + " · HQ " + r.hq, r.id),
  ),
);
function library() {
  const rule = criteria[el("library").selectedIndex];
  el("units").textContent = rule.units;
  el("source").textContent = rule.date + " · HQ " + rule.hq + " · EPA";
  el("reference").textContent = rule.source + " · " + rule.reference;
  el("limits").replaceChildren();

  el("workbook").href = rule.url;
  for (const [compound, value] of Object.entries(rule.limits)) {
    const row = tableRow("limits", ["", value]);
    const link = document.createElement("button");
    link.textContent = compound;
    link.title = "CAS " + cas[compound];
    link.onclick = () => {
      el("compound").value = compound;
      reset();
    };
    row.cells[0].append(link);
    if (compound === el("compound").value) row.className = "current";
  }
  el("apply").disabled = rule.units !== "ng/L" || el("medium").value !== "GW";
  if (el("apply").disabled) el("apply").checked = false;
}
function inspect(s, rule) {
  el("station").textContent = s.name;
  el("meta").textContent = [
    s.id,
    s.date,
    s.time,
    s.lab,
    s.depth ? s.depth + " ft bgs" : "",
    s.altitude ? s.altitude + " ft " + (s.vertical || "datum unknown") : "",
    s.lat + ", " + s.lon + " " + s.datum,
    rule ? rule.name + " · " + rule.date + " · HQ " + rule.hq : "Screening off",
  ]
    .filter(Boolean)
    .join(" · ");
  el("chem").replaceChildren();
  for (const c of [
    ...panel,
    ...data.compounds.filter((x) => !panel.includes(x)).sort(),
  ]) {
    const [value, remark, flag, mdl, rl] = s.results[c] ?? [];
    const status = screen(s, c, rule);
    const row = tableRow("chem", [
      c,
      value ? remark + value : "—",
      flag || "—",
      mdl || "—",
      rl || "—",
      status,
    ]);
    if (value && !remark) row.cells[1].style.fontWeight = "bold";
    if (status === "Above") row.cells[1].className = "high";
  }
  el("detail").onclose = () => el("chem").replaceChildren();
  el("detail").showModal();
  el("detail").scrollTop = 0;
}
function render() {
  library();
  const compound = el("compound").value,
    medium = el("medium").value;
  const rule = el("apply").checked
    ? criteria[el("library").selectedIndex]
    : null;
  const normalize = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
  const query = normalize(el("search").value);
  const samples = (data?.samples ?? []).filter(
    (s) =>
      s.type === medium &&
      s.date.startsWith(el("year").value) &&
      normalize(s.name + " " + s.id).includes(query),
  );
  const limit = rule?.limits[compound];
  el("scope").textContent = el("apply").disabled
    ? "Comparison requires the tapwater library and groundwater samples."
    : !rule
      ? "Screening off · highest detection per location (ng/L)"
      : limit === undefined
        ? "No threshold in this table for " + compound
        : compound +
          " · " +
          limit +
          " ng/L · EPA tapwater · HQ " +
          rule.hq +
          " · " +
          rule.date;
  const results = samples.map((sample) => ({
    sample,
    status: screen(sample, compound, rule),
  }));
  el("counts").replaceChildren();
  for (const key of [
    "",
    "Above",
    "At or below",
    "Non-detect",
    "Unresolved",
    "No comparison",
    "No result",
    "Review",
  ]) {
    const count = key
      ? results.filter((r) => r.status === key).length
      : results.length;
    if (key && !count) continue;
    const button = document.createElement("button");
    button.textContent = (key || "All samples") + " " + count;
    button.setAttribute("aria-pressed", String(filter === key));
    button.onclick = () => {
      page = 0;
      filter = key;
      active = "";
      refit = true;
      render();
    };
    el("counts").append(button);
  }
  const matched = results.filter((r) => !filter || r.status === filter);
  plot(matched, compound, refit, active);
  refit = false;
  const visible = matched.filter(
    (r) => !active || position(r.sample)?.join(",") === active,
  );
  el("selected").textContent = active
    ? visible.length +
      " samples at selected point · counts above cover all locations"
    : "Select a site name to inspect its full chemistry.";
  el("clearPoint").hidden = !active;
  el("rows").replaceChildren();
  for (const { sample: s, status } of visible.slice(
    page * size,
    (page + 1) * size,
  )) {
    const [value, remark, qual] = s.results[compound] ?? ["", "", ""];
    const date = s.date.replace(/^(....)(..)(..)$/, "$1-$2-$3");
    const row = tableRow("rows", [
      s.name,
      date,
      s.depth || "—",
      value ? remark + value + " " + qual : "—",
      status,
    ]);
    const link = document.createElement("button");
    link.textContent = s.name;
    link.onclick = () => inspect(s, rule);
    row.cells[0].replaceChildren(link);
    const id = document.createElement("small");
    id.textContent = s.id;
    row.cells[0].append(id);
    if (value && !remark) row.cells[3].style.fontWeight = "bold";
    if (status === "Above") row.cells[3].className = "high";
  }
  el("page").textContent = visible.length
    ? page * size +
      1 +
      "–" +
      Math.min((page + 1) * size, visible.length) +
      " of " +
      visible.length
    : "No samples";
  el("back").disabled = !page;
  el("next").disabled = (page + 1) * size >= visible.length;
}
function reset() {
  page = 0;
  active = "";
  refit = true;
  filter = "";
  render();
}
function options(items) {
  el("compound").replaceChildren(...items.map((x) => new Option(x, x)));
  el("compound").value = "PFOS";
}
function openData(payload) {
  data = validate(payload);
  options([
    ...panel,
    ...data.compounds.filter((c) => !panel.includes(c)).sort(),
  ]);
  el("year").replaceChildren(
    new Option("All years", ""),
    ...[...new Set(data.samples.map((s) => s.date.slice(0, 4)))]
      .sort()
      .map((y) => new Option(y, y)),
  );
  el("status").textContent =
    "921 field samples · 569 site IDs · 50 compounds · 131 QA records and 7 field records without PFAS excluded";
  reset();
}
for (const key of ["library", "apply", "compound", "medium", "year", "search"])
  el(key).oninput = reset;
el("back").onclick = () => {
  page--;
  render();
};
el("next").onclick = () => {
  page++;
  render();
};
el("file").onchange = async () => {
  const file = el("file").files[0];
  if (!file) return;
  const token = ++generation;
  try {
    const text = await file.text();
    if (token === generation) openData(ingest(text));
  } catch (error) {
    if (token === generation)
      el("status").textContent =
        "Import failed. " +
        error.message +
        (data ? " Previous dataset retained." : "");
  }
  el("file").value = "";
};
options(panel);
reset();
fetch("./samples.json")
  .then((response) => {
    if (!response.ok) throw Error();
    return response.json();
  })
  .then((payload) => {
    if (!generation) openData(payload);
  })
  .catch(() => {
    if (!generation)
      el("status").textContent =
        "Open CapeCodPFAS_2019_2024_ver_2_0.csv to inspect samples. Files stay in your browser. The criteria library is available below.";
  });
