import { screen } from "./core.mjs";
import { depthOf } from "./model.mjs";

export function summarize(
  areas,
  { rule, compound, year, min, max, search, filter, mode },
) {
  const groups = [
    ...new Map(areas.flatMap((a) => a.groups.map((g) => [g.key, g]))).values(),
  ];
  const rows = groups.flatMap((g) => g.rows);
  const names = compound ? [compound] : Object.keys(rule.limits);
  const dates = rows
    .map((s) => s.date.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"))
    .sort();
  const aboveSites = new Set();
  const stats = names.map((name) => {
    const sites = new Set();
    let detected = 0,
      above = 0,
      unresolved = 0,
      nd = 0,
      other = 0,
      peak = null;
    for (const g of groups)
      for (const s of g.rows) {
        const status = screen(s, name, rule);
        if (status === "Above" || status === "At or below") {
          detected++;
          const n = Number(s.results[name][0]);
          if (peak === null || n > peak) peak = n;
          if (status === "Above") {
            above++;
            sites.add(g.key);
            aboveSites.add(g.key);
          }
        } else if (status === "Unresolved") unresolved++;
        else if (status === "Non-detect") nd++;
        else other++;
      }
    return {
      name,
      limit: rule.limits[name],
      detected,
      above,
      unresolved,
      nd,
      other,
      peak,
      sites: sites.size,
    };
  });
  const sum = (k) => stats.reduce((n, s) => n + s[k], 0);
  const scope = [
    year || "All years",
    compound || names.length + " screened compounds",
    min !== "" && "Min " + min + " ft",
    max !== "" && "Max " + max + " ft",
    search && "Search “" + search + "”",
    filter && mode + " · " + filter,
  ]
    .filter(Boolean)
    .join(" / ");
  return {
    areas,
    groups,
    stats,
    rule,
    scope,
    aboveSites,
    samples: rows.length,
    dates: dates.length ? dates[0] + " – " + dates.at(-1) : "No samples",
    unknown: rows.filter((s) => depthOf(s) === null).length,
    above: sum("above"),
    unresolved: sum("unresolved"),
    other: sum("other"),
    detected: sum("detected"),
  };
}

// Profiles expand in place. Keys stay tied to the demo area through reordering.
export const templates = {
  "Full investigation": [1, 2, 5, 8, 3, 4, 6, 7],
  "Executive briefing": [1, 5, 6],
  "Technical review": [2, 3, 4, 8, 7],
};
export function assemble(sections, selected, contents) {
  return [
    0,
    ...(contents ? [9] : []),
    ...sections.flatMap((n) => (n === 8 ? selected.map((i) => 10 + i) : [n])),
  ];
}
