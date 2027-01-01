import React, { useState } from "react";
import { SlidersHorizontal, Link2, X, ChevronDown } from "lucide-react";
import sites from "virtual:cape-cod-pfas-2022";
import { band } from "./mapModel.mjs";

const featured = ["PFOS", "PFOA", "PFHxS", "PFNA"];
export default function MapControls({
  state,
  model,
  info,
  change,
  focus,
  custom,
  setCustom,
  setPair,
  buildBox,
}) {
  const { mode, chemical, pair, keys, depths, only } = state;
  const site = sites[state.focus];
  const [copied, setCopied] = useState("");
  const [manual, setManual] = useState("");
  async function share() {
    const url = location.href.split("#")[0] + model.serialize(state);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(""), 2600);
    } catch {
      setManual(url);
    }
  }
  const options = model.chemicals;
  const list = options.map((k) => (
    <option key={k} value={k} disabled={mode === 2 && keys.includes(k)}>
      {k} · {model.counts[k]}{" "}
      {model.counts[k] === 1 ? "detection" : "detections"}
    </option>
  ));
  function chooseMember(j, i) {
    const next = pair
      .map((n, index) => (index === j ? i : n))
      .sort((a, b) => a - b);
    setPair(next, i);
  }
  return (
    <>
      <div className="explorerBar">
        {mode !== 2 ? (
          <div className="compoundSwitch">
            {featured.map((k) => (
              <button
                key={k}
                aria-pressed={chemical === k}
                onClick={() => change({ chemical: k })}
              >
                {k}
              </button>
            ))}
            <label className="allChem">
              <span>{featured.includes(chemical) ? "All 28" : chemical}</span>
              <ChevronDown size={14} />
              <select
                aria-label="Choose compound"
                value={chemical}
                onChange={(e) => change({ chemical: e.target.value })}
              >
                {list}
              </select>
            </label>
            <span className="compactTotal">
              {model.counts[chemical]} / 71 detections
            </span>
          </div>
        ) : (
          <div className="chosenKeys">
            <b>MA-MIW {site.number}</b> {keys.join(" · ")}
          </div>
        )}
        <div className="exploreActions">
          <button
            className="customize"
            aria-expanded={custom}
            aria-controls="figure-controls"
            onClick={() => setCustom(!custom)}
          >
            <SlidersHorizontal size={16} />
            {custom ? "Close controls" : "Customize figure"}
          </button>
          <button
            className="copyView"
            onClick={share}
            aria-label="Share this view"
            title="Copy link to this view"
          >
            <Link2 size={16} />
            <span aria-live="polite">
              {copied.endsWith(model.serialize(state)) ? "Copied" : "Share"}
            </span>
          </button>
        </div>
      </div>
      {manual && (
        <div className="copyManual">
          <label>
            Copy this view’s link
            <input
              readOnly
              value={location.href.split("#")[0] + model.serialize(state)}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <button onClick={() => setManual("")}>Close</button>
        </div>
      )}
      <div id="figure-controls" className="explorerPanel" hidden={!custom}>
        {mode === 2 && (
          <div className="customKeys">
            <div>
              <b>Compounds in the box</b> · {keys.length} of 5
            </div>
            <div className="keyList">
              {keys.map((k) => (
                <button
                  key={k}
                  aria-label={"Remove " + k}
                  disabled={keys.length === 1}
                  onClick={() => change({ keys: keys.filter((c) => c !== k) })}
                >
                  {k}
                  <X size={14} />
                </button>
              ))}
              <select
                aria-label="Add compound"
                disabled={keys.length >= 5}
                value=""
                onChange={(e) => change({ keys: [...keys, e.target.value] })}
              >
                <option disabled value="">
                  {keys.length >= 5 ? "Five selected" : "+ Add compound"}
                </option>
                {list}
              </select>
            </div>
          </div>
        )}
        <div className="fieldRow">
          {mode !== 1 && (
            <label>
              {mode === 0 ? "Featured location" : "Location"}
              <select
                value={state.focus}
                onChange={(e) => focus(+e.target.value)}
              >
                {sites.map((s, i) => (
                  <option key={i} value={i}>
                    MA-MIW {s.number}
                  </option>
                ))}
              </select>
            </label>
          )}
          {mode === 0 && (
            <label>
              Compound
              <select
                value={chemical}
                onChange={(e) => change({ chemical: e.target.value })}
              >
                {list}
              </select>
            </label>
          )}
          {mode === 1 && (
            <>
              {pair.map((i, j) => (
                <label key={j}>
                  {j ? "Eastern location" : "Western location"}
                  <select
                    value={i}
                    onChange={(e) => chooseMember(j, +e.target.value)}
                  >
                    {sites.map((s, n) => (
                      <option key={n} value={n} disabled={pair[1 - j] === n}>
                        MA-MIW {s.number}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                Depth pair (ft)
                <select
                  value={state.step}
                  onChange={(e) => change({ step: +e.target.value })}
                >
                  {info.common.map(([a, b]) => (
                    <option key={a.id} value={band(a)}>
                      {a.depth} / {b.depth}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {mode === 2 &&
            depths.map((d, j) => (
              <label key={j}>
                {j ? "Second depth (ft)" : "First depth (ft)"}
                <select
                  value={d}
                  onChange={(e) =>
                    change({
                      depths: depths.map((v, i) =>
                        i === j ? e.target.value : v,
                      ),
                    })
                  }
                >
                  {site.depths.map((z) => (
                    <option key={z} value={z} disabled={z === depths[1 - j]}>
                      {z}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          {mode === 0 && (
            <button className="buildBox" onClick={buildBox}>
              Build a multi-compound box →
            </button>
          )}
          <label className="hitsOnly">
            <input
              type="checkbox"
              checked={only}
              onChange={(e) => change({ only: e.target.checked })}
            />
            Detections only
          </label>
        </div>
        <div className="editorHint">
          {
            [
              "Select a location for the finding below or build a box with up to five compounds.",
              "Locations are ordered west to east. Only pairs sampled at both locations are available. Depths below land surface differ slightly.",
              "Choose one to five compounds. Select a map marker to switch profiles. Only sampled depths appear in the lists.",
            ][mode]
          }
        </div>
      </div>
      {!custom && only && (
        <button
          className="filterNotice"
          onClick={() => change({ only: false })}
        >
          Detections only · Show all results <X size={14} />
        </button>
      )}
    </>
  );
}
