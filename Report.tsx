import { useRef, useLayoutEffect, useState, type RefObject } from "react";
type Props = {
  filterData: string;
  trendTitle?: string;
  viewer: RefObject<HTMLDivElement | null>;
  close: () => void;
  title: string;
  details: string;
  year: string;
  legend: string[];
  factors: number[];
  colors: string[];
  analyte: string;
  water: string;
  scale: number;
  hidden: number;
};
const W = 1584,
  H = 1025;
const ns = "http://www.w3.org/2000/svg";
function node(
  parent: Element,
  tag: string,
  attrs: Record<string, string | number>,
) {
  const el = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs))
    el.setAttribute(key, String(value));
  parent.append(el);
  return el;
}
function label(
  parent: Element,
  x: number,
  y: number,
  value: string,
  size = 14,
  bold = false,
  color = "#193846",
  limit = 1500,
) {
  const t = node(parent, "text", {
    x,
    y,
    "font-size": size,
    "font-weight": bold ? "bold" : "normal",
    fill: color,
  });
  t.textContent = value;
  const len = (t as SVGTextElement).getComputedTextLength();
  if (len > limit) t.setAttribute("font-size", String((size * limit) / len));
}
function layout(host: HTMLElement, p: Props, title: string) {
  const plot = p.viewer.current!;
  host.replaceChildren();
  const sheets: SVGSVGElement[] = [];
  function sheet() {
    const svg = node(host, "svg", {
      class: "plot",
      width: W,
      height: H,
      viewBox: "0 0 " + W + " " + H,
      "font-family": "Helvetica, Arial, sans-serif",
      "font-size": 13,
      fill: "#244454",
    }) as SVGSVGElement;
    sheets.push(svg);
    node(svg, "rect", { width: W, height: H, fill: "white" });
    node(svg, "rect", {
      x: 32,
      y: 24,
      width: 1520,
      height: 975,
      stroke: "#9ab4bf",
      fill: "none",
    });
    node(svg, "rect", { x: 32, y: 24, width: 7, height: 73, fill: "#007974" });
    label(svg, 54, 56, title, 26, true, "#153747", 1030);
    label(
      svg,
      54,
      82,
      (p.trendTitle ? p.trendTitle + " / " : "") + p.details,
      15,
      false,
      "#193846",
      1030,
    );
    label(
      svg,
      1110,
      54,
      "SiteLens    /    CAPE COD, MA    /    A – B",
      18,
      true,
      "#007974",
    );
    label(
      svg,
      1110,
      81,
      sheets.length === 1
        ? "GROUNDWATER CROSS SECTION"
        : "PINNED ANALYTICAL RESULTS",
      14,
      true,
    );
    node(svg, "path", {
      d: "M32 97H1552 M32 931H1552",
      stroke: "#9ab4bf",
      fill: "none",
    });
    label(
      svg,
      49,
      955,
      "USGS Cape Cod groundwater monitoring   /   v1.1, April 2025   /   doi.org/10.5066/F7DN448N",
      14,
      true,
    );
    label(
      svg,
      49,
      982,
      p.trendTitle
        ? "Full history · Mann–Kendall · adjusted p <= 0.05 · Sen slope in µmol/L/year · 8 dates over 730 days minimum · Non-detects preclude fitting · Depth below ground"
        : "Peaks may occur on different dates. Below limit only shows the latest report. Depths below ground surface (bgs). Short intervals enlarged for visibility.",
      14,
    );
    return svg;
  }
  const svg = sheet();
  label(
    svg,
    49,
    124,
    p.trendTitle ?? "Peak " + p.analyte + " · µmol/L",
    15,
    true,
    "#193846",
    192,
  );
  p.legend.forEach((item, i) => {
    const x = 260 + i * (920 / p.legend.length);
    node(svg, "circle", {
      cx: x,
      cy: 119,
      r: 5.5 * p.factors[i],
      fill: p.colors[i],
      stroke: "#577483",
      "stroke-width": 0.5,
    });
    label(
      svg,
      x + 13,
      124,
      item.replace("≥ ", ">= ").replace("≤ ", "<= "),
      13,
      false,
      "#193846",
      920 / p.legend.length - 24,
    );
  });
  label(
    svg,
    1200,
    124,
    "Vertical scale " + p.scale + "×   /   Full transect",
    14,
    true,
  );
  const g = node(svg, "g", { transform: "translate(40 141)" });
  for (const original of plot.querySelectorAll(":scope > svg")) {
    for (const child of original.children)
      if (child.tagName !== "circle") g.append(child.cloneNode(true));
  }
  g.querySelectorAll("title").forEach((t) => t.remove());
  g.querySelectorAll(".stationName text").forEach((t) =>
    t.setAttribute("font-size", "12"),
  );
  node(svg, "path", { d: "M779 950h14", stroke: "#916531", "stroke-width": 3 });
  node(svg, "path", { d: "M888 945h12l-6 9z", fill: "#087ddd" });
  label(svg, 800, 955, "Land surface", 13, true, "#916531");
  label(svg, 905, 955, "Water level · " + p.water, 13, true, "#087ddd");
  label(svg, 1140, 955, "Dashed lines are guides", 13);
  const extra: string[][] = [];
  plot.querySelectorAll(".pinGroup").forEach((group, i) => {
    const card = group.querySelector<HTMLElement>(".resultPin")!;
    const { left, top, width, height } = card.style;
    const [x, y, w, h] = [left, top, width, height].map(parseFloat);
    for (const part of group.querySelectorAll(
      ":scope > svg > polyline, :scope > svg > circle",
    ))
      g.append(part.cloneNode(true));
    node(g, "rect", {
      x,
      y,
      width: w,
      height: h,
      fill: "white",
      stroke: "#315865",
    });
    node(g, "rect", {
      x: x + 1,
      y: y + 1,
      width: w - 2,
      height: 27,
      fill: "#e4f2f1",
    });
    const name = card.querySelector(".pinTop b")!.textContent!;
    label(g, x + 7, y + 19, i + 1 + "   " + name, 14, true, "#153747", w - 14);
    label(
      g,
      x + 7,
      y + 44,
      p.trendTitle
        ? p.analyte + " · µmol/L/year · adjusted p"
        : "Peak · " + p.year + " · µmol/L",
      12,
    );
    const entries = Array.from(card.querySelectorAll(".pinEntry"));
    let line = y + 65;
    const overflow =
      entries.length * (22 + entries[0].querySelectorAll("time").length * 18) >
      h - 55;
    for (const entry of entries) {
      const depth = entry.querySelector("b")!.textContent!;
      const values = Array.from(entry.querySelectorAll(":scope > span"), (r) =>
        Array.from(r.children, (v) => v.textContent || ""),
      );
      if (overflow)
        for (const v of values) extra.push([String(i + 1), depth, ...v]);
      if (line + 18 * values.length > y + h - (overflow ? 28 : 4)) continue;
      label(g, x + 7, line, depth, 13, true, "#153747", w - 14);
      for (const [a, v, date] of values) {
        line += 18;
        label(g, x + 7, line, a, 13, false, "#193846", p.trendTitle ? 115 : 73);
        label(
          g,
          x + (p.trendTitle ? 126 : 84),
          line,
          v,
          13,
          true,
          "#153747",
          p.trendTitle ? 56 : 66,
        );
        label(
          g,
          x + (p.trendTitle ? 187 : 158),
          line,
          date,
          13,
          false,
          "#193846",
          p.trendTitle ? 65 : 93,
        );
      }
      line += 22;
    }
    if (overflow)
      label(
        g,
        x + 7,
        y + h - 9,
        "All depths on following sheets",
        12,
        true,
        "#007974",
      );
  });

  for (let offset = 0; offset < extra.length; offset += 25) {
    const page = sheet();
    const cols = [55, 145, 815, 1030, 1260];
    [
      "Box",
      "Well and depth",
      p.trendTitle ? "Trend" : "Analyte",
      p.trendTitle ? "Slope (µmol/L/year)" : "Peak (µmol/L)",
      p.trendTitle ? "Adjusted p" : "Sample date",
    ].forEach((s, j) => label(page, cols[j], 135, s, 16, true));
    extra.slice(offset, offset + 25).forEach((row, k) => {
      if (k % 2 === 0)
        node(page, "rect", {
          x: 40,
          y: 146 + k * 31,
          width: 1504,
          height: 31,
          fill: "#eef6f6",
        });
      row.forEach((s, j) => label(page, cols[j], 168 + k * 31, s, 15, j === 3));
    });
  }
  sheets.forEach((page, i) =>
    label(
      page,
      1410,
      982,
      "Sheet " + (i + 1) + " / " + sheets.length,
      14,
      true,
    ),
  );
  return sheets;
}
export function Report(p: Props) {
  const modal = useRef<HTMLDialogElement>(null),
    host = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState(p.title),
    [busy, setBusy] = useState(false),
    [error, warn] = useState("");
  const pages = useRef<SVGSVGElement[]>([]);
  useLayoutEffect(() => {
    const d = modal.current!;
    d.showModal();
    return () => d.close();
  }, []);
  useLayoutEffect(() => {
    pages.current = layout(host.current!, p, title.trim() || p.title);
  }, [p, title]);
  async function download(pdf: boolean) {
    setBusy(true);
    warn("");
    const file = (title.trim() || p.title).replace(/[^a-z0-9 _-]/gi, "_");
    try {
      const sheets = pages.current;
      if (pdf) {
        const { jsPDF } = await import("jspdf");
        const { svg2pdf } = await import("svg2pdf.js");
        const doc = new jsPDF({
          orientation: "landscape",
          unit: "pt",
          format: [1224, 792],
          compress: true,
        });
        doc.setProperties({ subject: p.filterData });
        for (const [i, page] of sheets.entries()) {
          if (i) doc.addPage();
          const copy = page.cloneNode(true) as SVGSVGElement;
          copy.removeAttribute("class");
          copy.setAttribute("width", "1224");
          copy.setAttribute("height", "792");
          await svg2pdf(copy, doc, { width: 1224, height: 792 });
        }
        doc.save(file + ".pdf");
      } else {
        const root = document.createElementNS(ns, "svg");
        node(root, "metadata", {}).textContent = p.filterData;
        root.setAttribute("width", String(W));
        root.setAttribute("height", String(H * sheets.length));
        root.setAttribute("viewBox", "0 0 " + W + " " + H * sheets.length);
        sheets.forEach((s, i) => {
          const copy = s.cloneNode(true) as SVGSVGElement;
          copy.setAttribute("y", String(i * H));
          root.append(copy);
        });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([new XMLSerializer().serializeToString(root)], {
            type: "image/svg+xml",
          }),
        );
        link.download = file + ".svg";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      }
    } catch (e) {
      console.error(e);
      warn("Export failed. Try again or download SVG.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={modal}
      className="reportDialog"
      aria-label="Report preview"
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!busy) p.close();
      }}
    >
      <div className="reportTools">
        <strong>Report · 11 × 17 in · Fit A–B</strong>
        <label>
          Title{" "}
          <input
            disabled={busy}
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <button disabled={busy} onClick={p.close}>
          Back to section
        </button>
        <button disabled={busy} onClick={() => download(false)}>
          Download SVG
        </button>
        <button
          disabled={busy}
          className="sectPrimary"
          onClick={() => download(true)}
        >
          {busy ? "Preparing…" : "Download PDF"}
        </button>
        {p.hidden > 0 && <span>{p.hidden} filtered callouts excluded</span>}
        {error && <span role="alert">{error}</span>}
      </div>
      <div ref={host} className="reportSheets" />
    </dialog>
  );
}
