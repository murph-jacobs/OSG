import { criteria } from "./core.mjs";
import { verifiedSource } from "./briefing.mjs";
import { layout, standard } from "../studio/leaders.mjs";

// Recount from the source tuples without using screen() or summarize().
export function auditData(d) {
  const rows = d.groups.flatMap((g) => g.rows);
  const rule = criteria.find(
    (r) => r.id === d.rule.id && r.id.startsWith("tap-"),
  );
  const badRules = d.stats.filter(
    (s) =>
      !(rule?.limits[s.name] > 0) ||
      rule.limits[s.name] !== s.limit ||
      d.rule.limits[s.name] !== s.limit,
  );
  const validRule =
    !!rule &&
    ["source", "date", "units", "hq"].every((k) => rule[k] === d.rule[k]) &&
    rows.every((s) => s.type === "GW" && s.units === rule.units) &&
    !badRules.length;
  const ids = rows.map((s) => JSON.stringify([s.id, s.date, s.time, s.type]));
  const unique =
    rows.every((s) => s.id && /^\d{8}$/.test(s.date)) &&
    new Set(ids).size === rows.length;
  const aboveSites = new Set(),
    errors = [],
    gaps = [];
  const totals = { above: 0, detected: 0, other: 0, unresolved: 0 };
  for (const stat of d.stats) {
    const values = [],
      sites = new Set(),
      comparable = new Set();
    let nd = 0,
      unresolved = 0,
      other = 0,
      above = 0;
    for (const g of d.groups)
      for (const sample of g.rows) {
        const [raw, remark] = sample.results[stat.name] ?? [];
        const value = Number(raw);
        if (!raw || !Number.isFinite(value) || !["", "<"].includes(remark)) {
          other++;
          continue;
        }
        if (remark === "<" && value > stat.limit) {
          unresolved++;
          continue;
        }
        comparable.add(g.key);
        if (remark === "<") {
          nd++;
          continue;
        }
        values.push(value);
        if (value > stat.limit) {
          above++;
          sites.add(g.key);
          aboveSites.add(g.key);
        }
      }
    values.sort((a, b) => a - b);
    const detected = values.length,
      tested = detected + nd + unresolved,
      peak = values.at(-1) ?? null;
    const expected = {
      above,
      detected,
      nd,
      unresolved,
      other,
      tested,
      peak,
      sites: sites.size,
      comparable: comparable.size,
      frequency: tested ? detected / tested : null,
      multiple: peak === null ? null : peak / stat.limit,
      median: detected
        ? (values[Math.floor((detected - 1) / 2)] +
            values[Math.floor(detected / 2)]) /
          2
        : null,
    };
    for (const key of Object.keys(totals)) totals[key] += expected[key];
    if (Object.keys(expected).some((k) => stat[k] !== expected[k]))
      errors.push(stat.name);
    if (other || unresolved) gaps.push({ name: stat.name, other, unresolved });
  }
  if (
    !rows.length ||
    !d.stats.length ||
    d.samples !== rows.length ||
    new Set(d.groups.map((g) => g.key)).size !== d.groups.length ||
    new Set(d.stats.map((s) => s.name)).size !== d.stats.length ||
    Object.keys(totals).some((k) => totals[k] !== d[k]) ||
    aboveSites.size !== d.aboveSites.size ||
    [...aboveSites].some((k) => !d.aboveSites.has(k))
  )
    errors.push("report totals");
  return {
    validRule,
    unique,
    verified: rows.length > 0 && rows.every(verifiedSource),
    errors,
    gaps,
    totals,
  };
}

export function figureIssues(figure, override) {
  if (!figure.sheet) return ["No eligible sample for this area"];
  const boxes = override?.tables ?? figure.sheet.boxes;
  const style = override?.style ?? { ...standard, leaders: false };
  const qa = layout(boxes, style);
  const issues = [];
  for (const [key, label] of Object.entries({
    overlaps: "box or point conflicts",
    crossings: "leader crossings",
    through: "leaders through boxes",
    missing: "missing badges",
    hidden: "covered points",
    disconnected: "disconnected leaders",
    idOnly: "IDs confined to tables",
  })) {
    if (qa[key]) issues.push(qa[key] + " " + label);
  }
  if (
    boxes.some(
      (b) => b.x < 25 || b.y < 25 || b.x + b.w > 1675 || b.y + b.h > 905,
    )
  )
    issues.push("Callout outside map frame");
  if (
    boxes.length !== figure.sheet.items.length ||
    figure.sheet.items.some(
      (i) => !boxes.some((b) => b.key === i.key && b.num === i.num),
    )
  )
    issues.push("Callout numbers differ from map items");
  return issues;
}

const clean = (node) => node?.textContent.replace(/\s+/g, " ").trim() ?? "";
export function validateReport({
  d,
  pages,
  stage,
  stories,
  notes,
  figures,
  overrides,
  profiles,
  images,
  overview,
  label,
}) {
  const results = [];
  function add(title, status, detail, keys = [], lines = []) {
    results.push({
      title,
      status,
      detail,
      lines,
      links: [...new Set(keys)]
        .filter((k) => pages.includes(k))
        .map((k) => ({ index: pages.indexOf(k), title: label(k) })),
    });
  }
  const target = (...keys) => keys.find((k) => pages.includes(k)) ?? 0;
  const { validRule, unique, verified, errors, gaps, totals } = auditData(d);
  const analysis = target(3, 4, 1);
  const articles = [...stage.querySelectorAll("article.rsPaper")];
  const numbering = [],
    changed = [],
    edited = [],
    conflicts = [],
    mapWarnings = [],
    mapDetails = [],
    sources = new Set(),
    profileErrors = [];
  const maps = pages.filter((k) => figures[k]?.sheet);
  const figureKeys = pages.filter((k) => figures[k]);
  const format = (n) => n.toLocaleString("en-US");
  const contents = [...stage.querySelectorAll(".rsContents button")];
  const toc = pages.indexOf(9);
  if (toc >= 0 && contents.length !== pages.length - toc - 1) numbering.push(9);
  for (const [i, key] of pages.entries()) {
    const node = articles[i],
      figure = figures[key],
      story = stories[key];
    if (
      !node ||
      !clean(node.querySelector("footer b")).endsWith(
        "/ " + (i + 1) + " of " + pages.length,
      )
    )
      numbering.push(key);
    if (toc >= 0 && i > toc) {
      const entry = contents[i - toc - 1];
      if (
        !clean(entry?.querySelector("span")).endsWith(label(key)) ||
        !clean(entry).endsWith(String(i + 1).padStart(2, "0"))
      )
        numbering.push(9, key);
    }
    if (profiles[key] && auditData(profiles[key]).errors.length)
      profileErrors.push(key);
    if (notes[key]?.trim() || story?.edited) edited.push(key);
    if (key === 1 && node) {
      const metrics = [...node.querySelectorAll(".rsMetrics strong")].map(
        clean,
      );
      if (
        clean(node.querySelector(".rsLead strong")) !==
          d.aboveSites.size + " of " + d.groups.length + " locations" ||
        clean(node.querySelector(".rsLead text")) !==
          (100 * (d.aboveSites.size / d.groups.length)).toFixed(1) + "%" ||
        metrics.join() !==
          [d.groups.length, d.samples, d.stats.length].map(format).join()
      ) {
        errors.push("executive summary");
        profileErrors.push(1);
      }
    }
    const passage = node?.querySelector(".rsPassage");
    if (
      story
        ? !passage ||
          clean(passage)
            .slice(clean(passage.querySelector("small")).length)
            .trim() !== story.text.replace(/\s+/g, " ").trim()
        : passage
    )
      changed.push(key);
    if (key === 5 || figure?.sheet) {
      const bg = images[key === 5 ? overview : figure.sheet.map.url];
      const region = node?.querySelector(key === 5 ? ".rsSource" : ".rsSheet");
      const present = !!node?.querySelector(
        key === 5 ? ".rsMap image" : ".rsSheet image",
      );
      const error =
        !bg ||
        bg.image === "failed" ||
        present !== bg.image.startsWith("data:") ||
        !region?.textContent.includes(bg.credit);
      if (error) mapWarnings.push(key);
      if (bg) sources.add(bg.source);
      mapDetails.push(
        label(key) +
          " · " +
          (bg?.credit ?? "Missing background") +
          (bg?.trace ? " · " + bg.trace : "") +
          (error && bg?.image !== "failed"
            ? " · Check image and attribution"
            : ""),
      );
    }
    if (!figure || !node) continue;
    const issues = figureIssues(figure, overrides[key]);
    if (issues.length)
      conflicts.push({ key, text: label(key) + " · " + issues.join(", ") });
    if (!figure.sheet) continue;
    const number = maps.indexOf(key) + 1;
    if (
      ![...node.querySelectorAll(".rsSheet text")].some(
        (t) => clean(t) === "Figure " + number + " of " + maps.length,
      )
    )
      numbering.push(key);
  }
  if (articles.length !== pages.length || new Set(pages).size !== pages.length)
    numbering.push(0);
  const bad = errors.length || profileErrors.length;
  add(
    "Analytical calculations",
    bad ? "Error" : "Passed",
    bad
      ? "Recheck " + (errors.join(", ") || "area profiles") + "."
      : format(d.samples * d.stats.length) +
          " sample–compound pairs recounted. Counts, medians, peaks and screening multiples agree.",
    [analysis, ...profileErrors],
  );
  add(
    "EPA screening criteria",
    validRule ? "Passed" : "Error",
    validRule
      ? d.rule.source +
          " · " +
          d.rule.date +
          " · HQ " +
          d.rule.hq +
          " · " +
          d.stats.length +
          " limits in " +
          d.rule.units +
          "."
      : "Check groundwater medium, units and the saved EPA tap water limits.",
    [target(4, 7, 1)],
  );
  const hasBrief = pages.includes("fieldBrief");
  add(
    "Narrative and reviewer text",
    changed.length
      ? "Error"
      : edited.length
        ? "Review"
        : Object.keys(stories).length || hasBrief
          ? "Passed"
          : "Skipped",
    changed.length
      ? "A displayed passage differs from the selected draft."
      : edited.length
        ? "Confirm edits and notes against the source records. Free text requires human review."
        : Object.keys(stories).length +
          " displayed passages match the generated drafts." +
          (hasBrief
            ? " Prepared briefing enabled for the verified preset."
            : "") +
          " Scientific interpretation requires review.",
    [...changed, ...edited],
  );
  add(
    "Figure labels and leaders",
    !figureKeys.length ? "Skipped" : conflicts.length ? "Review" : "Passed",
    figureKeys.length
      ? maps.length +
          " sheets checked using current positions and leader settings. " +
          (conflicts.length
            ? "Inspect the flagged maps."
            : "No geometry conflicts detected.")
      : "No analytical maps selected.",
    conflicts.map((c) => c.key),
    conflicts.map((c) => c.text),
  );
  add(
    "Analytical coverage",
    gaps.length ? "Review" : "Passed",
    format(totals.other) +
      " missing or incomparable results and " +
      format(totals.unresolved) +
      " unresolved reporting limits. These are separate from confirmed exceedances.",
    [target(6, "frequency", 3, 7)],
    gaps.map(
      (g) =>
        g.name +
        " · " +
        g.other +
        " missing or incomparable · " +
        g.unresolved +
        " unresolved",
    ),
  );
  add(
    "Page and figure numbering",
    numbering.length ? "Error" : "Passed",
    numbering.length
      ? "Check the outline, page footers and map titles."
      : pages.length +
          " page footers" +
          (toc >= 0 ? ", contents entries" : "") +
          " and " +
          maps.length +
          " figure numbers agree.",
    numbering,
  );
  add(
    "Source traceability",
    !unique ? "Error" : verified ? "Passed" : "Review",
    !unique
      ? "Check sample identifiers, dates and duplicate records."
      : verified
        ? "Sample keys are unique. Import matches USGS v2.0 and the reference EPA table."
        : "Sample keys are unique. The original snapshot could not be verified.",
    [target(7, 2, 0)],
    ["USGS DOI 10.5066/P145WXTD"],
  );
  const noMap = sources.has("none") && sources.size === 1;
  add(
    "Map imagery",
    mapWarnings.length || sources.size > 1
      ? "Review"
      : !mapDetails.length || noMap
        ? "Skipped"
        : "Passed",
    mapWarnings.length
      ? "Missing background or attribution. Inspect flagged maps and retry missing imagery."
      : sources.size > 1
        ? "Different sources used. Check dates and appearance before printing."
        : noMap
          ? "No basemap selected."
          : mapDetails.length
            ? "Backgrounds and source labels present on " +
              mapDetails.length +
              " maps."
            : "No maps included.",
    mapWarnings.length ? mapWarnings : sources.size > 1 ? [5, ...maps] : [],
    mapDetails,
  );
  return results;
}
