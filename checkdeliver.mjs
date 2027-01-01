import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const base = process.env.OSG_URL || "http://127.0.0.1:4880/OSG/";
  await p.goto(base + "#capabilities");
  await p.getByText("See Deliver in action").click();
  await p.waitForURL(base + "capabilities/deliver/");
  const sample = JSON.parse(
    fs.readFileSync("public/pfas/samples.json"),
  ).samples.find((s) => s.id === "413810070305001" && s.date === "20231212");
  for (const row of (await p.locator(".resultCard span").allInnerTexts()).slice(
    2,
  )) {
    const [key, value] = row.trim().split(/\s+/);
    assert.equal(sample.results[key][0], value);
  }
  for (const width of [1440, 768, 375, 320]) {
    await p.setViewportSize({ width, height: 850 });
    await p.evaluate(() => document.fonts.ready);
    await p.locator(".sheet").screenshot({ path: "/tmp/del" + width + ".jpg" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const card = p.locator(".resultCard");
    const old = await card.boundingBox();
    await card.press("ArrowRight");
    assert((await card.boundingBox()).x > old.x);
    await p.getByText("Move opposite").click();
    assert(await card.evaluate(el=>el.offsetTop > 100));
    await p.getByText("Reset layout").click();
    const line = p.locator("polyline").first();
    const path = await line.getAttribute("points");
    const pt = await p.locator(".joint").boundingBox();
    await p.mouse.move(pt.x + 18, pt.y + 18);
    await p.mouse.down();
    await p.mouse.move(pt.x + 50, pt.y + 30, { steps: 4 });
    await p.mouse.up();
    assert.notEqual(await line.getAttribute("points"), path);
    await p.getByText("Reset layout").click();
  }
  for (const v of await p.locator("video").all()) {
    await v.evaluate(async (v) => {
      await v.play();
      v.pause();
    });
    assert(await v.evaluate((v) => v.duration > 45));
  }
  for (const btn of await p.locator("#figure button").all()) await btn.click();
  for (const btn of await p.locator("#report .switch button").all()) {
    await btn.click();
    await p.locator(".picture").click();
    await p.locator("dialog img").evaluate((img) => img.decode());
    await p.keyboard.press("Escape");
  }
  for (const a of await p.locator("a[download]").all()) {
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      a.click(),
    ]);
    assert(
      fs
        .readFileSync(await download.path())
        .equals(
          fs.readFileSync("public/lp/gallery/" + download.suggestedFilename()),
        ),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Deliver navigation, results, layouts, dragging, films, pages and PDFs passed",
  );
} finally {
  await b.close();
}
