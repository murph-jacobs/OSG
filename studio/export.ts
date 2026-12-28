import type { jsPDF } from "jspdf";
export const paperSizes = {
  "11 × 17": [17, 11],
  Letter: [11, 8.5],
  "22 × 34": [34, 22],
  "24 × 36": [36, 24],
} as const;
export type Paper = keyof typeof paperSizes;
function points(paper: Paper): [number, number] {
  const [w, h] = paperSizes[paper] ?? paperSizes["11 × 17"];
  return [w * 72, h * 72];
}
// Always copy the complete print sheet, never the transformed viewport or its handles.
function clean(source: SVGSVGElement, paper: Paper) {
  const [w, h] = points(paper);
  const svg = source.cloneNode(true) as SVGSVGElement;
  svg.removeAttribute("class");
  svg.querySelectorAll("[data-preview]").forEach((n) => n.remove());
  svg
    .querySelectorAll("[data-focus]")
    .forEach((n) => n.removeAttribute("data-focus"));
  svg.setAttribute("width", w + "pt");
  svg.setAttribute("height", h + "pt");
  return svg;
}
export function saveVector(source: SVGSVGElement, file: string, paper: Paper) {
  const sheet = clean(source, paper);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(sheet)], {
      type: "image/svg+xml",
    }),
  );
  link.download = file + ".svg";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
export async function printPage(
  source: SVGSVGElement,
  paper: Paper,
  existing?: jsPDF,
) {
  const [w, h] = points(paper);
  const { jsPDF } = await import("jspdf");
  const { svg2pdf } = await import("svg2pdf.js");
  const doc =
    existing ??
    new jsPDF({ orientation: "landscape", unit: "pt", format: [w, h] });
  if (existing) doc.addPage([w, h], "landscape");
  const k = Math.min(w / 1700, h / 1100);
  const svg = clean(source, paper);
  svg.setAttribute("width", "1700");
  svg.setAttribute("height", "1100");
  await svg2pdf(svg, doc, {
    x: (w - 1700 * k) / 2,
    y: (h - 1100 * k) / 2,
    width: 1700 * k,
    height: 1100 * k,
  });
  return doc;
}
