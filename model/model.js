import "@fontsource-variable/inter";
import "./model.css";

const $ = (s) => document.querySelector(s);
const chapters = [...document.querySelectorAll("article")];
const titles = [
  "Data flow",
  "Observation ERD",
  "Cape Cod audit",
  "Export specification",
  "Geology & product ERDs",
  "Application requirements",
  "Pilot checklist",
  "Source lineage",
  "Elevation review",
  "Survey validation",
];
chapters.forEach((a, i) => {
  const n = String(i + 1).padStart(2, "0");
  $("nav").insertAdjacentHTML(
    "beforeend",
    `<a href="#${a.id}"><span>${n}</span>${titles[i]}</a>`,
  );
  $("#jump").add(new Option(n + " · " + titles[i], a.id));
});
$("#contents").innerHTML = $("nav").innerHTML;
$("#jump").onchange = (e) => (location.hash = e.target.value);
function sync() {
  const a =
    chapters.filter((x) => x.getBoundingClientRect().top <= 145).pop() ||
    chapters[0];
  $("#jump").value = a.id;
  for (const link of $("nav").children)
    if (link.hash === "#" + a.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
}
addEventListener("scroll", sync);
sync();

const sources = {
  EQuIS: [
    "EIA report export",
    "Choose a report revision and record the filter parameters, facility and extraction time.",
  ],
  Warehouse: [
    "Fabric Gold view",
    "Check whether Gold already includes EQuIS chemistry. Assign one authoritative source to each domain.",
  ],
  "Fabric or Azure": [
    "Archive original file",
    "Preserve the original export, parameters, row count and digest. Validate field types before promotion.",
  ],
  Projection: [
    "Read-only extract",
    "Pin the Gold view version and extraction time. Require sample-level detail, original limits and source keys.",
  ],
  Fabric: [
    "Transform & validate",
    "Resolve identities, normalize units and datums, then reconcile accepted and rejected counts against the source.",
  ],
  Review: [
    "Exception log",
    "Return rejected rows with reasons to the steward. Correct the source and submit a new batch.",
  ],
  Snapshot: [
    "Versioned project data",
    "Publish accepted tables together. Retain the previous release for rollback.",
  ],
  SiteLens: [
    "Maps & reports",
    "An authorized API and project adapters would deliver approved data to the application. Keep private records out of public Pages.",
  ],
};
const meanings = {
  project: "Project identity and application settings within a release.",
  facility: "Governed site grouping within a project.",
  source_record:
    "One original record. Use its namespace and locator to trace imported facts.",
  lab_test:
    "A test on one sample. Preserve source test IDs and retain reruns separately.",
  height_obs:
    "Original sample altitude in source units. A missing datum needs review.",
  transformation:
    "Versioned vertical conversion with a grid location and digest.",
  resolution: "A reviewed elevation produced by a specified transformation.",
  survey: "A dated water level event under one scientific run.",
  membership:
    "The inclusion or exclusion of a reading and the reason for that decision.",
  validation: "A reviewer's finding for one model performance measure.",
  snapshot:
    "One versioned project release. All other tables reference its batch.",
  station: "A stable monitoring location, even when its coordinates change.",
  position:
    "Source coordinates with an optional observation date. A sampling date alone cannot identify a survey.",
  span: "A depth point or interval with a stated reference.",
  sample:
    "A collection event at a station, optionally tied to a depth interval.",
  result:
    "One reported analyte result. Keep detection status, laboratory text and limits together.",
  head: "A dated water reading with an explicit datum and status.",
  completion: "An installation at a station with its own measuring reference.",
  segment: "A construction component occupying a recorded span.",
  lithology: "A field description of material logged over a span.",
  aquifer: "A defined hydrostratigraphic unit.",
  assignment:
    "An interpretation linking an interval to a unit under a specific run.",
  criterion: "A threshold for one chemical, medium and exposure pathway.",
  run: "A versioned analytical procedure with parameters and review status.",
  input_record: "A record used by a run, identified by source table and key.",
  product:
    "A derived asset with a storage address, digest and spatial reference.",
  feature: "A named element within a product.",
  connection: "A directed relationship between two features.",
  workspace: "Saved configuration for an owner and task.",
  exhibit: "A captioned product used in a workspace.",
};
const fields = {
  batch: "Project release key",
  id: "Local record key",
  raw_top: "Upper endpoint as supplied in the PFAS export",
  raw_bottom: "Lower endpoint as supplied in the PFAS export",
  payload: "Source content",
  bound: "Censoring limit",
  mdl: "Method detection limit",
  rl: "Reporting limit",
  value: "Numeric detection",
  reported: "Original laboratory text",
  crs: "Coordinate reference system",
  datum: "Vertical reference",
  qa: "Quality designation",
  uri: "Asset address",
  digest: "Content fingerprint",
  record_id: "Input row key",
  entity: "Input table",
  clock: "Collection time",
  reference: "Measurement origin",
};
const icons = [
  "M-15 -10a15 5 0 1 0 30 0a15 5 0 1 0 -30 0v20a15 5 0 0 0 30 0v-20M-15 0a15 5 0 0 0 30 0",
  "M-18 -6L0 -16L18 -6L0 4ZM-18 1L0 11L18 1M-18 8L0 18L18 8",
  "M-11 11a8 8 0 0 1 -1 -16a12 12 0 0 1 23 0a8 8 0 0 1 0 16Z M0 6V-6M-5 0L0 -6L5 0",
  "M-15 -13H15V13H-15ZM-15 -4H15M-15 4H15M-5 -4V13",
  "M-16 -10H-7L0 0L-7 10H-16M0 0H17M10 -7L17 0L10 7",
  "M0 -16L17 14H-17ZM0 -5V4M0 9V10",
  "M-15 -13H15V13H-15ZM-8 0L-2 6L9 -6",
];
const layouts = [
  [
    ["EQuIS", "", "Warehouse"],
    ["Fabric or Azure", "", "Projection"],
    ["Review", "Fabric", "Snapshot"],
    ["", "", "SiteLens"],
  ],
  [
    ["position", "station", "span"],
    ["", "sample", ""],
    ["", "lab_test", "result"],
  ],
  [
    ["station", "span", "lithology"],
    ["completion", "segment", ""],
    ["aquifer", "assignment", "run"],
  ],
  [
    ["criterion", "run", "input_record"],
    ["workspace", "product", "feature"],
    ["exhibit", "", "connection"],
  ],

  [
    ["project", "facility", "station"],
    ["snapshot", "source_record", "result"],
  ],
  [
    ["sample", "height_obs", ""],
    ["", "resolution", "transformation"],
  ],
  [
    ["validation", "run", "survey"],
    ["", "head", "membership"],
  ],
];
async function load() {
  const sql = await (await fetch("./model.sql?rc2")).text();
  const tables = {};
  for (const [, name, body] of sql.matchAll(
    /CREATE TABLE (\w+) \(([\s\S]*?)\);/g,
  )) {
    tables[name] = [...body.matchAll(/\b(\w+) (TEXT|REAL)([^,]*)/g)].map(
      ([, key, type, rule]) => ({
        key,
        type,
        required: /NOT NULL|PRIMARY/.test(rule),
        parent:
          key === "batch" && name !== "snapshot"
            ? "snapshot"
            : body.match(
                new RegExp(
                  "FOREIGN KEY[(]batch," + key + "[)] REFERENCES (\\w+)",
                ),
              )?.[1],
      }),
    );
  }
  if (Object.keys(tables).length !== Object.keys(meanings).length)
    throw Error("Check reference schema");
  document
    .querySelectorAll(".diagram")
    .forEach((host, i) => draw(host, i, tables));
}
load().catch(() =>
  document
    .querySelectorAll(".diagram:empty")
    .forEach(
      (el) =>
        (el.textContent =
          "Diagram unavailable. See the linked SQL and vector diagrams."),
    ),
);
function draw(host, i, tables) {
  const nodes = {},
    flow = i === 0;
  const h = flow ? 42 : 52;
  layouts[i].forEach((row, r) =>
    row.forEach((name, c) => {
      if (name) nodes[name] = [120 + c * 270, 65 + r * (flow ? 120 : 158)];
    }),
  );
  let edges = "",
    cards = "";
  function connect(from, to, optional = false, offset = 0) {
    const [x, y] = nodes[from],
      [u, v] = nodes[to];
    let path;
    if (y === v)
      path = `M${x + Math.sign(u - x) * 102} ${y}H${u - Math.sign(u - x) * 105}`;
    else if (x === u)
      path = `M${x + offset} ${y + Math.sign(v - y) * h}V${v - Math.sign(v - y) * (h + 3)}`;
    else if (i === 1)
      path =
        from === "sample"
          ? "M492 223H660V326"
          : `M${x} 117V223H${x === 120 ? 285 : 495}`;
    else if (i === 2) path = "M440 117V139H525V381H495";
    else if (flow) path = `M${x} ${y + h}V${v}H${u + Math.sign(x - u) * 105}`;
    else path = "M390 275V381H225";
    edges += `<path d="${path}" stroke="#437584" stroke-width="2" fill="none" stroke-dasharray="${optional ? "6 4" : "none"}" marker-end="url(#tip${i})"><title>${from} → ${to}</title></path>`;
  }
  if (flow) {
    const keys = Object.keys(sources);
    for (const [a, b] of [
      [0, 2],
      [1, 3],
      [4, 5],
      [4, 6],
      [6, 7],
    ])
      connect(keys[a], keys[b]);
    for (const x of [120, 660])
      edges += `<path d="M${x} 227V245H${x === 120 ? 352 : 428}V260" fill="none" stroke="#437584" stroke-width="2" marker-end="url(#tip0)"/>`;
  }
  for (const [name, [x, y]] of Object.entries(nodes)) {
    const j = Object.keys(sources).indexOf(name);
    const color = flow
      ? [
          "#103c50",
          "#103c50",
          "#23638a",
          "#23638a",
          "#00716c",
          "#93431a",
          "#00716c",
          "#103c50",
        ][j]
      : /run|assignment|product|feature|connection|exhibit/.test(name)
        ? "#624784"
        : /position|span|head|lithology|segment|result|input_record/.test(name)
          ? "#00716c"
          : "#103c50";
    let inside = "";
    if (flow)
      inside = `<path d="${icons[j % 7]}" transform="translate(-73,0) scale(.83)" fill="none" stroke="white" stroke-width="2"/><text x="-49" y="-5" fill="white" font-weight="700" font-size="16">${name}</text><text x="-49" y="17" fill="white" font-size="13">${sources[name][0]}</text>`;
    else {
      const fk = tables[name].filter(
        (f) =>
          f.parent &&
          f.key !== "batch" &&
          (f.key !== "source_record" || (i === 4 && name === "result")),
      );
      for (const f of fk)
        if (nodes[f.parent])
          connect(
            f.parent,
            name,
            !f.required,
            name === "connection" ? (f.key === "target" ? 20 : -20) : 0,
          );
      if (name === "source_record" && i === 4) connect("snapshot", name);
      const line = fk.length
        ? "FK   " +
          fk
            .slice(0, 2)
            .map((f) => f.key + (f.required ? "" : "?"))
            .join(", ") +
          (fk.length > 2 ? " …" : "")
        : tables[name]
            .filter(
              (f) =>
                !["batch", "id", "payload", "source_record"].includes(f.key),
            )
            .slice(0, 2)
            .map((f) => f.key)
            .join(" · ");
      inside = `<path fill="${color}" d="M-102 -15v-27q0 -10 10 -10h184q10 0 10 10v27Z"/><text x="-88" y="-27" font-size="18" font-weight="700" fill="white">${name}</text><text x="-88" y="10" font-size="15" font-weight="650" fill="${color}">PK　batch${name === "snapshot" ? "" : " + id"}</text><text x="-88" y="35" font-size="${line.length > 21 ? 11 : 14}" fill="#14374a">${line}</text>`;
    }
    cards += `<g role="button" aria-label="${name}" tabindex="0" transform="translate(${x},${y})"><rect x="-102" y="-${h}" width="204" height="${2 * h}" rx="10" fill="${flow ? color : "white"}" stroke="${color}"/>${inside}</g>`;
  }
  host.innerHTML = `<div class="barTools web"><strong>${["Source to map", "Field observations", "Subsurface interpretation", "Analytical products", "Project and source keys", "Vertical review", "Water level selection"][i]}</strong><button aria-label="Zoom out">−</button><button aria-label="Zoom in">+</button><button>Fit</button><button>Expand</button></div><div class="viewport"><svg viewBox="0 0 780 ${flow ? 490 : layouts[i].length === 2 ? 293 : 446}" aria-label="Interactive diagram"><defs><marker id="tip${i}" orient="auto" markerWidth="8" markerHeight="10" refX="7" refY="5"><path d="${flow ? "M0 1L7 5L0 9Z" : "M7 0L0 5L7 10M0 5H7"}" stroke="#437584" fill="${flow ? "#437584" : "none"}"/></marker></defs>${edges + cards}</svg></div><div class="refs">${flow ? "Select a stage to inspect the proposed handoff." : "Selected links · 1 → many · dashed = optional · select a table for all keys"}</div><div class="info web" aria-live="polite"></div>`;
  const view = host.querySelector(".viewport"),
    svg = view.firstChild,
    info = host.querySelector(".info");
  const buttons = host.querySelectorAll("button");
  let zoom = 1;
  function scale(value) {
    zoom = Math.max(0.6, Math.min(3, value));
    svg.style.width = zoom * 100 + "%";
    svg.style.minWidth = "0";
  }
  buttons[0].onclick = () => scale(zoom - 0.25);
  buttons[1].onclick = () => scale(zoom + 0.25);
  buttons[2].onclick = () => scale(1);
  buttons[3].onclick = () =>
    host.matches(":fullscreen")
      ? document.exitFullscreen()
      : host.requestFullscreen();
  if (!document.fullscreenEnabled) buttons[3].hidden = true;
  host.onfullscreenchange = () =>
    (buttons[3].textContent = host.matches(":fullscreen") ? "Close" : "Expand");
  let drag;
  view.onpointerdown = (e) => {
    if (e.pointerType === "mouse" && !e.target.closest("g")) {
      view.setPointerCapture(e.pointerId);
      drag = [e.clientX + view.scrollLeft, e.clientY + view.scrollTop];
    }
  };
  view.onpointermove = (e) => {
    if (drag) view.scrollTo(drag[0] - e.clientX, drag[1] - e.clientY);
  };
  view.onlostpointercapture = () => (drag = null);
  const groups = svg.querySelectorAll("g");
  groups.forEach((g) => {
    const name = g.getAttribute("aria-label");
    function show() {
      groups.forEach((t) => t.setAttribute("aria-pressed", String(t === g)));
      info.innerHTML = flow
        ? `<b>${name}</b> · ${sources[name][1]}`
        : `<b>${name}</b> · ${meanings[name]}<table><tr><th>Field</th><th>Type</th><th>Meaning / key</th></tr>${tables[name].map((f) => `<tr><td>${f.key}</td><td>${f.type}${f.required ? "" : " · nullable"}</td><td>${f.parent ? "FK → " + f.parent : fields[f.key] || f.key.replaceAll("_", " ")}</td></tr>`).join("")}</table>`;
      info.scrollTop = 0;
    }
    g.onclick = show;
    g.onkeydown = (e) => {
      if (["Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
    };
    if (flow) g.onmouseenter = show;
    if (
      name ===
      [
        "Fabric",
        "sample",
        "assignment",
        "product",
        "source_record",
        "height_obs",
        "membership",
      ][i]
    )
      show();
  });
}
