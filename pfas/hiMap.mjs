import { hazardIndex } from "./hazard.mjs";
export const HI = "Hazard Index";
const categories = {
  above: "Above 1",
  unresolved: "Unresolved",
  at_or_below: "At or below 1",
  unavailable: "Unavailable",
};
export const hiLevels = Object.values(categories);
// Imported samples are immutable. Never combine analytes from separate rows.
const cache = new WeakMap();
export function hiLabel(row) {
  if (!cache.has(row)) cache.set(row, categories[hazardIndex(row).status]);
  return cache.get(row);
}

// Stable within class, retaining the existing date and depth tie breakers.
export function hiOrder(a, b) {
  return hiLevels.indexOf(hiLabel(a)) - hiLevels.indexOf(hiLabel(b));
}
