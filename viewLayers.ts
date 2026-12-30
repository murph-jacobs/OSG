import { empty, setLand, type useLand } from "./Land";
import { choose, setPoints, setTone, type useBasemap } from "./liveBasemap";
import type { Cut } from "./Cutaway";

// Only persist display choices. Asset URLs and loading state belong to the session.
export function viewLayers(
  land: ReturnType<typeof useLand>,
  base: ReturnType<typeof useBasemap>,
  cut: Cut,
) {
  const layers = Object.fromEntries(
    (Object.keys(empty) as (keyof typeof empty)[]).map((k) => [k, land[k]]),
  ) as typeof empty;
  const { choice, opacity, tone, points } = base;
  return {
    layers,
    choice,
    opacity,
    tone,
    points,
    opening: cut.opening,
    locked: cut.locked,
  };
}

export function applyLayers(v: ReturnType<typeof viewLayers>, cut: Cut) {
  cut.reset();
  cut.change(v.opening);
  cut.lock(v.locked);
  setLand(v.layers);
  choose(v.choice, v.opacity);
  setTone(v.tone);
  setPoints(v.points);
}
