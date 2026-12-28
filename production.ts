import { paperSizes, type Paper } from "./studio/export";
import type { Props } from "./Figure";
import type { Config, DisplayMode } from "./siteLibrary";
import { plan, stationName, type Area, type Page } from "./sheetPlan";

export type Job = Page & {
  coverage: boolean;
  batch: boolean;
  expectedAll: boolean;
};
export type Batch = {
  analytes: string[];
  years: string[];
  display?: DisplayMode;
  expectedAll?: boolean;
};
export type Audit = {
  number: string;
  area: string;
  content: string;
  period: string;
  groups: number;
  intervals: number;
  missing: string[];
  slots: number;
  display: string;
  info: string[];
  expectedAll: boolean;
  score: string;
  blocks: string[];
  warnings: string[];
  loading: boolean;
};
export function produce(
  areas: (Area & { config: Config })[],
  sites: Props["sites"],
  batch: Batch | null,
  capacity: number,
  content: string,
) {
  const volumes: Job[][] = [[]];
  let serial = 0;
  for (const area of areas) {
    const configs = batch
      ? batch.years.flatMap((year) =>
          batch.analytes.map((analyte) => ({
            ...area.config,
            display: batch.display ?? "all",
            labels: true,
            year,
            analyte,
            compare: false,
            number: "8-" + String(++serial).padStart(2, "0"),
          })),
        )
      : [
          content
            ? {
                ...area.config,
                analyte: content === "Compare" ? "Both" : content,
                compare: content === "Compare",
              }
            : area.config,
        ];
    for (const config of configs) {
      const pages = plan(
        area,
        sites,
        config,
        capacity < 0 ? (area.capacity ?? 0) : capacity,
      );
      // Check membership independently of the bounding boxes, which can overlap.
      const expected = new Set(area.screens.map((s) => s.interval_id));
      const actual = pages
        .filter((p) => p.indexMap?.detail !== -1)
        .flatMap((p) => p.screens.map((s) => s.interval_id));
      const coverage =
        actual.length === expected.size &&
        new Set(actual).size === expected.size &&
        actual.every((id) => expected.has(id));
      let volume = volumes.at(-1)!;
      if (volume.length && volume.length + pages.length > 32) {
        volume = [];
        volumes.push(volume);
      }
      for (const p of pages)
        volume.push({
          ...p,
          batch: !!batch,
          expectedAll: !!batch?.expectedAll,
          coverage,
          tab: batch
            ? p.config.number +
              " · " +
              p.tab +
              " · " +
              config.analyte +
              " " +
              config.year
            : p.tab,
        });
    }
  }
  return volumes;
}
export function status(r: Audit) {
  return r.blocks.length
    ? "Blocked"
    : r.loading
      ? "Loading"
      : r.warnings.length
        ? "Review"
        : "Pass";
}
export function numbers(rows: Audit[]) {
  const seen = new Map<string, Audit[]>();
  for (const row of rows) {
    const id = row.number.trim().toUpperCase();
    if (!id) {
      row.blocks.push("Missing figure number");
      continue;
    }
    const list = seen.get(id) ?? [];
    list.push(row);
    seen.set(id, list);
  }
  for (const list of seen.values())
    if (list.length > 1)
      for (const row of list) row.blocks.push("Duplicate figure number");
  return rows;
}
export function audit(host: HTMLElement, jobs: Job[], sites: Props["sites"]) {
  const pages = host.querySelectorAll<HTMLElement>(".bookPage");
  return numbers(
    jobs.map((job, i): Audit => {
      const svg = pages[i]?.querySelector<SVGSVGElement>(".figSheet svg");
      const d = svg?.dataset;
      const blocks: string[] = [],
        warnings: string[] = [];
      const expected = new Set(job.screens.map((s) => stationName(s, sites)));
      const groups = Array.from(
        svg?.querySelectorAll<SVGGElement>("[data-group]") ?? [],
      );
      const ids = new Set(groups.map((g) => g.dataset.group));
      const labels = job.config.labels && job.indexMap?.detail !== -1;
      const missing: string[] = JSON.parse(d?.missing ?? "[]");
      const empty = new Set<string>(JSON.parse(d?.empty ?? "[]"));
      const prior: string[] = JSON.parse(d?.previous ?? "[]");
      const display = d?.display ?? "all";
      const slots = labels
        ? expected.size * (d?.analyte === "Both" ? 2 : 1)
        : 0;
      const visible = [...expected].filter(
        (n) => display !== "sampled" || !empty.has(n),
      );
      const tables = [...expected].filter(
        (n) => display === "all" || !empty.has(n),
      );
      const boxes = Array.from(
        svg?.querySelectorAll<SVGGElement>(".stationBox") ?? [],
      );
      const boxNames = new Set(boxes.map((b) => b.dataset.station));
      const info: string[] = [];
      if (
        !job.coverage ||
        [...empty].some((n) => !expected.has(n)) ||
        ids.size !== visible.length ||
        groups.length !== visible.length ||
        visible.some((n) => !ids.has(n)) ||
        groups.some(
          (g) =>
            !g.querySelector("circle") ||
            (g.dataset.context === "yes") !==
              (display === "context" && empty.has(g.dataset.group!)),
        ) ||
        (labels &&
          (boxes.length !== tables.length ||
            tables.some((n) => !boxNames.has(n))))
      )
        blocks.push("Station or interval coverage mismatch");
      if (!svg) blocks.push("Sheet unavailable");
      if (
        d?.image === "failed" ||
        (d?.image === "ready" && !svg?.querySelector("image[href]"))
      )
        blocks.push("Missing imagery");
      if (!svg?.textContent?.includes(d?.credit || "Imagery © Esri"))
        blocks.push("Missing imagery attribution");
      if (
        labels &&
        (d?.units !== "ok" || !svg?.textContent?.includes("µmol/L"))
      )
        blocks.push("Missing or incompatible units");
      if (d?.overlaps) blocks.push("Table or symbol overlap · " + d.overlaps);
      if (d?.leaders) warnings.push(d.leaders);
      if (slots && missing.length) {
        if (missing.length === slots)
          warnings.push("No analytical results on this sheet");
        else if (job.expectedAll) warnings.push("Expected results missing");
        info.push("No result · " + missing.join(", "));
      }
      if (prior.length)
        info.push("Prior comparison incomplete · " + prior.join(", "));
      if (
        job.batch &&
        (d?.analyte !== job.config.analyte || d?.year !== job.config.year)
      )
        blocks.push(
          "Restore planned " + job.config.analyte + " " + job.config.year,
        );
      if (svg) {
        for (const t of svg.querySelectorAll("text")) {
          if (!t.textContent?.trim()) continue;
          const size = Number(
            t.closest("[font-size]")?.getAttribute("font-size") ?? 16,
          );
          if (
            (size * (paperSizes[d?.paper as Paper]?.[0] ?? 17) * 72) / 1700 <
            9
          ) {
            warnings.push("Text below 9 pt");
            break;
          }
        }
      }
      return {
        area: job.name,
        number: d?.number ?? "",
        content:
          job.indexMap?.detail === -1
            ? "Index · " + d?.analyte
            : !labels
              ? "Locations"
              : d?.analyte === "Both"
                ? "Nitrate + Chloride"
                : d?.analyte + " peak",
        period: d?.year || "1994–2017",
        groups: expected.size,
        intervals: job.screens.length,
        score: labels ? (d?.score ?? "") : "",
        missing,
        slots,
        display,
        info,
        expectedAll: job.expectedAll,
        blocks,
        warnings,
        loading: d?.image === "loading",
      };
    }),
  );
}
export function csv(rows: Audit[]) {
  const quote = (v: string | number) => {
    const s = String(v);
    return (
      '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"'
    );
  };
  return [
    [
      "Page",
      "Figure",
      "Area",
      "Content",
      "Period",
      "Groups",
      "Intervals",
      "Layout / 100",
      "Status",
      "Display",
      "All selected results expected",
      "Reported",
      "Requested",
      "Coverage (%)",
      "Informational gaps",
      "Information",
      "Blockers",
      "Review notes",
    ],
    ...rows.map((r, i) => [
      i + 1,
      r.number,
      r.area,
      r.content,
      r.period,
      r.groups,
      r.intervals,
      r.score,
      status(r),
      r.display,
      r.expectedAll ? "Yes" : "No",
      r.slots ? r.slots - r.missing.length : "",
      r.slots || "",
      percent(r.slots - r.missing.length, r.slots),
      r.missing.length,
      r.info.join(" | "),
      r.blocks.join(" | "),
      r.warnings.join(" | "),
    ]),
  ]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
}

export function percent(n: number, total: number) {
  return total ? ((100 * n) / total).toFixed(1) : "";
}
export function summarize(rows: Audit[]) {
  const requested = rows.reduce((n, r) => n + r.slots, 0);
  const gaps = rows.reduce((n, r) => n + r.missing.length, 0);
  const scored = rows.filter((r) => r.score !== "");
  return {
    requested,
    gaps,
    reported: requested - gaps,
    coverage: percent(requested - gaps, requested),
    layout: scored.length
      ? (
          scored.reduce((n, r) => n + Number(r.score), 0) / scored.length
        ).toFixed(1)
      : "",
  };
}
