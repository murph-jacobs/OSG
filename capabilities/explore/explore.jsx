import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Layout, Detail } from "../layout.jsx";
import rows from "./profile.json";
import "./explore.css";

const media = import.meta.env.BASE_URL + "explore/";
const views = [
  [
    "2D",
    "map",
    "Locate the sampling network on an aerial map of Cape Cod. Each point can represent several sampling depths.",
  ],
  [
    "Split",
    "split",
    "Select SDW 475 on the map. The linked 3D view highlights the same location and the inspector shows eight intervals.",
  ],
  [
    "3D",
    "depth",
    "Follow the highlighted interval underground. Each colored mark represents a sample at depth. Vertical exaggeration separates the intervals.",
  ],
];
function Selector({ items, index, set, label }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {items.map((item, i) => (
        <button key={item} aria-pressed={i === index} onClick={() => set(i)}>
          {item}
        </button>
      ))}
    </div>
  );
}
function Views() {
  const [i, set] = useState(1);
  return (
    <section className="pair views">
      <div>
        <small>01 / Linked views</small>
        <h2>From the map to the well.</h2>
        <Selector
          label="View examples"
          items={views.map((v) => v[0])}
          index={i}
          set={set}
        />
        <p aria-live="polite">{views[i][2]}</p>
      </div>
      <figure>
        <Detail
          src={media + views[i][1] + ".webp"}
          alt={views[i][0] + " view of the Cape Cod investigation"}
        />
        <figcaption>
          {i === 2 ? "3D sample view" : "Aerial imagery · Esri"} · USGS
          groundwater data
        </figcaption>
      </figure>
    </section>
  );
}
const number = (n) => n.toLocaleString("en-US");
const interval = (r) => r.top + "–" + r.bottom;
function Profile() {
  const [selected, set] = useState(4),
    [pinned, pin] = useState(5),
    [mode, switchMode] = useState(0);
  const chemical = ["nitrate", "chloride"][mode];
  const a = rows[selected],
    b = rows[pinned];
  function choose(i) {
    if (i === pinned) pin(selected);
    set(i);
  }
  return (
    <section id="profile">
      <small>02 / Sample inspector</small>
      <h2>Eight depths at SDW 475.</h2>
      <p>
        On December 5, 1995, the nitrate reading near 90 feet was more than ten
        times the reading in the next interval down. Select a row to inspect a
        sample or pin it to compare with another depth.
      </p>
      <Selector
        label="Compound"
        items={["Nitrate", "Chloride"]}
        index={mode}
        set={switchMode}
      />
      <div className="lab">
        <div
          className="chart"
          role="group"
          aria-label={chemical + " by sampling interval"}
        >
          <div className="axis">
            <span>Depth below land · ft</span>
            <span>µmol/L</span>
          </div>
          {rows.map((r, i) => (
            <button
              key={r.name}
              aria-pressed={selected === i}
              data-pin={pinned === i}
              onClick={() => choose(i)}
              aria-label={
                interval(r) +
                " ft, " +
                r[chemical] +
                " micromoles per liter" +
                (i === pinned ? ", pinned" : "")
              }
            >
              <span>{interval(r)}</span>
              <i>
                <u style={{ width: r[chemical] / 16 + "%" }} />
              </i>
              <b>{number(r[chemical])}</b>
            </button>
          ))}
          <div className="axis">
            <span>Shallow to deep</span>
            <span>Scale 0–1,600</span>
          </div>
        </div>
        <div className="results" aria-live="polite">
          {[a, b].map((r, j) => (
            <article key={j} className={j ? "fixed" : ""}>
              <div className="label">
                <small>
                  {j ? "Pinned" : "Selected"} · {chemical}
                </small>
                {!j && (
                  <button
                    onClick={() => {
                      pin(selected);
                      set(pinned);
                    }}
                  >
                    Pin this sample
                  </button>
                )}
              </div>
              <h3>{r.name}</h3>
              <div className="amount">
                {number(r[chemical])} <span>µmol/L</span>
              </div>
              <div>{interval(r)} ft below land</div>
              <div className="also">
                {mode ? "Nitrate" : "Chloride"} &nbsp;{" "}
                {number(mode ? r.nitrate : r.chloride)} µmol/L
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="delta" role="status">
        The selected {chemical} reading is{" "}
        <b>
          {number(Math.abs(a[chemical] - b[chemical]))} µmol/L{" "}
          {a[chemical] > b[chemical] ? "higher" : "lower"}
        </b>{" "}
        than the pinned reading.
      </div>
    </section>
  );
}
function Explore() {
  return (
    <Layout active="Explore">
      <section className="lead">
        <div>
          <small>Explore &nbsp; / &nbsp; Cape Cod, MA</small>
          <h1>
            One point.
            <br />
            <span>Eight depths.</span>
          </h1>
          <p>
            Follow a monitoring location below the surface and see how
            groundwater chemistry changes with depth.
          </p>
          <a className="cta" href="#profile">
            Compare samples ↓
          </a>
        </div>
        <figure>
          <video
            aria-label="Map to underground sample comparison at SDW 475"
            muted
            playsInline
            controls
            preload="none"
            poster={media + "poster.webp"}
            src={media + "explore.mp4"}
          />
          <figcaption>Silent tour · 37 seconds · Map to underground</figcaption>
        </figure>
      </section>
      <Views />
      <Profile />
      <section className="pair">
        <figure>
          <Detail
            src={media + "section.webp"}
            alt="Six locations in cross-section with two nitrate samples pinned at SDW 475"
          />
        </figure>
        <div>
          <small>03 / Cross-section</small>
          <h2>Where do the samples sit?</h2>
          <p>
            Trace a 270 m line across six monitoring locations. The two pinned
            cards show the original nitrate comparison at SDW 475. Here the
            vertical axis shows elevation relative to NGVD29, while the cards
            give depth below land.
          </p>
          <a className="more" href="../../features/flight-studio/">
            Follow a transect in Flight Studio →
          </a>
        </div>
      </section>
      <section className="try">
        <div>
          <h2>Try it in SiteLens</h2>
          <p>
            Choose Split, then search for 475-0090 to inspect the sample history.
          </p>
        </div>
        <a href="../../app.html" className="cta">
          Open nitrate / chloride →
        </a>
      </section>
    </Layout>
  );
}
createRoot(document.getElementById("root")).render(<Explore />);
