import { DetailLabel } from "../features/Guide.jsx";
import React, { useRef } from "react";
import "@fontsource-variable/inter";
import "../features/show.css";
import "./layout.css";

const routes = [
  ["Explore", "../explore/"],
  ["Analyze", "../analyze/"],
  ["Deliver", "../deliver/"],
];
export function Layout({ active, children }) {
  return (
    <>
      <header>
        <a className="brand" href="../../">
          <img src="../../sitelens.svg" alt="" />
          Site<span>Lens</span>
        </a>
        <a href="../../#capabilities">← Capabilities</a>
      </header>
      <nav aria-label="Capabilities">
        {routes.map(([label, url]) => (
          <a
            key={label}
            aria-current={label === active ? "page" : undefined}
            href={url}
          >
            {label}
            {url.startsWith("../../") ? " →" : ""}
          </a>
        ))}
      </nav>
      <main>{children}</main>
      <footer>
        <small>Continue exploring</small>
        {active === "Analyze" ? (
          <a href="../../features/hazard-index/">PFAS Hazard Index →</a>
        ) : (
          <a href="../../features/flight-studio/">Flight Studio →</a>
        )}
        <a href="../../features/chloride-curtain/">3D chloride curtain →</a>
        <a href="../../docs/">User guide →</a>
      </footer>
    </>
  );
}
export function Detail({ src, alt }) {
  const dialog = useRef();
  return (
    <>
      <button
        className="picture"
        aria-label={"Enlarge " + alt}
        onClick={() => dialog.current.showModal()}
      >
        <img src={src} alt={alt} />
        <DetailLabel />
      </button>
      <dialog aria-label={alt} ref={dialog}>
        <button autoFocus onClick={() => dialog.current.close()}>
          Close ×
        </button>
        <div
          className="pan"
          role="region"
          aria-label="Enlarged image, scroll to pan"
          tabIndex={0}
        >
          <img src={src} alt={alt} />
        </div>
      </dialog>
    </>
  );
}
