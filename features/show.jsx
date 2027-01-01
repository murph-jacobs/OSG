import { Guide, DetailLabel } from "./Guide.jsx";
import React, { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import { Mixture } from "../pfas/Mixture.jsx";
import samples from "./examples.json";
import "./show.css";

const pages = {
  flight: [
    "Flight Studio",
    "flight-studio",
    "Follow a line of Cape Cod wells underground. Watch the sample card change as you move, then pause to compare two depths in the same well.",
    "Select Flight Studio, then Sample inspection.",
  ],
  mixture: [
    "PFAS Hazard Index",
    "hazard-index",
    "How much do four PFAS contribute to one screening result? Switch between real groundwater samples to see when the laboratory limits leave the answer open.",
    "In the groundwater map, change Map meaning to Hazard Index.",
  ],
  curtain: [
    "3D chloride curtain",
    "chloride-curtain",
    "Where do measurements end and estimates begin? Switch the experimental curtain on and off along the same 800 m route beneath Cape Cod.",
    "Select Flight Studio, then 3D chloride curtain.",
  ],
};
const root = document.getElementById("root"),
  id = root.dataset.feature;
const [title, slug, intro, tip] = pages[id];
const media = import.meta.env.BASE_URL + "showcase/";
function Switch({ labels, value, set, label }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {labels.map((l, i) => (
        <button key={l} aria-pressed={value === i} onClick={() => set(i)}>
          {l}
        </button>
      ))}
    </div>
  );
}
function Zoom({ src, alt }) {
  const ref = useRef();
  return (
    <>
      <button
        className="picture"
        onClick={() => ref.current.showModal()}
        aria-label={"Enlarge " + alt}
      >
        <img src={media + src} alt={alt} />
        <DetailLabel />
      </button>
      <dialog ref={ref} aria-label={alt} onClick={() => ref.current.close()}>
        <button autoFocus>Close ×</button>
        <div
          className="pan"
          tabIndex={0}
          role="region"
          aria-label="Enlarged image, scroll to pan"
        >
          <img src={media + src} alt={alt} />
        </div>
      </dialog>
    </>
  );
}
function Flight() {
  const [depth, set] = useState(0);
  return (
    <>
      <section className="lead">
        <Intro />
        <figure>
          <Guide />
          <video
            controls
            playsInline
            preload="none"
            poster={media + "halos.webp"}
            src={media + "flight.mp4"}
            aria-label="Flight Studio walkthrough"
          >
            <track
              kind="captions"
              label="English"
              srcLang="en"
              src={media + "flight.vtt"}
            />
          </video>
          <figcaption>
            40 seconds · Chloride detections · 3× vertical scale
          </figcaption>
        </figure>
      </section>
      <section className="pair">
        <figure>
          <Zoom
            src="route.webp"
            alt="Chloride flight with a route map, vertical section and depth profile"
          />
        </figure>
        <div>
          <small>01 / Along the route</small>
          <h2>Track the white line.</h2>
          <p>
            The white cursor in the transect marks the camera. The gold target
            marks the featured sample, which can be ahead of you. Halos
            highlight detections. Their size has no physical meaning.
          </p>
        </div>
      </section>
      <section className="pair">
        <div>
          <small>02 / Pinned readings</small>
          <h2>One well, two depths.</h2>
          <p>
            At FSW 567, two samples collected on August 4, 2016 were just over
            three feet apart.
          </p>
          <Guide target=".switch button[aria-pressed=false]">Switch depths to compare chloride readings.</Guide>
          <Switch
            labels={["86.11–86.21 ft", "89.12–89.22 ft"]}
            value={depth}
            set={set}
            label="Depth below land"
          />
          <p className="reading" aria-live="polite">
            {depth ? "997" : "1,000"} <em>µmol/L</em>
          </p>
          <p>
            {depth
              ? "The deeper interval measured 3 µmol/L lower."
              : "The highlighted row locates this interval in the well profile."}
          </p>
        </div>
        <figure>
          <img
            className="profile"
            src={media + "profile" + (depth ? 200 : 130) + ".webp"}
            alt={
              "Pinned chloride card and depth profile for FSW 567 at " +
              (depth ? "89" : "86") +
              " feet"
            }
          />
        </figure>
      </section>
    </>
  );
}
function Hazard() {
  const [i, set] = useState(0);
  return (
    <>
      <section className="lead">
        <div>
          <Intro />
          <Guide target=".switch button[aria-pressed=false]">Choose a screening outcome to update the card.</Guide>
          <Switch
            label="Screening outcome"
            labels={["Above benchmark", "Below benchmark", "Unresolved limits"]}
            value={i}
            set={set}
          />
          <p aria-live="polite">
            {
              [
                "At MIW 340, PFHxS and PFNA each contribute about half of the detected total. The index exceeds 13 times the benchmark of 1.",
                "At FSW 722, even the upper bound is below 1, despite two nondetects.",
                "At MIW 346, two nondetects leave a range that crosses the benchmark of 1. The result is unresolved.",
              ][i]
            }
          </p>
        </div>
        <figure className="sample">
          <small>{samples[i].name}</small>
          <Mixture key={i} sample={samples[i]} />
        </figure>
      </section>
      <section className="pair">
        <div>
          <small>01 / Inside the index</small>
          <h2>Four contributions, one sum.</h2>
          <p>
            Divide each concentration by its reference value, then add the four
            ratios. The ring shows each compound’s share of the detected total.
          </p>
          <p>
            SiteLens uses a fixed EPA 2024 screening formula. This single-sample
            comparison does not determine compliance or individual health risk.
          </p>
        </div>
        <div className="panel">
          <small>Reference concentrations · ng/L</small>
          {["PFHxS", "PFNA", "HFPO-DA", "PFBS"].map((c, j) => (
            <div className="row" key={c}>
              <i
                style={{
                  background: ["#54e6cd", "#ffc16c", "#caadff", "#77bfff"][j],
                }}
              />
              {c}
              <b>{j === 3 ? "2,000" : "10"}</b>
            </div>
          ))}
        </div>
      </section>
      <section className="pair">
        <div className="panel">
          <small>MIW 346 · Index range</small>
          <div className="range">
            <b>1</b>
          </div>
          <div className="row">
            0.852<b>&lt; 1.1263425</b>
          </div>
        </div>
        <div>
          <small>02 / Reading the hatching</small>
          <h2>What if a result is below a limit?</h2>
          <p>
            For MIW 346, detections contribute 0.852. The two nondetects could
            push the sum above 1. The hatched band shows their possible
            contribution up to the reported limits.
          </p>
        </div>
      </section>
    </>
  );
}
function Curtain() {
  const [field, set] = useState(1);
  return (
    <>
      <section className="lead">
        <div>
          <Intro />
          <Guide target=".switch button[aria-pressed=false]">Switch the curtain on and off to compare estimates with samples.</Guide>
          <Switch
            labels={["Samples only", "With curtain"]}
            value={field}
            set={set}
            label="Chloride view"
          />
        </div>
        <figure>
          <Zoom
            src={field ? "field.webp" : "dots.webp"}
            alt={
              field
                ? "Experimental chloride section behind measured samples"
                : "Measured chloride detections along the route"
            }
          />
          <figcaption aria-live="polite">
            QW2016 · 3× vertical scale ·{" "}
            {field ? "Measured points and estimates" : "Measured points only"}
          </figcaption>
        </figure>
      </section>
      <section className="wide">
        <small>01 / The transect</small>
        <h2>Read the gaps between wells.</h2>
        <p>
          The dots show measurements. The colored background shows the same
          estimates as the curtain, viewed from the side. Blank areas lack
          enough nearby measurements to support an estimate.
        </p>
        <Zoom
          src="section.webp"
          alt="Chloride transect with measured dots, gaps and 500 and 1,000 µmol/L contours"
        />
      </section>
      <section className="pair">
        <div>
          <small>02 / The support rule</small>
          <h2>Why stop the color here?</h2>
          <p>
            Each estimate needs at least three nearby well groups, with
            measurements on both sides along the route. Depth differences count
            heavily. A gap leaves the chloride level unknown.
          </p>
          <p>
            This experimental slice applies only to the fixed 2016 demonstration
            route. It cannot tell us plume volume or groundwater flow direction.
          </p>
        </div>
        <div className="panel">
          <small>Maximum distance from a cell</small>
          {[
            ["Along the route", "100 m"],
            ["Horizontal distance", "150 m"],
            ["Elevation difference", "3 m"],
          ].map(([label, n]) => (
            <div className="row" key={label}>
              {label}
              <b>{n}</b>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
function Intro() {
  return (
    <div>
      <small>New feature &nbsp; / &nbsp; Cape Cod, MA</small>
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
  );
}
function Page() {
  return (
    <>
      <header>
        <a className="brand" href="../../">
          <img src="../../sitelens.svg" alt="" />
          Site<span>Lens</span>
        </a>
        <a href="../../#updates">← What’s new</a>
      </header>
      <main>
        {id === "flight" ? (
          <Flight />
        ) : id === "mixture" ? (
          <Hazard />
        ) : (
          <Curtain />
        )}
        <section className="try">
          <div>
            <h2>Try it in SiteLens</h2>
            <p>{tip}</p>
          </div>
          <div>
            <a
              className="cta"
              href={id === "mixture" ? "../../pfas/" : "../../app.html"}
            >
              Open {id === "mixture" ? "PFAS" : "nitrate / chloride"} →
            </a>
            <a href={"../../methods/#" + id}>View scientific methods ↗</a>
          </div>
        </section>
      </main>
      <footer>
        <small>Explore other features</small>
        {Object.values(pages)
          .filter(([, s]) => s !== slug)
          .map(([name, s]) => (
            <a key={s} href={"../" + s + "/"}>
              {name} →
            </a>
          ))}
      </footer>
    </>
  );
}
createRoot(root).render(<Page />);
