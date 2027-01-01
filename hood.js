import { glyph } from "./architecture/art";
import "./hood.css";
for (const el of document.querySelectorAll("[data-glyph]"))
  el.innerHTML = glyph(el.dataset.glyph);
const nodes = document.querySelectorAll(".miniModel button");
const notes = [
  "A station identifies a monitoring site. Its recorded position can change over time.",
  "A sample records when and where material was collected, including the sampled interval when available.",
  "A result preserves the reported value, units, limits and laboratory qualifiers for a compound.",
];
nodes.forEach(
  (el, i) =>
    (el.onclick = () => {
      nodes.forEach((node) => node.setAttribute("aria-pressed", node === el));
      document.querySelector("#entityNote").textContent = notes[i];
    }),
);
