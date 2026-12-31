import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FlaskConical } from "lucide-react";
import "./chemistryCard.css";

type Reading = {
  reported: string;
  sampled: string;
  concentration: number | null;
  qualifier: string | null;
  reporting_limit: number | null;
};
type Data = {
  name: string;
  kind: string;
  title: string;
  interval?: string;
  rows: Reading[];
  water?: { measured: string; elevation_ft_ngvd29: number };
  color: (v: number) => string;
};
type Hit = { data: Data; x: number; y: number };
export type CardController = { current: ((hit: Hit | null) => void) | null };
export type CardHover = (
  e?: { clientX: number; clientY: number },
  id?: string,
  d?: string,
) => void;

export function ChemistryCard({
  data,
  preview = false,
}: {
  data: Data;
  preview?: boolean;
}) {
  const { name, title, kind, interval, water, color } = data;
  const rows = [...data.rows].sort((a, b) =>
    b.sampled.localeCompare(a.sampled),
  );
  const detections = rows.filter((r) => r.concentration !== null);
  const peak = detections.reduce<Reading | undefined>(
    (best, r) => (!best || r.concentration! > best.concentration! ? r : best),
    undefined,
  );
  const latest = rows[0],
    main = peak ?? latest;
  const count = rows.length;
  const depth = interval?.split("/").slice(1).join("–");
  const tint = color(peak?.concentration ?? (count ? -1 : -2));
  const bounds = [
    ...new Set(
      rows.filter((r) => r.concentration === null).map((r) => r.reported),
    ),
  ];
  return (
    <div
      className={"ncCard" + (preview ? " ncDark" : "")}
      data-interval={interval ?? ""}
    >
      <div className="ncTop">
        <div className="ncHead">
          <FlaskConical size={15} />
          {title}
          <span>µmol/L</span>
        </div>
        {preview && <div className="ncName">{name}</div>}
        <div className="ncMeta">
          {kind}
          {depth && " · " + depth + " ft below land"}
        </div>
        <div className="ncHero">
          <div>
            <div className="ncLabel">
              <i style={{ background: tint }} />
              {peak
                ? "Peak detection"
                : latest
                  ? "Latest nondetect"
                  : "No matching result"}
            </div>
            <div className="ncValue">{main?.reported ?? "—"}</div>
            {main?.sampled}
          </div>
          <div
            className="ncRing"
            style={{
              background:
                "conic-gradient(#54e6cd " +
                (count ? (100 * detections.length) / count : 0) +
                "%,#416172 0)",
            }}
          >
            <span>
              {detections.length}/{count}
              <small>detected</small>
            </span>
          </div>
        </div>
      </div>
      <div className="ncBody">
        {count > 0 && (
          <>
            <div className="ncLine ncTitles">
              <span>Recent samples</span>
              <span>µmol/L</span>
            </div>
            {rows.slice(0, 4).map((r, i) => (
              <div key={i} className="ncLine">
                <span>{r.sampled}</span>
                <span className="ncTrack" aria-hidden="true">
                  {r.concentration !== null && (
                    <i
                      style={{
                        width:
                          (peak?.concentration
                            ? (100 * r.concentration) / peak.concentration
                            : 0) + "%",
                        background: preview ? "#54e6cd" : "#00877c",
                      }}
                    />
                  )}
                </span>
                <span>{r.reported}</span>
              </div>
            ))}
            <div className="ncNote">
              Bars compare detections with the filtered peak.
              {bounds.length > 0 && " < marks a nondetect bound."}
            </div>
          </>
        )}
        {water && (
          <div className="ncWater">
            Water level · {water.elevation_ft_ngvd29} ft NGVD29 ·{" "}
            {water.measured}
          </div>
        )}
        {preview ? (
          <div className="ncAction">Select for interval details →</div>
        ) : (
          count > 0 && (
            <details>
              <summary>Limits &amp; sample history</summary>
              <div>
                {title} · {count} results · {count - detections.length}{" "}
                nondetects
              </div>
              <div>
                Reported values and laboratory reporting limits (RL) in µmol/L.
                A dash means unavailable.
              </div>
              <div className="ncHistory">
                <div className="ncLine ncTitles">
                  <span>Date</span>
                  <span>Result</span>
                  <span>Flag</span>
                  <span>RL</span>
                </div>
                {rows.map((r, i) => (
                  <div className="ncLine" key={i}>
                    <span>{r.sampled}</span>
                    <span>{r.reported}</span>
                    <span>{r.qualifier ?? "—"}</span>
                    <span>{r.reporting_limit ?? "—"}</span>
                  </div>
                ))}
              </div>
            </details>
          )
        )}
      </div>
    </div>
  );
}

export function ChemistryPreview({
  controller,
}: {
  controller: CardController;
}) {
  const [hit, set] = useState<Hit | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    controller.current = set;
    const clear = () => set(null);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") clear();
    };
    const events = ["pointerdown", "wheel", "scroll", "resize", "blur"];
    events.forEach((n) => window.addEventListener(n, clear, true));
    window.addEventListener("keydown", key);
    return () => {
      controller.current = null;
      events.forEach((n) => window.removeEventListener(n, clear, true));
      window.removeEventListener("keydown", key);
    };
  }, [controller]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !hit) return;
    const edge =
      document.querySelector("section.info")?.getBoundingClientRect().left ??
      innerWidth;
    const left =
      hit.x > el.offsetWidth + 24 &&
      hit.x + el.offsetWidth + 24 > Math.min(innerWidth, edge);
    el.style.left =
      Math.max(
        6,
        Math.min(
          innerWidth - el.offsetWidth - 6,
          left ? hit.x - el.offsetWidth - 18 : hit.x + 18,
        ),
      ) + "px";
    el.style.top =
      Math.max(
        6,
        Math.min(
          innerHeight - el.offsetHeight - 6,
          hit.y - el.offsetHeight * 0.46,
        ),
      ) + "px";
  }, [hit]);
  return hit
    ? createPortal(
        <div className="ncFloat" role="tooltip" ref={box}>
          <ChemistryCard data={hit.data} preview />
        </div>,
        document.body,
      )
    : null;
}
