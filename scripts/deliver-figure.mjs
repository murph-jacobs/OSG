// From the repo root, pass the Figure Studio Sheet SVG (West, EPA 13,
// local NAIP, PFNA concentration, sheet 1). Print with Chromium to embed fonts.
import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const gallery = "public/lp/gallery/";
const svg = fs.readFileSync(process.argv[2], "utf8");
assert(svg.includes("PFNA (ng/L) · First column") && svg.includes("USDA NAIP"));
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1632, height: 1056 },
  });
  await page.setContent(
    "<style>@page{size:17in 11in;margin:0}body{margin:0}svg{display:block}</style>" +
      svg,
  );
  const { wells, photo } = await page.evaluate(() => {
    const wells = Array.from(document.querySelectorAll("[data-box]"), (box) => {
      const fields = Array.from(
        box.querySelectorAll("text"),
        (el) => el.textContent,
      );
      const [name, n, , , , id, date, depth] = fields;
      const mark = Array.from(
        document.querySelectorAll("[data-concentration]"),
      ).find((m) => m.parentNode.querySelector("text").textContent === n);
      return {
        n: +n,
        name,
        id,
        date,
        depth,
        value: fields[fields.indexOf("PFNA") - 13],
        band: mark.dataset.concentration,
        color: mark.getAttribute("fill"),
        x: +mark.getAttribute("cx"),
        y: +mark.getAttribute("cy"),
      };
    }).sort((a, b) => a.n - b.n);
    return {
      wells,
      photo: document.querySelector("image").getAttribute("href"),
    };
  });
  assert.equal(wells.length, 12);
  assert.equal(wells[2].value, "91.4");
  assert(photo.startsWith("data:image/jpeg"));
  fs.writeFileSync(
    "capabilities/deliver/wells.json",
    JSON.stringify(wells, null, 2) + "\n",
  );
  fs.writeFileSync(
    "public/deliver/wells.jpg",
    Buffer.from(photo.split(",")[1], "base64"),
  );
  await page.pdf({
    path: gallery + "SiteLens-Figure.pdf",
    preferCSSPageSize: true,
    printBackground: true,
  });
} finally {
  await browser.close();
}
