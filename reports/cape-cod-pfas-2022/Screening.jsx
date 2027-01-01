import React, { useState } from "react";
import { ArrowRight, ChevronDown, Scale } from "lucide-react";
import sites from "virtual:cape-cod-pfas-2022";
import "./screening.css";

const rows = sites.flatMap((site) =>
  site.profile.map((row) => ({ ...row, site })),
);
const cases = rows.filter((r) => r.status === "unresolved");
const groups = [
  ["above", "Above 1"],
  ["at_or_below", "At or below 1"],
  ["unresolved", "Unresolved"],
];
const scale = (n) => (Number(n) / 1.5) * 100 + "%";
export default function Screening() {
  const [sample, setSample] = useState(cases[0]);
  const [range, setRange] = useState(true);
  const { site, depth, hi, id, time } = sample;
  const { lower, upper, components } = hi;
  const gap = Number((1 - Number(lower)).toFixed(2));
  return (
    <>
      <section id="screening" className="wrap hi">
        <div className="eyebrow">05 / Mixture screening</div>
        <h2>Why did six samples remain unresolved?</h2>
        <p>
          The Hazard Index (HI) combines four PFAS results from the same sample.
          For 65 of the 71 samples, the results showed whether the index
          exceeded the screening benchmark of 1. For the remaining six,{" "}
          <b>
            the undetected compounds could have contributed enough to push the
            index above 1.
          </b>
        </p>
        <div className="counts">
          {groups.map(([key, title]) => (
            <div key={key}>
              <strong>{rows.filter((r) => r.status === key).length}</strong>{" "}
              {title}
            </div>
          ))}
        </div>
        <p>
          Each of the six samples contained detectable PFHxS. The laboratory
          reported the other three compounds below specified limits. A result of
          “less than 2 ng/L,” for example, could mean zero or any concentration
          below 2 ng/L.
        </p>
        <div className="paper mixture">
          <div className="gauge">
            <div className="eyebrow">
              <Scale size={20} /> Figure 05 · Hazard Index
            </div>
            <label>
              Sample location and depth
              <select
                value={id}
                onChange={(e) => {
                  setSample(cases.find((r) => r.id === e.target.value));
                  setRange(true);
                }}
              >
                {cases.map((r) => (
                  <option value={r.id} key={r.id}>
                    MA-MIW {r.site.number} · {r.depth} ft
                  </option>
                ))}
              </select>
            </label>
            <div className="hiToggle">
              {["Detected only", "Full range"].map((t, i) => (
                <button
                  key={t}
                  aria-pressed={range === !!i}
                  onClick={() => setRange(!!i)}
                >
                  {t}
                </button>
              ))}
            </div>
            <div aria-live="polite" className="bounds">
              {range ? (
                <>
                  <strong>
                    {lower} ≤ HI &lt; {upper}
                  </strong>
                  Unresolved
                </>
              ) : (
                <>
                  <strong>{lower}</strong>Detected contribution only
                </>
              )}
            </div>
            <div className="hiAxis" aria-hidden="true">
              <div className="known" style={{ width: scale(lower) }} />
              <div
                className="unknown"
                style={{
                  left: scale(lower),
                  width: range ? scale(upper - lower) : 0,
                }}
              />
              <span className="threshold">1 · Benchmark</span>
              <b className="startPoint" style={{ left: scale(lower) }}>
                {lower}
              </b>
              {range && (
                <b className="endPoint" style={{ left: scale(upper) }}>
                  &lt;{upper}
                </b>
              )}
              <span className="zero">0</span>
              <span className="end">1.5</span>
            </div>
            <div className="hiKey">
              <span>● Detected</span>
              {range && <span>○ Upper bound excluded</span>}
            </div>
            <p>
              {range
                ? "The stripes show what the three non-detects could add. The range crosses 1, so either outcome is possible. The open circle marks a value the index cannot reach."
                : "Only the detected PFHxS contributes here. Stopping here would treat all three non-detects as zero."}
            </p>
          </div>
          <div className="meaning">
            <div className="eyebrow">
              MA-MIW {site.number} / September {site.day}
            </div>
            <h3>What would it take to cross 1?</h3>
            <p>
              At {depth} feet below land surface, the laboratory detected{" "}
              {components[0].value} ng/L of PFHxS. Dividing by its reference
              concentration of 10 ng/L gives <b>{lower}</b>.
            </p>
            <p>
              The other three compounds would have to add <b>more than {gap}</b>{" "}
              to exceed 1. Together they could add anywhere from zero to just
              under <b>{Number((upper - lower).toFixed(6))}</b>.
            </p>
            <p className="note">
              The available measurements support both outcomes. Lower laboratory
              limits could narrow the range.
            </p>
          </div>
        </div>
        <details className="calc paper">
          <summary>
            How the four results add up <ChevronDown />
          </summary>
          <p>
            Each concentration is divided by its reference concentration. Adding
            the four contributions gives a unitless index. PFOS and PFOA are
            assessed separately.
          </p>
          <div className="parts">
            {components.map((c) => (
              <div key={c.compound}>
                <b>{c.compound}</b>
                <span>
                  {c.remark}
                  {c.value} ÷ {c.hbwc.toLocaleString("en-US")}
                </span>
                <strong>
                  {c.remark}
                  {c.upper}
                </strong>
              </div>
            ))}
          </div>
          <p className="meta">
            Reported result ÷ reference concentration (both in ng/L) gives the
            contribution at right. The less-than sign carries through the
            calculation.
          </p>
          <p>
            <b>
              {lower} ≤ Hazard Index &lt; {upper}
            </b>
          </p>
          <p className="meta">
            USGS {id} · September {site.day}, 2022 · {time.slice(0, 2)}:
            {time.slice(2)} local · {site.lab}
          </p>
        </details>
        <p className="meta">
          Retrospective groundwater screening using the 2024 EPA reference
          concentrations. The benchmark applies here to the study comparison
          only. <a href="#sources">Methods and limitations</a>
        </p>
      </section>
      <section id="followup">
        <div className="wrap">
          <div className="eyebrow">06 / Conclusions and follow-up</div>
          <h2>Which depths would be most useful to revisit?</h2>
          <p>
            The three-day investigation showed how much a single sample can
            miss. The most useful follow-up depends on the question the next
            sampling round needs to answer.
          </p>
          <div className="nextGrid">
            {[
              [
                "Does the pattern persist?",
                "At 211 and 214, repeat sampling near 37 and 76 feet could test whether the higher PFOS concentration still changes sides with depth. One visit per location cannot establish a trend.",
                "profiles-37",
                "Compare profiles",
              ],
              [
                "How deep do detections extend?",
                "At 215, another round could revisit the two non-detects near 76 and 86 feet alongside the detections near 96 and 106 feet. The measurements leave the lower boundary uncertain.",
                "section-deep",
                "Revisit 215",
              ],
              [
                "Could the range narrow?",
                "Before another round, the project team could ask the laboratory which lower reporting limits are achievable and whether they would help resolve the six mixture comparisons.",
                "screening",
                "Inspect the range",
              ],
            ].map(([title, text, link, action]) => (
              <article key={link} className="paper">
                <h3>{title}</h3>
                <p>{text}</p>
                <a href={"#" + link}>
                  {action} <ArrowRight size={17} />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
