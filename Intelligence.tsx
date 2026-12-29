import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Play, Pause, X, ArrowRight } from "lucide-react";
import { Globe, type Screen } from "./Globe";
import { TrendChart } from "./TrendChart";
import { classes, trendInputs, type IntervalSymbols } from "./trendDisplay";
import type { Trend, Observation } from "./trends";
import "./intelligence.css";

type Site = {
  name: string;
  rows: (Observation & {
    analyte_id: string;
    upper_bound: number | null;
    reported: string;
    sample_id: string;
  })[];
};
const notes = [
  [
    "413808070322203/23.01/23.11",
    "A rise with a late reversal",
    "Nitrate climbed from 14.3 µmol/L in 1994 to a peak of 199 in 2012. By 2016 it was down to 31.7. The increasing trend describes the whole record. Extending that slope beyond the last sample would miss the late decline.",
  ],
  [
    "413808070322213/93.04/93.14",
    "Seventy feet deeper",
    "At the same mapped position, the deeper interval began at 207 µmol/L and finished at 34.2. The shallow and deep readings ended just 2.5 µmol/L apart, yet their long-term trends point in opposite directions.",
  ],
  [
    "413808070322204/28.00/28.10",
    "Between two signals",
    "Just five feet below the shallow interval, nitrate reached 82.9 µmol/L in 2013. The 17 dates do not establish a direction after network adjustment. A small change in depth changes the strength of the evidence.",
  ],
  [
    "413824070324202/12.37/12.47",
    "A shallow decline",
    "At this second location nitrate reached 630 µmol/L in 1998. The last sample measured 2.7 in 2016. Compare this with the deeper port at 77.55 feet before drawing a conclusion about the entire location.",
  ],
  [
    "413824070324213/77.55/77.65",
    "A different pattern at depth",
    "Here the deeper port shows an increase, reversing the depth pattern at the first location. The last two readings, 3.93 and 33.2 µmol/L, illustrate why a single sampling event can give a misleading impression.",
  ],
  [
    "413818070323706/109.34/111.31",
    "Where the test stops",
    "The early peak of 1,240 µmol/L and the final reading of 23.4 look strikingly different. But the June 1998 result was reported below 5. SiteLens leaves the trend indeterminate rather than assigning that sample an invented value.",
  ],
  [
    "413821070324512/34.77/34.87",
    "A short, steep decline",
    "Nitrate peaked at 1,780 µmol/L in December 1995 and ended at 34.7 in June 1999. This steep slope covers less than five years. It cannot tell us whether the decline persisted through 2017.",
  ],
  [
    "413818070323902/44.78/46.75",
    "An uneven ending",
    "After reaching 1,420 µmol/L, nitrate fell as low as 77.6. The last reading was back at 464. A decreasing long-term trend can coexist with a higher final measurement. More observations would be needed to establish a rebound.",
  ],
];
const tour = [
  [
    0,
    "One point, several histories",
    "A dot on the map can represent many sampling depths. Follow two ports at one coordinate from 1994 to 2016. The colors show full-history nitrate trends.",
  ],
  [
    0,
    "Below the surface",
    "The highlighted port sits just over 23 feet below land. Each symbol represents a sampled interval. The space between the symbols is unmeasured.",
  ],
  [0],
  [1],
  [3],
  [4],
  [5],
] as const;
export type Investigation = { id: string; analyte: string; tour?: boolean };
export function Launcher({
  selected,
  analyte,
  start,
  sites,
}: {
  selected?: Screen;
  analyte: string;
  start: (s: Investigation) => void;
  sites: Map<string, Site>;
}) {
  return (
    <div className="toolScroll intelLaunch">
      <button
        className="tourStart"
        onClick={() =>
          start({ id: notes[0][0], analyte: "nitrate", tour: true })
        }
      >
        <Play size={20} />
        Take me underground<small>7 chapters · Cape Cod nitrate</small>
      </button>
      {selected && (
        <>
          <h3>Selected interval</h3>
          <p>
            {sites.get(selected.site_id)?.name} · {selected.top_ft} ft
          </p>
          <button
            className="action"
            onClick={() => start({ id: selected.interval_id, analyte })}
          >
            Investigate this well
          </button>
        </>
      )}
      <h3>Featured nitrate briefings</h3>
      {notes.map(([id, title], i) => (
        <button
          className="feature"
          key={id}
          onClick={() => start({ id, analyte: "nitrate" })}
        >
          <span>0{i + 1}</span>
          <div>
            {title}
            <small>{sites.get(id.split("/")[0])?.name}</small>
          </div>
          <ArrowRight size={15} />
        </button>
      ))}
    </div>
  );
}
const noWater = new Map<string, number>();
const empty: [number, number][] = [];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function Intelligence({
  start,
  sites,
  screens,
  close,
}: {
  start: Investigation;
  sites: Map<string, Site>;
  screens: Screen[];
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    body = useRef<HTMLDivElement>(null),
    bookmark = useRef({});
  const [chapter, jump] = useState(start.tour ? 0 : -1),
    [current, select] = useState(start.id),
    [playing, play] = useState(!!start.tour && !reduced()),
    [ready, loaded] = useState(false);
  const [data, set] = useState<Trend[]>(),
    [error, fail] = useState(false);
  const analyte = start.analyte;
  const guided = chapter >= 0,
    stop = guided ? tour[chapter] : undefined;
  const id = stop ? notes[stop[0]][0] : current;
  const screen = screens.find((s) => s.interval_id === id)!;
  const site = sites.get(screen.site_id)!;
  const rows = site.rows
    .filter((r) => r.interval_id === id && r.analyte_id === analyte)
    .sort((a, b) => a.sampled.localeCompare(b.sampled));
  const detections = rows.filter((r) => r.concentration !== null);
  const peak = detections.reduce<(typeof rows)[number] | undefined>(
    (a, r) => (!a || r.concentration! > a.concentration! ? r : a),
    undefined,
  );
  const note =
    analyte === "nitrate" ? notes.find((n) => n[0] === id) : undefined;
  const trend = data?.find((t) => t.id === id);
  const [title, text] =
    stop && stop.length === 3
      ? [stop[1], stop[2]]
      : note
        ? note.slice(1)
        : [
            "Interval briefing",
            rows.length
              ? peak
                ? "The highest detection was " +
                  peak.reported +
                  " µmol/L on " +
                  peak.sampled +
                  ". The latest report was " +
                  rows.at(-1)!.reported +
                  " on " +
                  rows.at(-1)!.sampled +
                  "."
                : "All reported results were below their reporting limits."
              : "No results for this constituent at this interval.",
          ];
  useEffect(() => {
    dialog.current!.showModal();
    const w = new Worker(new URL("./trends.worker.ts", import.meta.url), {
      type: "module",
    });
    w.onmessage = (e) => set(e.data);
    w.onerror = () => fail(true);
    w.postMessage(trendInputs(screens, sites, analyte));
    return () => w.terminate();
  }, [analyte, screens, sites]);
  const model = useMemo(() => {
    const symbols: IntervalSymbols = new Map();
    const results = new Map<
      string,
      { name: string; color: string; value: number; factor: number }
    >();
    for (const s of screens)
      results.set(s.interval_id, {
        name: sites.get(s.site_id)!.name,
        value: 0,
        factor: 1,
        color: "#789",
      });
    for (const t of data ?? []) {
      const [label, symbol, color] = classes.find((c) => c[0] === t.status)!;
      symbols.set(t.id, { label, symbol, short: symbol, color });
    }
    return { symbols, results };
  }, [data, sites, screens]);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [chapter, id]);
  useEffect(() => {
    if (!playing || !ready || !guided) return;
    const timer = setTimeout(() => {
      if (chapter === tour.length - 1) play(false);
      else jump(chapter + 1);
    }, 16000);
    return () => clearTimeout(timer);
  }, [playing, chapter, ready, guided]);
  const resumeAt = useRef(0);
  const paired =
    note &&
    [
      [0, 1],
      [3, 4],
    ]
      .find((pair) => pair.includes(notes.indexOf(note)))
      ?.find((i) => notes[i] !== note);
  const comparison =
    paired == null
      ? undefined
      : screens.find((s) => s.interval_id === notes[paired][0]);
  function inspect(key: string) {
    if (guided) resumeAt.current = chapter;
    play(false);
    select(key);
    jump(-1);
  }
  const view =
    chapter === 0 ? "Network" : chapter === 1 ? "Oblique" : "Underground";
  const peers = screens
    .filter(
      (s) =>
        s.latitude === screen.latitude &&
        s.longitude === screen.longitude &&
        model.symbols.has(s.interval_id),
    )
    .sort((a, b) => a.top_ft - b.top_ft);
  return (
    <dialog
      ref={dialog}
      className="intelligence"
      aria-label="SiteLens Intelligence"
      onCancel={close}
    >
      <div className="intelHead">
        <Sparkles size={19} /> SiteLens Intelligence
        <button aria-label="Exit investigation" onClick={close}>
          <X />
        </button>
      </div>
      <div
        className="intelStage"
        onPointerDown={() => play(false)}
        onWheel={() => play(false)}
      >
        {data && (
          <Globe labelMode="On hover"
            story={{ chapter, playing, loaded }}
            bookmark={bookmark}
            screens={screens}
            surfaceSites={[]}
            trends={model.symbols}
            results={model.results}
            rate={false}
            transect={empty}
            site={screen.site_id}
            selected={id}
            scale={6}
            opacity={chapter === 0 ? 85 : chapter === 1 ? 32 : 0}
            analyte={analyte}
            clearFocus={() => {}}
            levels={false}
            visible
            pathMode="uniform"
            measured={false}
            width={1.6}
            alpha={35}
            missing
            censored
            markers={false}
            grid
            gridMode="depth-ft"
            water={noWater}
            view={view}
            focus={guided ? chapter : screens.indexOf(screen) + 10}
            split={false}
            onPick={(_, key) => {
              if (key !== id && model.symbols.has(key)) inspect(key);
            }}
          />
        )}
        <div className="intelKey">
          6× vertical ·{" "}
          {classes.map(([name, icon, color]) => (
            <span key={name}>
              <b style={{ background: color }}>{icon}</b>
              {name}
            </span>
          ))}
        </div>
      </div>
      <div className="intelSide">
        <div className="intelNav">
          {guided ? (
            <>
              <button
                aria-label={playing ? "Pause tour" : "Play tour"}
                onClick={() => play(!playing)}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <select
                aria-label="Tour chapter"
                value={chapter}
                onChange={(e) => jump(+e.target.value)}
              >
                {tour.map((t, i) => (
                  <option key={i} value={i}>
                    {i + 1} / {tour.length} ·{" "}
                    {t.length === 3 ? t[1] : notes[t[0]][1]}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (chapter === tour.length - 1) play(!reduced());
                  jump((chapter + 1) % tour.length);
                }}
              >
                {chapter === tour.length - 1 ? "Restart" : "Next"}
              </button>
            </>
          ) : (
            <>
              <strong>Well briefing · {analyte}</strong>
              {analyte === "nitrate" && (
                <button
                  onClick={() => {
                    jump(resumeAt.current);
                    play(!reduced());
                  }}
                >
                  {start.tour ? "Resume tour" : "Start tour"}
                </button>
              )}
            </>
          )}
        </div>
        <div
          ref={body}
          className="intelBody"
          onPointerDown={() => play(false)}
          onWheel={() => play(false)}
        >
          <small>
            {note
              ? "AI-assisted interpretation · Prewritten"
              : "Calculated summary"}{" "}
            · {analyte}
          </small>
          <h2>{title}</h2>
          <p>{text}</p>
          <div className="intelStation">
            <strong>{site.name}</strong>
            <div>
              {screen.top_ft}–{screen.bottom_ft} ft below land
            </div>
            <small>
              Full history · Map filters excluded · 6× vertical scale
            </small>
          </div>
          {comparison && (!guided || chapter >= 2) && (
            <button
              className="pairLink"
              onClick={() => inspect(comparison.interval_id)}
            >
              Compare at {comparison.top_ft} ft <ArrowRight size={15} />
            </button>
          )}
          {guided && chapter === tour.length - 1 && (
            <p>
              <b>What to take away</b> · Depth can reverse a trend at the same
              coordinate. A reporting limit can prevent a trend estimate even
              when the endpoints look compelling.
            </p>
          )}
          {error ? (
            <p role="alert">
              Unable to calculate trends. Reopen the briefing to retry.
            </p>
          ) : !data ? (
            "Calculating trends…"
          ) : trend ? (
            <TrendChart
              key={id}
              label={site.name}
              trend={trend}
              analyte={analyte}
              rows={rows}
            />
          ) : (
            <p>Outside groundwater trend scope.</p>
          )}
          <details>
            <summary>Observed results · {rows.length}</summary>
            {rows.map((r) => (
              <div className="intelRow" key={r.sample_id}>
                {r.sampled}
                <b>{r.reported} µmol/L</b>
              </div>
            ))}
          </details>
          {peers.length > 1 && (
            <details>
              <summary>Compare depths here · {peers.length}</summary>
              {peers.map((s) => (
                <button
                  className="intelRow"
                  key={s.interval_id}
                  onClick={() => inspect(s.interval_id)}
                >
                  {s.top_ft} ft <b>{model.symbols.get(s.interval_id)?.label}</b>
                </button>
              ))}
            </details>
          )}
          <p className="intelFoot">
            Exploratory Mann–Kendall with network adjustment. Trends describe
            the sampled period and cannot establish cause.{" "}
            <a
              href="https://doi.org/10.5066/F7DN448N"
              target="_blank"
              rel="noreferrer"
            >
              USGS data ↗
            </a>
          </p>
        </div>
      </div>
    </dialog>
  );
}
