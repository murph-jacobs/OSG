import React from "react";
import "./analysisPages.css";

const format = (n) =>
  n === null ? "—" : n.toLocaleString("en-US", { maximumSignificantDigits: 4 });
const percent = (n) => (n === null ? "—" : (100 * n).toFixed(1) + "%");

function Frequency({ d }) {
  const sorted = [...d.stats].sort(
    (a, b) => (b.frequency ?? -1) - (a.frequency ?? -1) || b.tested - a.tested,
  );
  return (
    <div className="rsAnalysis">
      <p>
        How often did each compound appear in the groundwater samples? Each bar
        covers all {d.samples} selected samples.
      </p>
      <div className="rsLegend">
        <span>Detected</span>
        <span>Non-detect</span>
        <span>No usable result</span>
      </div>
      <div className="rsFrequency">
        <b>Compound</b>
        <b>Sample results</b>
        <b>Detected / tested</b>
        <b>Rate</b>
        {sorted.map((s) => (
          <React.Fragment key={s.name}>
            <strong>{s.name}</strong>
            <div className="rsSegments">
              {[s.detected, s.nd + s.unresolved, s.other].map((v, i) => (
                <i
                  key={i}
                  style={{ width: (100 * v) / d.samples + "%" }}
                  title={v + " samples"}
                />
              ))}
            </div>
            <span>
              {s.detected} / {s.tested}
            </span>
            <strong>{percent(s.frequency)}</strong>
          </React.Fragment>
        ))}
      </div>
      <blockquote>
        Detection rate includes all reported non-detects in the denominator,
        even when the reporting limit exceeded the EPA level. Missing or
        unusable results are excluded. A detection can be below the screening
        level.
      </blockquote>
    </div>
  );
}

function Magnitude({ d }) {
  const rows = [...d.stats].sort(
    (a, b) => (b.multiple ?? -1) - (a.multiple ?? -1),
  );
  const worst = rows[0];
  return (
    <div className="rsAnalysis">
      <p>
        Each multiple compares the highest detected concentration with the
        compound’s EPA tap water screening level. Concentrations are in ng/L.
      </p>
      <div className="rsPeak">
        {worst.multiple > 1 ? (
          <>
            <strong>{worst.name}</strong> had the largest peak relative to its
            screening level. The peak of {format(worst.peak)} ng/L was{" "}
            <strong>{format(worst.multiple)}×</strong> the level of{" "}
            {format(worst.limit)} ng/L.
          </>
        ) : worst.multiple === null ? (
          "No comparable detections were available."
        ) : (
          "No detected peak exceeded its EPA screening level."
        )}
      </div>
      <table>
        <thead>
          <tr>
            <th>Compound</th>
            <th>Detections</th>
            <th>Median</th>
            <th>Peak</th>
            <th>EPA level</th>
            <th>Peak / level</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.name}>
              <td>{s.name}</td>
              <td>{s.detected}</td>
              <td>{format(s.median)}</td>
              <td>{format(s.peak)}</td>
              <td>{format(s.limit)}</td>
              <td className={s.above ? "rsHigh" : ""}>
                {s.multiple === null ? "—" : format(s.multiple) + "×"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="rsExplain">
        Median and peak use detections only. A dash means no comparable
        detection. Shading marks peaks above the EPA level before rounding.
        Screening multiples do not measure health risk.
      </p>
    </div>
  );
}

function Matrix({ d, areas }) {
  const sorted = [...d.stats].sort((a, b) => b.sites - a.sites);
  return (
    <div className="rsAnalysis">
      <p>
        Each cell counts sampled locations with at least one detection above the
        compound’s EPA tap water screening level. The second number counts
        locations with at least one conclusive comparison for that compound.
      </p>
      <table className="rsMatrix">
        <thead>
          <tr>
            <th>Compound</th>
            {areas.map((a) => (
              <th key={a.areas[0].name}>
                {a.areas[0].name}
                <br />
                {a.groups.length} locations
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((s) => (
            <tr key={s.name}>
              <td>{s.name}</td>
              {areas.map((a) => {
                const row = a.stats.find((r) => r.name === s.name);
                const ratio = row.comparable ? row.sites / row.comparable : 0;
                return (
                  <td
                    key={a.areas[0].name}
                    style={{
                      background: !row.comparable
                        ? "#e8edf0"
                        : ratio >= 0.75
                          ? "#00665e"
                          : ratio >= 0.5
                            ? "#349589"
                            : ratio >= 0.25
                              ? "#91d4c8"
                              : ratio
                                ? "#d3eee9"
                                : "#f7fafb",
                      color: ratio >= 0.75 ? "white" : "#0b2836",
                    }}
                  >
                    {row.comparable ? row.sites + " / " + row.comparable : "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="rsExplain">
        Darker teal indicates a larger share of locations. A dash means no
        conclusive comparison. Locations with only missing results or
        non-detects whose limits exceeded the EPA level are excluded. Small
        denominators can make percentages misleading.
      </p>
    </div>
  );
}
export const analysisPages = {
  frequency: { title: "Detection frequency", component: Frequency },
  magnitude: { title: "Concentrations and EPA levels", component: Magnitude },
  matrix: { title: "Screening by area", component: Matrix },
};
