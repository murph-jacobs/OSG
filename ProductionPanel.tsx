import type { DisplayMode } from "./siteLibrary";
export function DisplayPicker({
  value,
  change,
}: {
  value: DisplayMode;
  change: (v: DisplayMode) => void;
}) {
  return (
    <select
      aria-label="Location display"
      value={value}
      onChange={(e) => change(e.target.value as DisplayMode)}
    >
      <option value="all">Show all locations</option>
      <option value="sampled">Sampled locations only</option>
      <option value="context">Context locations</option>
    </select>
  );
}
import type { Audit, Batch } from "./production";
import { csv, status, summarize } from "./production";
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
      <strong>Location display</strong>
      <DisplayPicker
        value={batch.display ?? "all"}
        change={(display) => change({ ...batch, display })}
      />
      <p>
        {batch.display === "context"
          ? "Gray symbols mark groups without results."
          : batch.display === "sampled"
            ? "Hide groups without results for the selected analyte and year."
            : "Keep tables even where results are unavailable."}{" "}
        Coverage uses all selected groups.
      </p>
      <label>
        <input
          type="checkbox"
          checked={!!batch.expectedAll}
          onChange={(e) => change({ ...batch, expectedAll: e.target.checked })}
        />
        Expect results for every selected group, analyte and year
      </label>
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
  const metrics = summarize(rows);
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
      {metrics.requested > 0 && (
        <div className="coverageCards">
          <div>
            <span>Analytical coverage</span>
            <strong>{metrics.coverage}%</strong>
            {metrics.reported} of {metrics.requested} results
          </div>
          <div>
            <span>Informational gaps</span>
            <strong>{metrics.gaps}</strong>Station and analyte combinations
          </div>
          <div>
            <span>Average layout score</span>
            <strong>{metrics.layout || "—"} / 100</strong>Analytical sheets only
          </div>
        </div>
      )}
      <p>
        Coverage counts reported results, including non-detects, for each
        requested station group and analyte per sheet.{" "}
        {rows.some((r) => r.expectedAll)
          ? "All selected results are expected."
          : "No sampling schedule assumed."}{" "}
        Empty analytical sheets require review. Select a row to inspect it.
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
              {r.slots
                ? r.slots - r.missing.length + " / " + r.slots + " results"
                : r.groups + " groups"}{" "}
              {r.score && " · " + r.score + "/100"}
            </span>
            <span>
              {[...r.blocks, ...r.warnings].join(" / ") ||
                (r.loading
                  ? "Waiting for imagery"
                  : r.info.length
                    ? ""
                    : "Checks passed")}{" "}
              {r.info.map((note) => (
                <small className="coverageNote" key={note}>
                  {note}
                </small>
              ))}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
