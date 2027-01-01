import { Guide } from "../../features/Guide.jsx";
import { Legend } from "./Legend.jsx";
import React, { useState, useRef, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { Layout, Detail } from "../layout.jsx";
import "./deliver.css";
const gallery = "../../lp/gallery/",
  media = "../../deliver/";
function Film({ name, title }) {
  return (
    <figure>
      <Guide />
      <video
        controls
        playsInline
        muted
        preload="none"
        poster={media + name + ".webp"}
        src={media + name + ".mp4"}
        aria-label={title}
      />
      <figcaption>{title} · Silent walkthrough</figcaption>
    </figure>
  );
}
const initial = [
  [0.06, 0.02],
  [0.29, 0.54],
];
function Workbench() {
  const board = useRef(),
    card = useRef(),
    drag = useRef();
  const [points, change] = useState(initial),
    [size, resize] = useState([900, 500, 230, 300]);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() =>
      resize([
        board.current.clientWidth,
        board.current.clientHeight,
        card.current.offsetWidth,
        card.current.offsetHeight,
      ]),
    );
    observer.observe(board.current);
    observer.observe(card.current);
    return () => observer.disconnect();
  }, []);
  const [w, h, c, d] = size;
  const ranges = [
    [w - c - 16, h - d - 16, 8],
    [w - 44, h - 44, 22],
  ];
  const [[x, y], [u, v]] = points.map(([a, b], i) => [
    a * ranges[i][0] + ranges[i][2],
    b * ranges[i][1] + ranges[i][2],
  ]);
  function move(i, a, b) {
    const clamp = (n) => Math.min(1, Math.max(n, 0));
    change((prev) => prev.map((p, j) => (j === i ? [clamp(a), clamp(b)] : p)));
  }
  function handles(i) {
    const [a, b] = points[i];
    return {
      onPointerDown: (e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = [e.clientX, e.clientY, a, b];
      },
      onPointerMove: (e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId) || !drag.current)
          return;
        const [sx, sy, ox, oy] = drag.current;
        move(
          i,
          ox + (e.clientX - sx) / ranges[i][0],
          oy + (e.clientY - sy) / ranges[i][1],
        );
      },
      onKeyDown: (e) => {
        const delta = {
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
        }[e.key];
        if (delta) {
          e.preventDefault();
          move(i, a + delta[0] * 0.04, b + delta[1] * 0.04);
        }
      },
    };
  }
  return (
    <>
      <div className="sheet" ref={board}>
        <svg width="100%" height="100%" aria-hidden="true">
          {["#05212b", "white"].map((color, i) => (
            <polyline
              key={color}
              points={[
                [w / 2, h / 2],
                [u, v],
                [x + c / 2, y + d / 2],
              ].join(" ")}
              stroke={color}
              strokeWidth={i ? 2 : 5}
              fill="none"
            />
          ))}
        </svg>
        <b className="target">3</b>
        <button
          ref={card}
          {...handles(0)}
          className="resultCard"
          style={{ left: x, top: y }}
          aria-label="Move result table with arrow keys or drag"
        >
          <strong>⠿　3 · MIW 346-M01-01PT</strong>
          <span>12 Dec 2023 · 7.93 ft</span>
          <span>
            Compound <b>ng/L</b>
          </span>
          {[
            ["PFBA", "14.1"],
            ["PFBS", "6.59"],
            ["PFHxS", "74.4"],
            ["PFHxA", "53.9"],
            ["PFNA", "91.4"],
            ["PFOS", "454"],
            ["PFOA", "52.7"],
          ].map(([key, value], j) => (
            <span key={key} className={[2, 4, 5, 6].includes(j) ? "above" : ""}>
              {key}
              <b>{value}</b>
            </span>
          ))}
        </button>
        <button
          className="joint"
          style={{ left: u, top: v }}
          {...handles(1)}
          aria-label="Bend leader line with arrow keys or drag"
        >
          ✥
        </button>
      </div>
      <div className="switch">
        <button onClick={() => change(initial)}>Reset layout</button>
        <button
          onClick={() =>
            change([
              [0.96, 0.98],
              [0.71, 0.46],
            ])
          }
        >
          Move opposite
        </button>
      </div>
      <figcaption>
        Layout demo · Selected results · USGS Cape Cod PFAS v2.0 · USDA NAIP via
        USGS The National Map
      </figcaption>
    </>
  );
}
const stops = [
  [
    "Full sheet",
    1,
    50,
    50,
    "Twelve numbered tables surround the West reporting area. Follow each line to its sampling location.",
  ],
  [
    "Well cluster",
    3.6,
    49,
    57,
    "The leader lines spread out from closely spaced wells. Look for the yellow 3 near the top of this cluster.",
  ],
  [
    "Table 3",
    3.25,
    2,
    3,
    "At MIW 346, the laboratory reported PFOS at 454 ng/L. Gray shading marks results above the selected screening level.",
  ],
  [
    "Color legend",
    2.55,
    0,
    100,
    "Colors show PFNA concentrations. Gray table cells mark detections above screening levels. Tables 3 and 11 share a site ID but have different sampling dates and reported coordinates. Screening alone does not establish compliance.",
  ],
];
function Sheet() {
  const [i, set] = useState(location.hash === "#legend" ? 3 : 0),
    [label, zoom, x, y, caption] = stops[i];
  return (
    <section id="figure">
      <small>02 / Figure Studio · Export review</small>
      <h2>Follow a well to its results.</h2>
      <Guide target="#legend button:nth-child(2)">Zoom in on the sheet or open the color legend.</Guide>
      <div id="legend" className="switch">
        {stops.map(([name], j) => (
          <button key={name} aria-pressed={i === j} onClick={() => set(j)}>
            {name}
          </button>
        ))}
      </div>
      {i === 3 ? (
        <Legend />
      ) : (
        <div className="proofZoom">
          <img
            alt={"West analytical figure · " + label}
            src={gallery + "figure.jpg"}
            style={{
              transform: "scale(" + zoom + ")",
              transformOrigin: x + "% " + y + "%",
            }}
          />
        </div>
      )}
      <p aria-live="polite">{caption}</p>
      <a className="cta" href={gallery + "SiteLens-Figure.pdf"} download>
        Download figure PDF ↓
      </a>
    </section>
  );
}
const pages = [
  [
    3,
    "Summary",
    "Of 71 locations, 67 had at least one PFAS detection above a screening level. The draft covers 381 groundwater samples.",
  ],
  [
    7,
    "Map",
    "Locate the West, Central and East reporting areas before comparing the results.",
  ],
  [
    11,
    "Results",
    "Read the concentrations alongside their screening levels. Shading draws attention to exceedances.",
  ],
  [
    16,
    "Depth",
    "See how the West samples are distributed with depth. Red marks screening exceedances.",
  ],
  [
    21,
    "Figure",
    "Trace the numbered locations back to their analytical tables on the West map.",
  ],
];
function Report() {
  const [i, set] = useState(0),
    [page, name, description] = pages[i];
  return (
    <section id="report">
      <small>03 / Report Studio</small>
      <h2>Build a report across three areas.</h2>
      <div className="pair">
        <Film name="report" title="Report Studio · Draft to print" />
        <div>
          <p>
            Bring maps, results and depth profiles into one draft. Check the
            review flags and verify the AI-assisted narrative before sharing it.
          </p>
          <a className="cta" href="../../pfas/#report">
            Open Report Studio →
          </a>
        </div>
      </div>
      <Guide target="#report .switch button:nth-child(2)">Choose a report page, then enlarge it to read the details.</Guide>
      <div className="switch">
        {pages.map(([n, title], j) => (
          <button key={n} aria-pressed={i === j} onClick={() => set(j)}>
            {title}
          </button>
        ))}
      </div>
      <div className="pair">
        <figure className="pageView">
          <Detail
            key={page}
            src={gallery + "report-" + page + ".jpg"}
            alt={"Report page " + page + " · " + name}
          />
        </figure>
        <div aria-live="polite">
          <small>Page {page} / 23</small>
          <h2>{name}</h2>
          <p>{description}</p>
          <a href={gallery + "SiteLens-Report.pdf"} className="cta" download>
            Download report PDF ↓
          </a>
        </div>
      </div>
    </section>
  );
}
function Deliver() {
  React.useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <Layout active="Deliver">
      <section className="lead">
        <div>
          <small>Deliver / Figure Studio</small>
          <h1>
            From wells to <span>figures.</span>
          </h1>
          <p>
            Choose reporting areas and compounds. SiteLens places the results
            around each map and connects every table to its well.
          </p>
          <a className="cta" href="#layout">
            Try the layout tools ↓
          </a>
        </div>
        <Film
          name="figure"
          title="Figure Studio · Two areas, eight compounds"
        />
      </section>
      <section id="layout">
        <small>01 / Figure Studio · Layout</small>
        <h2>Move the table. Keep the connection.</h2>
        <p>
          The line stays anchored to the well. You can also move the table or handle with the arrow keys.
        </p>
        <Guide target=".joint">Drag the table or the teal handle to reshape the leader line.</Guide>
        <Workbench />
        <p>
          Gray cells mark detections above the November 2024 EPA tap water
          screening levels. Open the full sheet below to see all 13 compounds
          for this example.
        </p>
      </section>
      <Sheet />
      <Report />
    </Layout>
  );
}
createRoot(document.getElementById("root")).render(<Deliver />);
