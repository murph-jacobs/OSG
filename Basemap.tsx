import { sources, type Source } from "./sheetImagery";
export function Basemap({
  mode,
  change,
  disabled = false,
  local = true,
}: {
  mode: Source;
  change: (s: Source) => void;
  disabled?: boolean;
  local?: boolean;
}) {
  return (
    <select
      aria-label="Figure basemap"
      title="Basemap for this preview"
      value={mode}
      disabled={disabled}
      onChange={(e) => change(e.target.value as Source)}
      style={{
        maxWidth: "100%",
        padding: "6px",
        color: "#164356",
        background: "white",
        border: "1px solid #b7cdd3",
        borderRadius: "6px",
        fontSize: 13,
      }}
    >
      {Object.entries(sources).map(([k, v]) => (
        <option key={k} value={k} disabled={k === "local" && !local}>
          {k === "auto"
            ? "Basemap · Automatic"
            : v + (k === "local" && !local ? " (outside area)" : "")}
        </option>
      ))}
    </select>
  );
}
