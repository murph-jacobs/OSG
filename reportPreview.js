import sites from "virtual:cape-cod-pfas-2022";
import { points, dx, dy, rad } from "./reports/cape-cod-pfas-2022/aerial.mjs";
import {
  peaks,
  reading,
  mapModel,
  band,
} from "./reports/cape-cod-pfas-2022/mapModel.mjs";

const report = "./reports/cape-cod-pfas-2022/";
const model = mapModel(sites);
const compounds = ["PFOS", "PFOA", "PFHxS"];
const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
// Compare observed peak depths. Where all three coincide, show the sample near 97 ft.
const profiles = sites.map((site) => {
  const maxima = compounds.map((key) => peaks(site, key)[0]);
  const rows = [...new Set(maxima)];
  if (rows.length === 1) rows.push(site.profile.find((r) => band(r) === 10));
  return { site, maxima, rows };
});

export function mountPreview(root) {
  let focus = 3,
    compound = 0;
  const container = document.createElement("div");
  container.className = "rrExhibit";
  container.innerHTML = `
 <div class="rrToolbar">
 <div class="rrLabel"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m2 6 10-4 10 4-10 4ZM2 12l10 4 10-4M2 18l10 4 10-4"/></svg>Figure 1A <span>Peak detections</span></div>
 <div class="rrChoices" role="group" aria-label="Map compound">${compounds.map((k) => `<button type="button">${k}</button>`).join("")}</div>
 <a class="rrOpen" href="${report}#analytical-map">Full map <span>· 28 compounds</span> ${arrow}</a>
 </div>
 <div class="rrGrid">
 <div class="rrMap" role="group" aria-label="Five monitoring locations on western Cape Cod">
 <img alt="" src="${import.meta.env.BASE_URL}pfas/naip-aoc.jpg" decoding="async">
 <svg class="rrLeaders" aria-hidden="true">${sites.map(() => "<g><polyline/><polyline/></g>").join("")}</svg>
 ${sites
   .map(
     (s) => `<button class="rrPoint" type="button"><b>${s.number}</b></button>
 <button class="rrSlip" type="button" tabindex="-1"><strong>MA-MIW ${s.number}</strong><span></span><small></small></button>`,
   )
   .join("")}
 <div class="rrNorth" aria-label="North up">N<svg viewBox="0 0 16 22" aria-hidden="true"><path fill="currentColor" stroke="none" d="M8 0 16 22 8 17 0 22Z"/></svg></div>
 <div class="rrScale"></div><div class="rrCredit">USDA NAIP · USGS The National Map</div>
 </div>
 <div class="rrSheet">
 <div class="rrLocation"><div><div class="rrKicker">Monitoring location</div><h3></h3></div>
 <div class="rrNext"><button aria-label="Previous location">${arrow}</button><button aria-label="Next location">${arrow}</button></div>
 </div>
 <div class="rrDate"></div>
 <div class="rrTable" role="group" aria-label="Compare three compounds at two measured depths">
 <div class="rrColumns"><b>ng/L</b><b></b><b></b></div>
 ${compounds.map((k) => `<button class="rrRow"><strong>${k}</strong><b></b><b></b></button>`).join("")}
 </div>
 <div class="rrKey"></div>
 <div class="rrNote" role="status" aria-atomic="true"></div>
 <a class="rrBox" href="${report}#map-compounds">Customize this table ${arrow}</a>
 </div>
 </div>
 <div class="rrCaption"><span>USGS groundwater data · 71 samples · 5 locations</span><span>Depths below local land surface <b class="rrFlag"></b></span></div>`;
  const get = (sel) => container.querySelector(sel);
  const all = (sel) => Array.from(container.querySelectorAll(sel));
  const pins = all(".rrPoint"),
    slips = all(".rrSlip"),
    lines = all(".rrLeaders g"),
    map = get(".rrMap"),
    image = get(".rrMap img");
  const choices = all(".rrChoices button"),
    rows = all(".rrRow");
  const active = (button, yes) => button.setAttribute("aria-pressed", yes);
  const place = (el, x, y) => {
    el.style.left = x + "px";
    el.style.top = y + "px";
  };
  function position() {
    const w = map.clientWidth,
      h = map.clientHeight;
    if (!w || !h) return;
    const compact = w < 515 || h < 480;
    const extent = compact ? w - 76 : Math.min(w * 0.7, ((h - 316) * dx) / dy);
    const scale = extent / dx;
    const left = (w - extent) / 2 - points[0].x * scale;
    const top = h / 2 + (compact ? 42 : -10) - (points[4].y + dy / 2) * scale;
    place(image, left, top);
    image.style.width = 3000 * scale + "px";
    const meters = extent > 380 ? 100 : 50;
    get(".rrScale").style.width =
      (meters * scale * 0.75) / Math.cos(41.637 * rad) + "px";
    get(".rrScale").textContent = meters + " m";
    points.forEach((p, i) => {
      const x = left + p.x * scale,
        y = top + p.y * scale;
      const upper = compact || i % 2 === 0;
      const ax = compact ? w * 0.5 : w * [0.15, 0.34, 0.5, 0.7, 0.85][i];
      const ay = upper ? 18 : h - 42;
      place(pins[i], x, y);
      place(slips[i], ax, ay);
      slips[i].classList.toggle("rrBelow", !upper);
      const hidden = compact && i !== focus;
      slips[i].hidden = hidden;
      lines[i].style.display = hidden ? "none" : "";
      const bend = compact ? 118 : y + (upper ? -25 : 25);
      const shape = [x, y, x, bend, ax, bend, ax, ay + (upper ? 50 : -50)];
      for (const line of lines[i].children)
        line.setAttribute("points", shape.join(" "));
    });
  }
  function render() {
    const { site, rows: pair, maxima } = profiles[focus],
      key = compounds[compound];
    profiles.forEach(({ site: s, maxima }, i) => {
      const peak = maxima[compound],
        value = peak.results[key];
      active(slips[i], i === focus);
      active(pins[i], i === focus);
      lines[i].classList.toggle("selected", i === focus);
      const desc = `MA-MIW ${s.number}, peak ${key} ${reading(value)} ng/L at ${peak.depth} feet`;
      for (const button of [pins[i], slips[i]])
        button.setAttribute("aria-label", desc);
      slips[i].querySelector("span").innerHTML =
        `${value[0]} <em>ng/L${value[2] ? " (" + value[2] + ")" : ""}</em>`;
      slips[i].querySelector("small").textContent = peak.depth + " ft";
    });
    get(".rrFlag").textContent =
      key === "PFOS" || focus === 1 ? " · d = dilution" : "";
    get(".rrSheet h3").textContent = "MA-MIW " + site.number;
    get(".rrDate").textContent =
      "September " + site.day + ", 2022  ·  " + site.count + " samples";
    const depths = pair.map((r) => r.depth);
    all(".rrColumns b")
      .slice(1)
      .forEach((b, j) => (b.textContent = depths[j] + " ft"));
    compounds.forEach((k, i) => {
      active(choices[i], i === compound);
      active(rows[i], i === compound);
      const values = rows[i].querySelectorAll("b");
      pair.forEach((r, j) => {
        values[j].textContent =
          (maxima[i] === r ? "◆ " : "") + reading(r.results[k]);
      });
    });
    get(".rrKey").textContent =
      "◆ Peak at this location" +
      (pair.some((r) => compounds.some((k) => r.results[k][1]))
        ? "  ·  < Non-detect, upper bound"
        : "");
    const peak = maxima[compound],
      value = peak.results[key];
    const delta = Number((peak.depth - maxima[0].depth).toFixed(2));
    const other = Number((maxima[1].depth - peak.depth).toFixed(2));
    const comparison = delta
      ? `That sample was ${delta} feet deeper than the PFOS peak.`
      : other
        ? `PFOA and PFHxS peaked ${other} feet deeper.`
        : "All three compounds peaked at the same depth.";
    get(".rrNote").innerHTML =
      `At ${site.number}, ${key} peaked at <strong>${value[0]} ng/L</strong>${value[2] ? " (dilution flag)" : ""} at ${peak.depth} feet. ${comparison}`;
    get(".rrOpen").href =
      report + model.serialize({ ...model.initial(), chemical: key, focus });
    const pairIndex = focus === 0 ? 3 : focus;
    const compare = {
      ...model.initial(1),
      focus,
      chemical: key,
      pair: [0, pairIndex],
      step: 10,
    };
    root.closest("#reporting").querySelector(".rrCompare").href =
      report + model.serialize(compare);
    get(".rrBox").href =
      report +
      model.serialize({ ...model.initial(2), focus, keys: compounds, depths });
    position();
  }
  function select(i) {
    focus = i;
    render();
  }
  pins.forEach((pin, i) => {
    slips[i].onclick = pin.onclick = () => select(i);
  });
  choices.forEach((btn, i) => {
    btn.onclick = rows[i].onclick = () => {
      compound = i;
      render();
    };
  });
  all(".rrNext button").forEach(
    (btn, i) =>
      (btn.onclick = () =>
        select((focus + (i ? 1 : -1) + sites.length) % sites.length)),
  );
  image.onerror = () => {
    image.hidden = true;
    get(".rrCredit").textContent = "Location diagram";
  };
  root.replaceChildren(container);
  render();
  new ResizeObserver(position).observe(map);
}
