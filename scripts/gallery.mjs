// Capture the existing analytical components at print resolution from a Pages preview.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
const base = process.env.OSG_URL || "http://127.0.0.1:4891/OSG/";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const dir = "public/lp/gallery/";
try {
  const p = await browser.newPage({
    viewport: { width: 1420, height: 1000 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  for (const [key, title, source, footer] of [
    [
      "section",
      "Nitrate along the transect",
      "explore",
      "All-years peaks · 24 intervals · Depth below land in feet",
    ],
    [
      "plume",
      "Nitrate between wells",
      "analyze",
      "2016 · 0–5 m NGVD29 · Inverse distance weighting · 55 locations",
    ],
    [
      "trends",
      "Nitrate trends at depth",
      "analyze",
      "Mann–Kendall test · Sen’s slope · Adjusted for multiple comparisons",
    ],
    [
      "curtain",
      "Chloride in three dimensions",
      "explore",
      "QW2016 · Experimental interpolation · 3× vertical scale",
    ],
  ]) {
    await p.goto(base + "capabilities/" + source + "/");
    await p.locator("h1").waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.addStyleTag({
      content: `
#art{width:1200px;padding:30px 40px;background:radial-gradient(ellipse at top right,#104653,#061824 70%);color:white}
#art header,#art footer{display:flex;align-items:center;justify-content:space-between;border:0;padding:0;margin:0;font-size:17px;color:#bdd8e5}
#art header{margin-bottom:24px;font-size:28px;color:white;letter-spacing:-.04em;font-weight:650}
#art footer{margin-top:24px;font-size:15px;letter-spacing:0}
#art main{display:grid;grid-template-columns:1.6fr 1fr;gap:22px;align-items:center}
#art .crossPlot{background:#061e2c;border-radius:18px}
#art .trendMap{margin:0;height:520px}
#art .reader{padding:24px}
#art .reader .big{font-size:42px}
#art .reader p,#art .metric{font-size:16px}
#art .reader h3{font-size:19px}
#art .instrumentHead button,#art label,#art .switch,#art .unpin,#art .guideCue,#art input{display:none}
#art .brand{font-size:23px}
#art main img{width:100%;border-radius:14px}
#art .history{width:100%}
`,
    });
    await p.evaluate(
      ({ key, title, footer, base }) => {
        const art = document.createElement("div");
        art.id = "art";
        art.innerHTML =
          "<header></header><main></main><footer>" +
          footer +
          "<small>USGS · Cape Cod</small></footer>";
        const el = (s) => document.querySelector(s);
        const main = art.querySelector("main");
        art.firstChild.append(el(".brand").cloneNode(true), title);
        document.body.prepend(art);
        if (key === "section") {
          main.style.display = "block";
          main.append(el(".crossPlot"));
        }
        if (key === "plume") {
          main.append(el("#plume .instrument"), el("#plume .reader"));
        }
        if (key === "trends") {
          main.style.gridTemplateColumns = "1.32fr 1fr";
          main.append(el(".trendMap"), el("#trends .reader"));
          art.querySelector(".reader").append(el(".history"));
          art.querySelector(".reader p").textContent =
            "Daily medians and fitted slope · Nitrate in µmol/L";
        }
        if (key === "curtain") {
          main.style.gridTemplateColumns = "2fr 1fr";
          main.innerHTML =
            '<div><img src="' +
            base +
            'showcase/field.webp"><h3>Measured samples and estimated concentrations</h3><p>Colored points mark samples. The curtain estimates chloride between wells. Blank areas lack enough nearby data.</p></div><div><small>Flight Studio · Pinned sample</small><img style="margin-top:14px" src="' +
            base +
            'showcase/profile130.webp"></div>';
        }
      },
      { key, title, footer, base },
    );
    await p.evaluate(() =>
      Promise.all(
        [...document.querySelectorAll("#art img")].map((i) => i.decode()),
      ),
    );
    await p
      .locator("#art")
      .screenshot({ path: dir + key + ".jpg", quality: 95 });
    execFileSync("convert", [
      dir + key + ".jpg",
      "-resize",
      "880",
      "-quality",
      "90",
      dir + key + ".webp",
    ]);
  }
} finally {
  await browser.close();
}
