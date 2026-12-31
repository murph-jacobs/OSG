import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 950 },
  });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  const goto = (path) => p.goto(base + path, { waitUntil: "domcontentloaded" });
  await goto("methods/");
  await p.waitForSelector("#pair");
  await p.evaluate(() => document.fonts.ready);
  const txt = (s) => p.locator(s).innerText();
  const shot = (n) => p.screenshot({ path: "/tmp/sm-" + n + ".png" });
  await shot("home");
  assert.equal(await p.locator("article").count(), 20);
  assert.equal(await p.locator("nav a").count(), 20);
  if (process.argv.includes("--print")) {
    assert(base.startsWith("http://127.0.0.1:"));
    await p.evaluate(() => {
      for (const a of document.links)
        if (!a.getAttribute("href").startsWith("#"))
          a.href = a.href.replace(
            location.origin,
            "https://murph-jacobs.github.io",
          );
    });
    await p.pdf({
      path: "dist/methods/SiteLens-Methods.pdf",
      preferCSSPageSize: true,
      printBackground: true,
      outline: true,
      tagged: true,
    });
  } else {
    for (const file of ["SiteLens-Methods.pdf", "holdouts.csv"]) {
      const [download] = await Promise.all([
        p.waitForEvent("download", { timeout: 45000 }),
        p.locator('a[download][href="./' + file + '"]').click(),
      ]);
      assert.equal(await download.failure(), null);
      assert(
        fs
          .readFileSync(await download.path())
          .equals(fs.readFileSync("dist/methods/" + file)),
        file,
      );
    }
  }
  await p.locator('nav [href="#validation"]').click();
  assert.match(await txt("#pair"), /43.6/);
  await shot("test");
  for (const [chem, mode, result] of [
    ["Nitrate", "single", "1 / 7"],
    ["Nitrate", "pairs", "0 / 3"],
    ["Chloride", "single", "37 / 46"],
    ["Chloride", "pairs", "7 / 13"],
  ]) {
    await p.selectOption("#chem", chem);
    await p.selectOption("#mode", mode);
    assert((await txt("#plot")).includes(result));
  }
  for (const [index, value] of [
    "unresolved",
    "at or below",
    "above",
    "Unavailable",
  ].entries()) {
    await p.selectOption("#example", { index });
    assert((await txt("#hi")).includes(value));
  }
  await p.selectOption("#well", { index: 8 });
  assert.match(await txt("#head"), /47.12/);
  assert.equal(await p.locator("#tin polygon[fill=none]").count(), 3);
  for (const el of await p.locator("#checks input").all()) await el.check();
  assert.match(await txt("#count"), /^14 of 14/);
  await p.locator('nav [href="#water"]').click();
  await shot("water");
  for (const width of [1024, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 830 });
    if (width < 960) {
      await p.selectOption("#jump", "water");
      await p.selectOption("#jump", "validation");
      await p.waitForFunction(
        () =>
          Math.abs(
            document.querySelector("#validation").getBoundingClientRect().top -
              135,
          ) < 3,
      );
    }
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + width,
    );
    if (width === 390) await shot("phone");
  }
  await goto("");
  for (const width of [320, 375, 550, 600, 768, 812, 960, 1120, 1440]) {
    await p.setViewportSize({ width, height: 860 });
    await p.locator('nav a[href="./methods/"]').waitFor();
    assert(
      await p.evaluate(() =>
        [...document.querySelectorAll("nav a")].every(
          (a) => a.getBoundingClientRect().right <= innerWidth + 1,
        ),
      ),
      "landing " + width,
    );
  }
  await p.locator('nav a[href="./methods/"]').click();
  await p.waitForSelector("#pair");
  await goto("docs/");
  await p
    .locator('a[href="../methods/"]')
    .first()
    .waitFor({ state: "attached" });
  assert.deepEqual(errors, []);
  console.log(
    "Methods controls, chapter navigation, layout and entry links passed",
  );
} finally {
  await browser.close();
}
