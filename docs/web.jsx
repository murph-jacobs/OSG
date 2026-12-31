import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  PanelLeft,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Download,
  Maximize2,
  Minus,
  Plus,
  X,
  PlayCircle,
  Lightbulb,
  ChevronRight,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./web.css";
import { topics, images } from "./topics";
const pdf = "https://murph-jacobs.github.io/OSG/SiteLens-Quick-Start.pdf";
const link = (topic, id = "") => "#" + topic.id + (id ? "/" + id : "");
const words = (s) =>
  s
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter(
      (w) =>
        w.length > 2 &&
        ![
          "how",
          "the",
          "why",
          "are",
          "can",
          "and",
          "what",
          "does",
          "for",
        ].includes(w),
    ) || [];
const index = topics.flatMap((t) =>
  t.steps.map((s) => ({
    t,
    s,
    terms: new Set(
      words(
        [
          t.name,
          s.title,
          s.html.replace(/<[^>]+>/g, " "),
          s.note,
          s.keywords,
        ].join(" "),
      ),
    ),
  })),
);
function Modal({ close, children, label }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      {children}
    </dialog>
  );
}
function Finder({ close }) {
  const [query, set] = useState("");
  const tokens = words(query);
  const results = index
    .map((r) => ({
      ...r,
      score:
        tokens.filter((w) => [...r.terms].some((x) => x.startsWith(w))).length *
          3 +
        tokens.filter((w) => words(r.s.title).some((x) => x.startsWith(w)))
          .length,
    }))
    .filter((r) => !query.trim() || r.score)
    .sort((a, b) => b.score - a.score);
  return (
    <Modal label="Search user guide" close={close}>
      <div className="finder">
        <div className="line">
          <Search />
          <input
            autoFocus
            type="search"
            aria-label="Search topics"
            placeholder="Search the user guide"
            value={query}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results.length) {
                location.hash = link(results[0].t, results[0].s.id);
                close();
              }
            }}
          />
          <button aria-label="Close search" onClick={close}>
            <X />
          </button>
        </div>
        <div className="results">
          {results.map(({ t, s }) => (
            <a key={s.id} href={link(t, s.id)} onClick={close}>
              <small>{t.name}</small>
              {s.title}
            </a>
          ))}
          {!results.length && (
            <p>No matches. Try “depth”, “filters” or “tables”.</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
function Picture({ pic, pins }) {
  return (
    <>
      <img
        draggable="false"
        src={pic.src}
        loading={pins === undefined ? "eager" : "lazy"}
        alt={pic.alt}
        width="1440"
        height="900"
      />
      {pins &&
        pic.pins.map((p) => (
          <span
            aria-hidden="true"
            key={p.label}
            style={{ left: p.x + "%", top: p.y + "%" }}
          >
            {p.label}
          </span>
        ))}
    </>
  );
}
function Viewer({ pic, close }) {
  const ref = useRef();
  const [zoom, set] = useState(1);
  function change(z) {
    const el = ref.current,
      x = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
      y = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    set(z);
    requestAnimationFrame(() =>
      el.scrollTo(
        x * el.scrollWidth - el.clientWidth / 2,
        y * el.scrollHeight - el.clientHeight / 2,
      ),
    );
  }
  return (
    <Modal label="Screenshot viewer" close={close}>
      <div className="viewer">
        <div className="line">
          <strong>{pic.alt}</strong>
          <button
            aria-label="Zoom out"
            disabled={zoom === 1}
            onClick={() => change(zoom / 2)}
          >
            <Minus />
          </button>
          <button onClick={() => change(1)}>Fit</button>
          <button
            aria-label="Zoom in"
            disabled={zoom === 8}
            onClick={() => change(zoom * 2)}
          >
            <Plus />
          </button>
          <button aria-label="Close screenshot" onClick={close}>
            <X />
          </button>
        </div>
        <div
          ref={ref}
          className="pan"
          tabIndex={0}
          onPointerDown={(e) => {
            const el = e.currentTarget;
            if (e.pointerType === "touch") return;
            el.setPointerCapture(e.pointerId);
            const x = e.clientX + el.scrollLeft,
              y = e.clientY + el.scrollTop;
            el.onpointermove = (m) => el.scrollTo(x - m.clientX, y - m.clientY);
            el.onlostpointercapture = () => (el.onpointermove = null);
          }}
        >
          <div style={{ width: "calc(min(95vw,128dvh) * " + zoom + ")" }}>
            <Picture pic={pic} />
          </div>
        </div>
      </div>
    </Modal>
  );
}
function Guide() {
  const [route, go] = useState(location.hash),
    [search, find] = useState(false),
    [pic, show] = useState(null),
    [active, mark] = useState(""),
    [menu, toggle] = useState(innerWidth > 960);
  const [slug, id] = route.slice(1).split("/");
  const topic = topics.find((t) => t.id === slug) || topics[0],
    pos = topics.indexOf(topic),
    quick = pos === 0;
  const closeMobile = () => {
    if (innerWidth <= 960) toggle(false);
  };
  useEffect(() => {
    const hash = () => {
      go(location.hash);
      closeMobile();
    };
    const keys = (e) => {
      if (e.key === "Escape") closeMobile();
      if (
        (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key === "k")) &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        find(true);
      }
    };
    const size = matchMedia("(min-width:961px)"),
      reset = () => toggle(size.matches);
    reset();
    size.addEventListener("change", reset);
    window.addEventListener("hashchange", hash);
    window.addEventListener("keydown", keys);
    return () => {
      size.removeEventListener("change", reset);
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    document.title = topic.name + " · SiteLens User Guide";
    const target = document.getElementById(id);
    if (target) target.scrollIntoView();
    else scrollTo(0, 0);
    function track() {
      const seen = topic.steps.filter(
        (s) => document.getElementById(s.id).getBoundingClientRect().top < 160,
      );
      mark(
        (scrollY + innerHeight >= document.documentElement.scrollHeight - 3
          ? topic.steps.at(-1)
          : seen.at(-1) || topic.steps[0]
        ).id,
      );
    }
    track();
    window.addEventListener("scroll", track);
    return () => window.removeEventListener("scroll", track);
  }, [route]);
  return (
    <>
      <header>
        <button
          aria-expanded={menu}
          aria-label="Toggle navigation"
          onClick={() => toggle(!menu)}
        >
          <PanelLeft />
        </button>
        <a className="brand" href="../">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M2 9 16 2l14 7-14 7zM2 16l14 7 14-7M2 23l14 7 14-7" />
          </svg>
          Site<span>Lens</span>
        </a>
        <span className="tag">User Guide</span>
        <button
          className="search"
          aria-label="Search documentation"
          onClick={() => find(true)}
        >
          <Search />
          <span>Search documentation</span>
          <kbd>/</kbd>
        </button>
        <a className="launch" href="../app.html" target="_blank">
          Launch app <ArrowUpRight />
        </a>
      </header>
      <div className={"layout " + (menu ? "open" : "")}>
        {menu && (
          <>
            <button
              className="shade"
              aria-label="Dismiss navigation"
              onClick={closeMobile}
            />
            <nav aria-label="Guide chapters">
              {topics.map((t, n) => (
                <div
                  key={t.id}
                  className={topics[n + 1]?.group === t.group ? "grouped" : ""}
                >
                  {topics[n - 1]?.group !== t.group && <small>{t.group}</small>}
                  <a
                    aria-current={t === topic ? "page" : undefined}
                    href={link(t)}
                    onClick={closeMobile}
                  >
                    <t.icon />
                    {t.name}
                  </a>
                </div>
              ))}
              <div className="resources">
                <small>Resources</small>
                <a href="../methods/"><ArrowUpRight />Scientific methods</a>
                <a href={pdf} download>
                  <Download />
                  Quick Start PDF
                </a>
                <a href="../lp/film.mp4?v=6.1" target="_blank">
                  <PlayCircle />
                  Watch demo
                </a>
              </div>
            </nav>
          </>
        )}
        <main>
          <div className="crumb">
            {topic.group}
            <ChevronRight />
            {topic.name}
          </div>
          <h1>{topic.title}</h1>
          <p className="lead">{topic.lead}</p>
          <div className="actions">
            <a
              className="primary"
              href={
                topic.workspace === "cape"
                  ? "../app.html"
                  : ["Figure Studio", "Report Studio"].includes(topic.group)
                    ? "../pfas/#report"
                    : "../pfas/"
              }
              target="_blank"
            >
              {topic.workspace === "cape"
                ? "Open Nitrate / Chloride"
                : topic.group === "Report Studio"
                  ? "Open Report Studio"
                  : topic.group === "Figure Studio"
                    ? "Open Reports"
                    : "Try the PFAS map"}{" "}
              <ArrowUpRight />
            </a>
            <a href={pdf} download>
              <Download />
              Quick Start PDF
            </a>
          </div>
          <details className="jump" key={route}>
            <summary>On this page</summary>
            {topic.steps.map((s) => (
              <a key={s.id} href={link(topic, s.id)}>
                {s.title}
              </a>
            ))}
          </details>
          {topic.steps.map((s, i) => (
            <section key={s.id} id={s.id}>
              <h2>
                {quick && <em>{i + 1}</em>}
                {s.title}
              </h2>
              <div
                dangerouslySetInnerHTML={{
                  __html: s.html.replaceAll(
                    "<a href=",
                    '<a target="_blank" rel="noopener" href=',
                  ),
                }}
              />
              {s.image != null && (
                <button
                  className="shot"
                  aria-label={"Enlarge " + images[s.image].alt}
                  onClick={() => show(images[s.image])}
                >
                  <Picture
                    pic={images[s.image]}
                    pins={quick || Boolean(topic.workspace)}
                  />
                  <b>
                    <Maximize2 />
                  </b>
                </button>
              )}
              {topic.workspace && s.image != null && (
                <div className="caption">
                  {images[s.image].pins.some((p) => p.text) ? (
                    <ol>
                      {images[s.image].pins.map((p) => (
                        <li key={p.label}>
                          <b>{p.label}</b> {p.text}
                        </li>
                      ))}
                    </ol>
                  ) : (
                    images[s.image].alt
                  )}
                </div>
              )}
              {s.note && (
                <aside>
                  <Lightbulb />
                  <div dangerouslySetInnerHTML={{ __html: s.note }} />
                </aside>
              )}
            </section>
          ))}
          <footer>
            {pos > 0 && (
              <a href={link(topics[pos - 1])}>
                <ArrowLeft /> {topics[pos - 1].name}
              </a>
            )}
            {pos < topics.length - 1 && (
              <a href={link(topics[pos + 1])}>
                {topics[pos + 1].name}
                <ArrowRight />
              </a>
            )}
          </footer>
          <p className="credits">
            USGS Cape Cod PFAS v2.0 · EPA screening levels · Esri World Imagery
            · USDA NAIP via USGS
          </p>
        </main>
        <div className="toc">
          <small>On this page</small>
          {topic.steps.map((s) => (
            <a
              key={s.id}
              aria-current={active === s.id ? "location" : undefined}
              href={link(topic, s.id)}
            >
              {s.title}
            </a>
          ))}
        </div>
      </div>
      {search && <Finder close={() => find(false)} />}
      {pic && <Viewer pic={pic} close={() => show(null)} />}
    </>
  );
}
createRoot(document.getElementById("guide")).render(<Guide />);
