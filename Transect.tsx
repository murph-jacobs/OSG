import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  LngLat,
  Marker,
  type Map,
  type MapMouseEvent,
  type GeoJSONSource,
} from "maplibre-gl";
import { Route } from "lucide-react";

type XY = [number, number];
const line = (points: XY[]) => ({
  type: "LineString" as const,
  coordinates: points.length > 1 ? points : [],
});
const distance = (a: XY, b: XY) =>
  LngLat.convert(a).distanceTo(LngLat.convert(b));

export function Transect({
  map,
  saved,
  save,
  radius,
  editing,
  edit,
}: {
  map: Map | null;
  saved: XY[];
  save: (p: XY[]) => void;
  radius: number;
  editing: boolean;
  edit: (value: boolean) => void;
}) {
  const [draft, set] = useState<XY[]>([]);
  const points = editing ? draft : saved;
  useEffect(() => {
    if (editing) set(saved);
  }, [editing, saved]);
  const length = points
    .slice(1)
    .reduce((n, p, i) => n + distance(points[i], p), 0);
  const valid =
    points.length >= 2 &&
    points.slice(1).every((p, i) => distance(points[i], p) >= 1);
  function finish() {
    if (valid) {
      save(draft);
      edit(false);
    }
  }
  useEffect(() => {
    if (!map) return;
    map.addSource("transect", { type: "geojson", data: line([]) });
    map.addLayer(
      {
        id: "transect-band",
        type: "line",
        source: "transect",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ffdf72", "line-opacity": 0.22 },
      },
      "dots",
    );
    for (const [id, color, width] of [
      ["edge", "#102f40", 6],
      ["line", "#ffdf72", 3],
    ] as const)
      map.addLayer(
        {
          id: "transect-" + id,
          type: "line",
          source: "transect",
          paint: { "line-color": color, "line-width": width },
        },
        "dots",
      );
    return () => {
      if (!map.getContainer().isConnected || !map.getStyle()) return;
      for (const id of ["line", "edge", "band"])
        if (map.getLayer("transect-" + id)) map.removeLayer("transect-" + id);
      if (map.getSource("transect")) map.removeSource("transect");
    };
  }, [map]);
  useEffect(() => {
    if (!map) return;
    // Mercator pixels per metre at the transect latitude.
    const latitude = points[0]?.[1] ?? 41.63;
    const full =
      (2 * radius * 512) /
      (40075016.686 * Math.cos((latitude * Math.PI) / 180));
    map.setPaintProperty("transect-band", "line-width", [
      "interpolate",
      ["exponential", 2],
      ["zoom"],
      0,
      full,
      22,
      full * 2 ** 22,
    ]);
  }, [map, radius, points]);
  useEffect(() => {
    if (!map) return;
    const source = map.getSource("transect") as GeoJSONSource;
    source.setData(line(points));
    const markers: Marker[] = [];
    function handle(xy: XY, i: number, insert = false) {
      const el = document.createElement("button");
      el.className = "vertex" + (insert ? " insert" : "");
      el.textContent = insert
        ? "+"
        : i === 0
          ? "A"
          : i === points.length - 1
            ? "B"
            : String(i);
      el.title = insert
        ? "Insert a bend"
        : editing
          ? "Drag to move or click to remove"
          : "Transect " + el.textContent;
      el.disabled = !editing;
      const marker = new Marker({ element: el, draggable: editing && !insert })
        .setLngLat(xy)
        .addTo(map!);
      markers.push(marker);
      let moved = false;
      const changed = () =>
        points.map((p, j) => (i === j ? marker.getLngLat().toArray() : p));
      marker.on("dragstart", () => {
        moved = true;
      });
      marker.on("drag", () => source.setData(line(changed())));
      marker.on("dragend", () => set(changed()));
      el.onclick = (e) => {
        e.stopPropagation();
        if (!editing || moved) return;
        const next = points.slice();
        if (insert) next.splice(i, 0, xy);
        else next.splice(i, 1);
        set(next);
      };
    }
    points.forEach((p, i) => {
      if (editing || !i || i === points.length - 1) handle(p, i);
      if (editing && i) {
        const a = points[i - 1];
        handle([(a[0] + p[0]) / 2, (a[1] + p[1]) / 2], i, true);
      }
    });
    return () => markers.forEach((m) => m.remove());
  }, [map, points, editing]);
  useEffect(() => {
    if (!map || !editing) return;
    const add = (e: MapMouseEvent) => {
      if ((e.originalEvent.target as Element)?.closest(".vertex,.drawBar"))
        return;
      const xy = e.lngLat.toArray();
      set((old) =>
        old.length && distance(old[old.length - 1], xy) < 1
          ? old
          : [...old, xy],
      );
    };
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).closest("input,select")) return;
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        edit(false);
      }
      if (e.key === "Enter" && !(e.target as Element).closest("button"))
        finish();
    };
    map.on("click", add);
    window.addEventListener("keydown", key, true);
    map.getContainer().classList.add("drawing");
    return () => {
      map.off("click", add);
      window.removeEventListener("keydown", key, true);
      map.getContainer().classList.remove("drawing");
    };
  }, [map, editing, draft]);
  if (!map) return null;
  if (!editing)
    return (
      <button
        className="transectBtn"
        onClick={() => {
          set(saved);
          edit(true);
        }}
      >
        <Route />
        {saved.length ? "Edit transect" : "Draw transect"}
      </button>
    );
  return createPortal(
    <div className="drawBar" onClick={(e) => e.stopPropagation()}>
      <strong>
        {points.length < 2
          ? points.length
            ? "Click to set B"
            : "Click the map to start at A"
          : valid
            ? "A → B · " + Math.round(length).toLocaleString() + " m"
            : "Space points at least 1 m apart"}
      </strong>
      {points.length >= 2 && (
        <small>Click to extend · Drag points · + adds a bend</small>
      )}
      <div>
        <button
          disabled={!points.length}
          onClick={() => set(points.slice(0, -1))}
        >
          Undo
        </button>
        <button onClick={() => edit(false)}>Cancel</button>
        {saved.length > 0 && (
          <button
            onClick={() => {
              save([]);
              edit(false);
            }}
          >
            Clear
          </button>
        )}
        <button disabled={!valid} onClick={finish}>
          Done
        </button>
      </div>
    </div>,
    map.getContainer(),
  );
}
