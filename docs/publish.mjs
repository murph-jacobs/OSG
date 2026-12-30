import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
const folder = "docs/quick-start/";
const data = (file, mime) =>
  "data:" + mime + ";base64," + fs.readFileSync(file).toString("base64");
const css = fs
  .readFileSync("docs/guide.css", "utf8")
  .replace(
    /url\((.*?woff2)\)/,
    (_, font) => "url(" + data(path.join("docs", font), "font/woff2") + ")",
  );
const html = fs
  .readFileSync(folder + "guide.html", "utf8")
  .replace("<!-- style -->", "<style>" + css + "</style>")
  .replace(
    /src="images\/(\w+).jpg"/g,
    (_, name) =>
      'src="' + data(folder + "images/" + name + ".jpg", "image/jpeg") + '"',
  );
const dest = path.join(process.env.OUT || "dist", "SiteLens-Quick-Start");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest + "-Offline.html", html);
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  await p.emulateMedia({ media: "print" });
  await p.setContent(html);
  await p.evaluate(() => document.fonts.ready);
  const margins = await p
    .locator("footer")
    .evaluateAll((list) =>
      list.map(
        (f) =>
          f.getBoundingClientRect().top -
          f.previousElementSibling.getBoundingClientRect().bottom,
      ),
    );
  console.log("Clearance above footers", margins);
  await p.pdf({
    path: dest + ".pdf",
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
  });
  assert(
    margins.length === 2 && margins.every((n) => n >= 10),
    "Check page breaks",
  );
} finally {
  await b.close();
}
