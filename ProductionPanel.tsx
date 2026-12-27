import type { Audit, Batch } from "./production";
import { csv, status } from "./production";
export const example: Batch = {
  years: ["1997", "2007", "2012", "2016"],
  analytes: ["Nitrate", "Chloride"],
};
function toggle(list: string[], value: string) {
  return list.includes(value)
    ? list.filter((x) => x !== value)
    : [...list, value].sort();
}
export function BatchOptions({
  batch,
  change,
  count,
  total,
}: {
  batch: Batch;
  change: (b: Batch) => void;
  count: number;
  total: number;
}) {
  return (
    <div className="batchOptions">
      <strong>Analytical figures</strong>
      <p>
        One peak map per analyte and year, or paired samples on the latest date
        per station.
      </p>
      {["Nitrate", "Chloride", "Both"].map((a) => (
        <label key={a}>
          <input
            type="checkbox"
            checked={batch.analytes.includes(a)}
            onChange={() =>
              change({ ...batch, analytes: toggle(batch.analytes, a) })
            }
          />
          {a === "Both" ? "Paired table" : a + " peak"}
        </label>
      ))}
      <div className="batchYears">
        <strong>Sampling years</strong>
        <button onClick={() => change({ ...batch, years: [] })}>Clear</button>
        <button onClick={() => change(example)}>Demo</button>
      </div>
      <div className="yearGrid">
        {Array.from({ length: 24 }, (_, i) => String(1994 + i)).map((y) => (
          <button
            key={y}
            aria-pressed={batch.years.includes(y)}
            onClick={() => change({ ...batch, years: toggle(batch.years, y) })}
          >
            {y}
          </button>
        ))}
      </div>
      <b>{total} sheets</b> · {count} areas × {batch.analytes.length} outputs ×{" "}
      {batch.years.length} years
    </div>
  );
}
export function Summary({
  rows,
  go,
  volume,
}: {
  rows: Audit[];
  go: (i: number) => void;
  volume: number;
}) {
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv(rows)], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "SiteLens-QA-" + volume + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return (
    <div role="region" className="qaPanel" aria-label="Production review">
      <div className="qaCounts">
        {["Pass", "Review", "Blocked", "Loading"].map((s) => (
          <b key={s} data-state={s}>
            {rows.filter((r) => status(r) === s).length} {s}
          </b>
        ))}
        <button
          disabled={!rows.length || rows.some((r) => r.loading)}
          onClick={download}
        >
          QA CSV
        </button>
      </div>
      <p>
        Choose a sheet to inspect it. Review flags allow export. Resolve
        blockers first. Non-detects count as reported results. Checks cover
        geometry, membership, units, 9 pt minimum text, numbering, imagery and
        attribution.
      </p>
      <div className="qaRows">
        {rows.map((r, i) => (
          <button key={i} onClick={() => go(i)}>
            <span data-state={status(r)}>{status(r)}</span>
            <strong>
              {r.number || "—"} · {r.area}
            </strong>
            <span>
              {r.content} · {r.period}
            </span>
            <span>
              {r.groups} groups {r.score && " · " + r.score + "/100"}
            </span>
            <span>
              {[...r.blocks, ...r.warnings].join(" / ") ||
                (r.loading ? "Waiting for imagery" : "Checks passed")}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
