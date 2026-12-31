import "./science.css";
import { useState, useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FlaskConical,
  ArrowUpRight,
  X,
  Pin,
  TriangleAlert,
  Database,
  Calculator,
  Layers,
  ScanLine,
} from "lucide-react";
import survey from "./head1995.json";
import "./science.css";

type Entry = {
  title: string;
  kind: "Observed" | "Calculated" | "Modeled" | "Experimental";
  fact: string;
  caption: string;
  how: string;
  limit: string;
  chapter: string;
};
const topics = {
  map: {
    title: "What a dot represents",
    kind: "Calculated",
    fact: "Peak detection",
    caption: "µmol/L · Nitrate and chloride",
    how: "The map groups matching results at each coordinate. In a depth view, each interval gets its own peak. Check the date on the card before comparing two dots.",
    limit:
      "A peak can come from a different depth or date than the latest sample. A display color is not a regulatory finding.",
    chapter: "maps",
  },
  lab: {
    title: "Reading a lab result",
    kind: "Observed",
    fact: "< means below",
    caption: "Reported laboratory bound",
    how: "Keep the reported value, qualifier and reporting limit together. A nondetect has an upper bound. A missing result has no measurement.",
    limit:
      "An empty limit stays unknown. In PFAS, the reported bound may differ from RL/MQL. Lowercase u alone does not mean nondetect.",
    chapter: "qualifiers",
  },
  vertical: {
    title: "Depth or elevation?",
    kind: "Calculated",
    fact: "0.3048 m",
    caption: "One foot · before datum correction",
    how: "Depth starts at a local surface. Compare sites with a common elevation reference. SiteLens applies a location-specific VERTCON 3.0 shift to NGVD29 elevations for NAVD88 display.",
    limit:
      "Depth below a lakebed or riverbed needs a bed elevation. Vertical exaggeration changes apparent slopes.",
    chapter: "vertical",
  },
  water: {
    title: "Groundwater elevation",
    kind: "Modeled",
    fact: "9 wells",
    caption: "27 Sep 1995 · ft NGVD29",
    how: "Eight triangles join qualified head readings. The surface varies linearly across each face. Contours link equal elevations on its edges.",
    limit:
      "Three triangles with edges over 500 m are omitted. This historical survey stays fixed when chemistry filters change. It cannot establish current flow.",
    chapter: "water",
  },
  plume: {
    title: "Quick Plume",
    kind: "Modeled",
    fact: "3–12 neighbors",
    caption: "Inverse distance weighting",
    how: "Use the peak detection at each qualifying coordinate in one year and depth band. Weight nearby peaks more strongly. Predictions stop outside the input hull or where too few neighbors qualify.",
    limit:
      "The edge marks spatial support. Peaks can mix dates and depths. Excluding locations with only nondetects can bias estimates high.",
    chapter: "plume",
  },
  trends: {
    title: "Trend screening",
    kind: "Calculated",
    fact: "8 dates",
    caption: "Minimum span · 730 days",
    how: "Mann–Kendall compares daily medians through time. Sen’s slope describes annual change. Adjusted p ≤ 0.05 flags a direction across the tested network.",
    limit:
      "Eligible histories with nondetects are indeterminate. Testing uses full histories in the vertical band. No significant trend does not establish stability.",
    chapter: "trends",
  },
  concentration: {
    title: "Compound concentration",
    kind: "Calculated",
    fact: "Peak detection",
    caption: "ng/L · One PFAS compound",
    how: "The location symbol summarizes the selected compound in matching records. Depth views separate measured depths. Inspect a sample for the exact date and laboratory flags.",
    limit:
      "Concentration bands are visual categories. Tap water screening does not apply to lake or river samples in this workspace.",
    chapter: "maps",
  },
  screen: {
    title: "Tap water screening",
    kind: "Calculated",
    fact: "13 in library",
    caption: "EPA regional screening levels · Nov 2024",
    how: "Compare each eligible detection with its level before rounding. A grouped symbol prioritizes above, then unresolved, at or below, then no comparison. Magnitude uses the largest detected ratio.",
    limit:
      "A nondetect above the level leaves the comparison unresolved. The ratio does not measure health risk. Confirm current criteria and exposure pathway.",
    chapter: "screen",
  },
  mixture: {
    title: "PFAS Hazard Index",
    kind: "Calculated",
    fact: "4 compounds",
    caption: "EPA 2024 screen · benchmark 1",
    how: "Sum each detected concentration divided by its reference value. Add reported nondetect bounds for an exclusive upper limit. A range crossing 1 is unresolved.",
    limit:
      "One groundwater sample only. Missing components make the index unavailable. This historical screen cannot determine compliance. Check current rules.",
    chapter: "mixture",
  },
  reports: {
    title: "What the report counts",
    kind: "Calculated",
    fact: "Two denominators",
    caption: "Samples and coordinates",
    how: "Detection frequency counts detections over detections plus reported nondetects. The area matrix counts eligible coordinates. A figure may show just one selected event.",
    limit:
      "A coordinate with only unresolved results drops out of the area comparison. Check the QA export before interpreting differences.",
    chapter: "reports",
  },
  flight: {
    title: "Following the flight",
    kind: "Observed",
    fact: "±25 m",
    caption: "Lateral card corridor",
    how: "The gold marker identifies the featured observation. The white transect cursor tracks the camera. The distance ahead explains why they can differ. Check station and offset together.",
    limit:
      "The route is a viewing path. The vertical guides and detection halos have no interpreted geological or plume extent.",
    chapter: "flight",
  },
  nitrate: {
    title: "Why no nitrate curtain?",
    kind: "Experimental",
    fact: "1 of 7",
    caption: "Supported highs recovered · ≥100 µmol/L",
    how: "For the QW2016 demo, we withheld whole groups of nearby wells. Only 109 of 268 intervals could be predicted. Six of seven testable highs were missed.",
    limit:
      "Another 11 highs lost support. The flight shows measured nitrate only. The test threshold is a display choice.",
    chapter: "misses",
  },
  curtain: {
    title: "Chloride interpolation",
    kind: "Experimental",
    fact: "3–4 groups",
    caption: "QW2016 · log-weighted estimates",
    how: "The section and 3D curtain share a grid. Use one nearby interval per group within 100 m along the route, 150 m horizontally and 3 m vertically. Require contributors on both sides.",
    limit:
      "Blank cells lack support. Adjacent-pair testing missed 6 of 13 supported highs at ≥500 µmol/L. This section has no interpreted thickness.",
    chapter: "curtain",
  },
} satisfies Record<string, Entry>;
type Topic = keyof typeof topics;
type Props = {
  topic: Topic;
  context?: string;
  pfas?: boolean;
  label?: string;
  flight?: boolean;
};
const symbols = {
  Observed: Database,
  Calculated: Calculator,
  Modeled: Layers,
  Experimental: ScanLine,
};
function Graphic({ topic }: { topic: Topic }) {
  if (topic === "water") {
    const x = survey.wells.map((w) => w.meters[0]),
      y = survey.wells.map((w) => w.meters[1]);
    const coords = x.map((v, i) => [
      20 + (v - Math.min(...x)) * 0.085,
      6 + (Math.max(...y) - y[i]) * 0.085,
    ]);
    return (
      <svg viewBox="0 0 90 94" aria-hidden>
        {survey.triangles.map((t, i) => {
          const ok = t.every(
            (v, j) =>
              Math.hypot(x[v] - x[t[(j + 1) % 3]], y[v] - y[t[(j + 1) % 3]]) <=
              500,
          );
          return (
            <polygon
              key={i}
              points={t.map((k) => coords[k]).join(" ")}
              stroke={ok ? "#63efdb" : "#9eb3bb"}
              strokeDasharray={ok ? "" : "3 3"}
              fill={ok ? "#158a88" : "none"}
            />
          );
        })}
        {coords.map(([a, b], i) => (
          <circle key={i} cx={a} cy={b} r="2.7" fill="white" stroke="#06545a" />
        ))}
      </svg>
    );
  }
  if (topic === "mixture")
    return (
      <svg viewBox="0 0 90 90" aria-hidden>
        {["#61f4d0", "#ffc765", "#c9adff", "#73cfff"].map((color, i) => (
          <circle
            key={i}
            cx="45"
            cy="45"
            r="34"
            fill="none"
            strokeWidth="8"
            stroke={color}
            strokeDasharray="49 165"
            transform={`rotate(${i * 90 - 90} 45 45)`}
          />
        ))}
        <text
          x="45"
          y="52"
          fill="white"
          fontSize="21"
          textAnchor="middle"
          fontWeight="700"
        >
          Σ
        </text>
      </svg>
    );
  return (
    <svg viewBox="0 0 94 86" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M1 ${14 + i * 17}q25 -15 48 0t46 0`}
          stroke="#5cb8bf"
          fill="none"
          opacity=".45"
        />
      ))}
      {[4, 2, 5, 3, 4].map((n, i) => (
        <g transform={`translate(${10 + 18 * i} ${8 + i * 3})`} key={i}>
          <path d="M0 0V63" stroke="#b3d3df" />
          {Array.from({ length: n }, (_, j) => (
            <circle
              key={j}
              cy={j * 12 + 8}
              r={j === 1 ? 4 : 3}
              fill={j === 1 ? "#ffcd72" : "#65f4da"}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
export function Science({
  topic,
  context,
  pfas = false,
  label = "Methods",
  flight = false,
}: Props) {
  const id = useId(),
    trigger = useRef<HTMLButtonElement>(null),
    card = useRef<HTMLDivElement>(null);
  const [state, set] = useState<"hover" | "pinned" | null>(null),
    [choice, choose] = useState<Topic>();
  const timer = useRef<number>(0);
  const clear = () => window.clearTimeout(timer.current);
  function close() {
    clear();
    set(null);
    choose(undefined);
  }
  function pin() {
    clear();
    set("pinned");
  }
  function leave() {
    clear();
    if (state === "hover") timer.current = window.setTimeout(close, 240);
  }
  const key = choice ?? topic,
    entry = topics[key],
    Icon = symbols[entry.kind];
  const menu: Topic[] = flight
    ? [
        "flight",
        ...(topic === "curtain" || topic === "nitrate" ? [topic] : []),
        "lab",
        "vertical",
      ]
    : pfas
      ? [
          "lab",
          "vertical",
          ...(topic === "concentration"
            ? []
            : (["screen", "mixture"] as Topic[])),
          "reports",
        ]
      : ["map", "lab", "vertical", "water", "plume", "trends"];
  useLayoutEffect(() => clear, []);
  useLayoutEffect(() => {
    if (!state) return;
    const root = trigger.current!,
      el = card.current!;
    function place() {
      const r = root.getBoundingClientRect(),
        w = el.offsetWidth,
        h = el.offsetHeight;
      // Dock beside narrow sidebars so the source button and rail stay reachable.
      if (
        label !== "Methods" &&
        (r.right + w + 20 <= innerWidth || r.left >= w + 20)
      ) {
        el.style.left =
          (r.left >= w + 20 ? r.left - w - 10 : r.right + 10) + "px";
        el.style.top =
          Math.max(10, Math.min(r.top - 30, innerHeight - h - 10)) + "px";
        return;
      }
      const left = Math.min(
        innerWidth - w - 10,
        Math.max(10, r.left + (r.width - w) / 2),
      );
      const top =
        r.bottom + 10 + h <= innerHeight - 10
          ? r.bottom + 10
          : r.top >= h + 20
            ? r.top - h - 10
            : Math.max(10, (innerHeight - h) / 2);
      el.style.left = left + "px";
      el.style.top = top + "px";
    }
    function outside(e: Event) {
      if (!root.contains(e.target as Node) && !el.contains(e.target as Node))
        close();
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
        if (state === "pinned") root.focus();
      }
    }
    const observer = new ResizeObserver(place);
    observer.observe(el);
    place();
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    window.addEventListener("keydown", esc, true);
    window.addEventListener("resize", place);
    const scroll = (e: Event) => {
      if (!el.contains(e.target as Node)) place();
    };
    document.addEventListener("scroll", scroll, true);
    return () => {
      observer.disconnect();
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
      window.removeEventListener("keydown", esc, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", scroll, true);
    };
  }, [state, key, context, label]);
  const extra = key === "mixture" ? ["PFHxS", "PFNA", "HFPO-DA", "PFBS"] : null;
  return (
    <>
      <button
        ref={trigger}
        className="smTrigger"
        type="button"
        aria-expanded={!!state}
        aria-haspopup="dialog"
        aria-controls={state ? id : undefined}
        aria-label={label === "Methods" ? "Scientific methods" : label}
        onPointerEnter={clear}
        onPointerMove={(e) => {
          clear();
          if (
            e.pointerType === "mouse" &&
            !state &&
            !document.querySelector('.smPopup[data-pinned="true"]')
          )
            timer.current = window.setTimeout(() => set("hover"), 220);
        }}
        onPointerLeave={leave}
        onClick={(e) => {
          if (state === "pinned") {
            close();
            return;
          }
          pin();
          if (!e.detail)
            requestAnimationFrame(() =>
              card.current?.querySelector("button")?.focus(),
            );
        }}
      >
        <FlaskConical size={16} />
        <span>{label}</span>
      </button>
      {state &&
        createPortal(
          <div
            role="dialog"
            aria-label="Scientific method"
            className="smPopup"
            data-pinned={state === "pinned"}
            onClick={(e) => {
              if (
                e.target === e.currentTarget ||
                !(e.target as HTMLElement).closest("button,a")
              )
                pin();
            }}
            ref={card}
            id={id}
            onPointerEnter={clear}
            onPointerLeave={leave}
            onFocus={pin}
          >
            <div className="smHero">
              <div className="smType">
                <Icon size={16} />
                {entry.kind}
                <div className="smSpace" />
                <Pin size={13} />
                {state === "hover" ? "Click to pin" : "Pinned"}
                <button
                  type="button"
                  aria-label="Close method"
                  onClick={() => {
                    close();
                    trigger.current?.focus();
                  }}
                >
                  <X size={17} />
                </button>
              </div>
              <div className="smFeature">
                <div>
                  {entry.title}
                  <div className="smFact">{entry.fact}</div>
                  <div className="smCaption">{entry.caption}</div>
                </div>
                <Graphic topic={key} />
              </div>
            </div>
            <div className="smBody">
              {key === topic && context && (
                <div className="smContext">{context}</div>
              )}
              {extra && (
                <div className="smTerms">
                  {extra.map((c, i) => (
                    <div key={c}>
                      {c}
                      <div>{i === 3 ? "2,000" : "10"}</div>
                    </div>
                  ))}
                </div>
              )}
              {extra && (
                <div className="smUnits">Reference concentrations · ng/L</div>
              )}
              <div>{entry.how}</div>
              {key === "water" && (
                <details className="smWells">
                  <summary>Contributing wells · ft NGVD29</summary>
                  {survey.wells.map((w) => (
                    <div key={w.id}>
                      <span>{w.name}</span>
                      <span>{w.head.toFixed(2)}</span>
                    </div>
                  ))}
                </details>
              )}
              <div className="smLimit">
                <TriangleAlert size={16} />
                {entry.limit}
              </div>
              <a
                href={import.meta.env.BASE_URL + "methods/#" + entry.chapter}
                target="_blank"
                rel="noopener"
              >
                View method &amp; evidence <ArrowUpRight size={16} />
              </a>
              <select
                aria-label="Explore methods"
                value={key}
                onChange={(e) => {
                  pin();
                  choose(e.target.value as Topic);
                }}
              >
                {[...new Set([topic, ...menu])].map((k) => (
                  <option key={k} value={k}>
                    {topics[k].title}
                  </option>
                ))}
              </select>
            </div>
          </div>,
          trigger.current?.closest("dialog") ?? document.body,
        )}
    </>
  );
}
