import React from "react";
import "./briefing.css";

function Evidence() {
  return (
    <div className="biSource">
      AI-assisted draft · Prepared for all three AOCs · USGS v2.0 ·{" "}
      <a href="https://github.com/murph-jacobs/OSG/blob/15add27/PFAS_INVESTIGATION.md">
        Evidence and methods ↗
      </a>
    </div>
  );
}

function EastMap({ d }) {
  const sites = d.areas.find((a) => a.name.includes("East")).groups;
  const point = (id) => sites.find((g) => g.rows.some((s) => s.id === id));
  const low = point("413819070302501"),
    high = point("413817070302501");
  const x = (g) => 86 + (g.xy[0] - low.xy[0]) * 83000 * 1.45;
  const y = (g) => 38 - (g.xy[1] - low.xy[1]) * 111195 * 1.45;
  return (
    <svg
      className="plot"
      viewBox="0 0 220 190"
      role="img"
      aria-label="East detail, north up. Site B is 77 meters southeast of A. Grey dots mark other nearby locations."
    >
      <rect width="220" height="190" fill="#e7f2f1" />
      {sites.map((g) => (
        <circle key={g.key} cx={x(g)} cy={y(g)} r="3" fill="#839eaa" />
      ))}
      <line
        x1={x(low)}
        y1={y(low)}
        x2={x(high)}
        y2={y(high)}
        stroke="#154257"
        strokeDasharray="4 3"
      />
      {[low, high].map((g, i) => (
        <g key={g.key} transform={`translate(${x(g)} ${y(g)})`}>
          <circle r="13" fill="#0a4456" stroke="white" strokeWidth="2" />
          <text y="5" textAnchor="middle" fill="white" fontWeight="bold">
            {i ? "B" : "A"}
          </text>
        </g>
      ))}
      <g fill="#133a50" fontSize="13">
        <text x="110" y="96">
          77 m
        </text>
        <text x="178" y="23">
          N ↑
        </text>
        <path
          d="M12 169v5h72.5v-5"
          fill="none"
          stroke="#133a50"
          strokeWidth="2"
        />
        <text x="12" y="163">
          50 m
        </text>
      </g>
    </svg>
  );
}

export function FieldBrief({ d }) {
  return (
    <div className="bi">
      <div className="biTag">01　/　East · June 16, 2022</div>
      <div className="biLead">
        Two points on the map share a screening status. Their PFOS
        concentrations differ by 123×.
      </div>
      <div className="biPair">
        <EastMap d={d} />
        <div>
          <b>PFOS · ng/L</b>
          <div className="biValue">A　2.01</div>
          413819070302501 · 2:00 pm
          <div className="biValue">B　247</div>
          413817070302501 · 2:30 pm
        </div>
      </div>
      <p>
        Both samples exceeded the EPA tap water screening level of 0.2 ng/L.
        Crews sampled 40 cm below the waterbody bottom at both sites and used
        the same lab. Even with those similarities, this was the largest
        contrast in our nearest-neighbor search. Repeat the pair before drawing
        a boundary.
      </p>
      <div className="biTag">West · March 3, 2022</div>
      <div className="biLead">How reliable was the highest measurement?</div>
      <p>
        At site 413809070304701, PFOS reached <b>2,320 ng/L</b> at 30 cm below
        the waterbody bottom. A field duplicate measured 2,200 ng/L, a relative
        difference of 5.3%. That supports the magnitude on that day. The June
        visit used a different depth and lab, so persistence remains an open
        question.
      </p>
      <Evidence />
    </div>
  );
}

function Bars({ values }) {
  return (
    <div className="biBars">
      {values.map(([area, count, percent]) => (
        <div key={area}>
          <b>{area}</b>
          <span>{count}</span>
          <div>
            <div style={{ width: percent + "%" }} />
          </div>
          <strong>{percent}%</strong>
        </div>
      ))}
    </div>
  );
}

export function SamplingBrief() {
  return (
    <div className="bi">
      <div className="biTag">02　/　PFOS and PFOA · Paired exceedances</div>
      <div className="biLead">
        West leads by sample. Central edges ahead when each location counts
        equally.
      </div>
      <p>
        In 308 of 381 samples, both compounds exceeded their respective EPA
        screening levels. The remaining 73 had at least one unresolved result.
      </p>
      <b>Share of samples exceeding both levels</b>
      <Bars
        values={[
          ["West", "128 / 134", 95.5],
          ["Central", "103 / 136", 75.7],
          ["East", "77 / 111", 69.4],
        ]}
      />
      <b>Mean share within locations · equal weight per location</b>
      <Bars
        values={[
          ["West", "24 sites", 90.5],
          ["Central", "24 sites", 91.7],
          ["East", "23 sites", 71.3],
        ]}
      />
      <p>
        Sites with more visits or depths carry more weight in the first chart.
        Counting each site once narrows the gap to 1.3 percentage points. Both
        areas merit follow-up.
      </p>
      <div className="biTag">What to investigate next</div>
      <p>
        At 100 ft or deeper below land, both levels were exceeded in{" "}
        <b>11 of 12</b> West samples, compared with 7 of 32 in Central and 1 of
        17 in East. Compare similar intervals within each area before assuming
        concentrations fall with depth.
      </p>
      <p>
        All 83 resampled land intervals had only two dates and a change of lab.
        Repeat sampling with consistent methods before drawing trend
        conclusions.
      </p>
      <Evidence />
    </div>
  );
}
