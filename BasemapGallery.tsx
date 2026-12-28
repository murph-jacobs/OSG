import { Check, ChevronDown, Layers } from "lucide-react";
import {
  labels,
  attribution,
  choose,
  fadeBase,
  useBasemap,
  localPhoto,
  printBase,
  type Choice,
} from "./liveBasemap";
import "./basemapGallery.css";

export function BasemapGallery({
  focus,
  expanded = false,
}: {
  focus: () => void;
  expanded?: boolean;
}) {
  const { choice, active, opacity, print, failed, saved } = useBasemap();
  const fallback = choice === "auto" && active !== "esri";
  return (
    <details className="bgGallery" open={expanded || undefined}>
      <summary>
        <Layers size={17} /> Basemap <span>{labels[active]}</span>
        <ChevronDown size={15} />
      </summary>
      <div className="bgChoices">
        {(Object.keys(labels) as Choice[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-label={labels[id]}
            aria-pressed={choice === id}
            onClick={() => choose(id)}
          >
            <span
              aria-hidden="true"
              className={"bgThumb bg-" + id}
              style={
                { "--photo": "url(" + localPhoto + ")" } as React.CSSProperties
              }
            >
              {choice === id && <Check size={15} />}
            </span>
            {labels[id]}
          </button>
        ))}
      </div>
      <small>Style examples · aerial thumbnails use local NAIP.</small>
      <div className="bgInfo" role="status">
        {fallback ? "Automatic fallback · " : ""}
        {attribution[active]}
        {active === "local" && (
          <>
            <br />
            PFAS areas only. Outside the photo the map is blank.{" "}
            <button onClick={focus}>Zoom to coverage</button>
          </>
        )}
        {active === "naip" && " · Online mosaic, dates vary"}
        {active === "carto" && " · Browsing only"}
        {failed && " · Tiles unavailable"}
        {(failed || fallback) && (
          <>
            {" "}
            <button onClick={() => choose(choice)}>Retry</button>
          </>
        )}
        {!saved && " · Preferences available for this session only"}
      </div>
      <label className="bgAlpha">
        Basemap opacity <b>{opacity}%</b>
        <input
          aria-label="Basemap opacity"
          type="range"
          min="0"
          max="100"
          value={opacity}
          disabled={choice === "none"}
          onChange={(e) => fadeBase(+e.target.value)}
        />
      </label>
      <label className="bgPrint">
        <input
          type="checkbox"
          checked={print}
          onChange={(e) => printBase(e.target.checked)}
        />
        Use for new figures and reports
      </label>
      {print && (
        <small>
          {choice === "carto"
            ? "CARTO uses Automatic for print."
            : "Print uses the selected source at full opacity."}
        </small>
      )}
    </details>
  );
}
