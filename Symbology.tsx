import { useState } from "react";
import { ckmeans } from "simple-statistics";
const ramps: Record<string, string[]> = {
  OSG: ["#32d6cc", "#9ddb62", "#ffda47", "#ff913c", "#fa5262"],
  Viridis: ["#440154", "#414487", "#2a788e", "#22a884", "#7ad151", "#fde725"],
  Blues: ["#eff3ff", "#c6dbef", "#9ecae1", "#6baed6", "#3182bd", "#08519c"],
  Grayscale: ["#f7f7f7", "#d9d9d9", "#bdbdbd", "#969696", "#636363", "#252525"],
  "Amber to red": [
    "#ffffb2",
    "#fed976",
    "#feb24c",
    "#fd8d3c",
    "#f03b20",
    "#bd0026",
  ],
};
export const initialStyle = {
  method: "OSG breaks",
  mode: "Color",
  ramp: "OSG",
  classes: 5,
  custom: [50, 100, 250, 500],
  threshold: 500,
  size: 100,
  opacity: 100,
  stroke: 1.2,
  outline: "#ffffff",
  reverse: false,
  overrides: {} as Record<number, string>,
};
export type Style = typeof initialStyle;
export function classify(peaks: number[], s: Style) {
  const values = peaks.filter((v) => v >= 0).sort((a, b) => a - b);
  const lo = values[0],
    hi = values.at(-1)!,
    k = Math.min(s.classes, new Set(values).size);
  const screen = s.method === "Screening level";
  let cuts = initialStyle.custom;
  if (screen) cuts = [s.threshold];
  else if (s.method === "Custom") cuts = s.custom;
  else if (s.method !== "OSG breaks") {
    const steps = Array.from(
      { length: Math.max(0, k - 1) },
      (_, i) => (i + 1) / k,
    );
    cuts =
      k < 2
        ? []
        : s.method === "Natural breaks"
          ? ckmeans(values, k)
              .slice(1)
              .map((g) => g[0])
          : steps.map((f) => {
              if (s.method === "Quantile")
                return values[Math.floor(f * values.length)];
              const v =
                s.method === "Logarithmic"
                  ? Math.expm1(
                      Math.log1p(lo) + f * (Math.log1p(hi) - Math.log1p(lo)),
                    )
                  : lo + f * (hi - lo);
              return +v.toPrecision(4);
            });
    cuts = [...new Set(cuts)].filter((x) => x > lo && x <= hi);
  }
  const count = cuts.length + 1;
  const labels = screen
    ? ["≤ " + s.threshold, "> " + s.threshold]
    : cuts.length
      ? [
          ...cuts.map((v, i) => (i ? cuts[i - 1] + " – " : "") + "< " + v),
          "≥ " + cuts.at(-1),
        ]
      : ["Detected"];
  labels.push("Below limit only", "No result");
  const ramp = [...ramps[s.ramp]];
  if (s.ramp === "OSG" && count === 6) ramp.splice(1, 0, "#4dc88b");
  if (s.reverse) ramp.reverse();
  const colors = labels.map(
    (_, i) =>
      s.overrides[i] ??
      (i === count
        ? "#b19afb"
        : i > count
          ? "#aeb9c3"
          : s.mode === "Size"
            ? "#007f82"
            : ramp[
                Math.round((i * (ramp.length - 1)) / Math.max(1, count - 1))
              ]),
  );
  const index = (n: number) =>
    n === -2
      ? count + 1
      : n === -1
        ? count
        : screen
          ? Number(n > s.threshold)
          : cuts.filter((c) => n >= c).length;
  const factor = (i: number) =>
    s.mode === "Color"
      ? 1
      : i >= count
        ? 0.66
        : 0.6 + (1.2 * i) / Math.max(1, count - 1);
  const counts = labels.map(() => 0);
  peaks.forEach((v) => counts[index(v)]++);
  return {
    labels,
    colors,
    index,
    factor,
    counts,
    color: (v: number) => colors[index(v)],
  };
}
type Props = {
  style: Style;
  change: (v: Style) => void;
  intervals?: boolean;
  scale: ReturnType<typeof classify>;
  active: number | null;
  isolate: (v: number | null) => void;
  highlight: (v: number | null) => void;
};
export function Symbology({
  style: s,
  intervals,
  change,
  scale,
  active,
  isolate,
  highlight,
}: Props) {
  const [draft, input] = useState(s.custom.join(", "));
  const [limit, enter] = useState(String(s.threshold));
  const values = draft.split(",").map((v) => (v.trim() ? Number(v) : NaN));
  const manual = s.method === "Custom",
    screen = s.method === "Screening level";
  const valid = manual
    ? values.length <= 5 &&
      values.every((v, i) => isFinite(v) && v > 0 && (!i || v > values[i - 1]))
    : limit.trim() !== "" && isFinite(+limit) && +limit >= 0;
  function patch(v: Partial<Style>) {
    change({ ...s, ...v });
  }
  function select(
    label: string,
    key: "mode" | "method" | "ramp",
    options: string[],
  ) {
    return (
      <label>
        {label}
        <select
          value={s[key]}
          onChange={(e) => patch({ [key]: e.target.value, overrides: {} })}
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {o.replace("OSG", "SiteLens")}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <>
      <details className="sym">
        <summary>Symbology</summary>
        {select("Symbols", "mode", ["Color", "Size", "Color + size"])}
        {select("Classification", "method", [
          "OSG breaks",
          "Equal interval",
          "Quantile",
          "Natural breaks",
          "Logarithmic",
          "Custom",
          "Screening level",
        ])}
        {manual || screen ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (valid)
                patch(
                  manual
                    ? { custom: values, overrides: {} }
                    : { threshold: +limit },
                );
            }}
          >
            <label>
              {manual ? "Breaks · µmol/L" : "User criterion · µmol/L"}
              <input
                value={manual ? draft : limit}
                onChange={(e) =>
                  manual ? input(e.target.value) : enter(e.target.value)
                }
              />
            </label>
            <small>
              {manual
                ? "Enter 1–5 increasing positive values, separated by commas."
                : "Only detections above this value are flagged. No regulatory standard is assumed."}
            </small>
            <button disabled={!valid}>Apply</button>
          </form>
        ) : (
          s.method !== "OSG breaks" && (
            <label>
              Classes
              <select
                value={s.classes}
                onChange={(e) =>
                  patch({ classes: +e.target.value, overrides: {} })
                }
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )
        )}
        {s.mode !== "Size" && (
          <>
            {select("Palette", "ramp", Object.keys(ramps))}
            <label>
              <input
                type="checkbox"
                checked={s.reverse}
                onChange={(e) =>
                  patch({ reverse: e.target.checked, overrides: {} })
                }
              />{" "}
              Reverse palette
            </label>
          </>
        )}
        <div className="swatches">
          {scale.colors.map((c, i) => (
            <input
              type="color"
              key={i}
              aria-label={"Color for " + scale.labels[i]}
              title={scale.labels[i]}
              value={c}
              onChange={(e) =>
                patch({ overrides: { ...s.overrides, [i]: e.target.value } })
              }
            />
          ))}
        </div>
        <small>Customize each class above. Map styling</small>
        {(["size", "opacity", "stroke"] as const).map((key, i) => (
          <label key={key}>
            {["Size", "Opacity", "Outline"][i]} · {s[key]}
            {i === 2 ? " px" : "%"}
            <input
              type="range"
              min={[50, 15, 0][i]}
              max={[200, 100, 4][i]}
              step={[5, 5, 0.2][i]}
              value={s[key]}
              onChange={(e) => patch({ [key]: +e.target.value })}
            />
          </label>
        ))}
        <div className="row">
          <input
            type="color"
            aria-label="Outline color"
            value={s.outline}
            onChange={(e) => patch({ outline: e.target.value })}
          />
          <button
            onClick={() => {
              change(initialStyle);
              input(initialStyle.custom.join(", "));
              enter("500");
              isolate(null);
            }}
          >
            Reset style
          </button>
        </div>
      </details>
      <div className="legendHead">
        {intervals ? "3D intervals" : "Coordinates"} · click to isolate{" "}
        {active !== null && (
          <button onClick={() => isolate(null)}>Show all</button>
        )}
      </div>
      {scale.labels.map((label, i) => {
        const d = 11 * scale.factor(i);
        return (
          <button
            className="legend"
            key={i}
            disabled={!scale.counts[i] && active !== i}
            aria-pressed={active === i}
            onPointerEnter={() => highlight(i)}
            onPointerLeave={() => highlight(null)}
            onFocus={() => highlight(i)}
            onBlur={() => highlight(null)}
            onClick={() => {
              highlight(null);
              isolate(active === i ? null : i);
            }}
          >
            <i style={{ background: scale.colors[i], width: d, height: d }} />
            <span>{label}</span>
            <b>{scale.counts[i]}</b>
            <em
              style={{
                width:
                  (100 * scale.counts[i]) / Math.max(...scale.counts) + "%",
              }}
            />
          </button>
        );
      })}
    </>
  );
}
