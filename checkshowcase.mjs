import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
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
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  p.setDefaultTimeout(18000);
  for (const [i, id] of ["flight", "mixture", "curtain"].entries()) {
    await p.goto(base);
    const link = p.locator(".updates a").nth(i);
    const name = await link.locator("strong").innerText();
    await link.click();
    await p.locator("h1").waitFor();
    assert.equal(await p.locator("h1").innerText(), name.trim());
    for (const width of [1440, 375]) {
      await p.setViewportSize({ width, height: 900 });
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((img) => img.decode()));
      });
      await p.screenshot({
        path: "/tmp/" + id + width + ".jpg",
        fullPage: true,
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    if (!i) {
      await p.locator("video").evaluate((v) => {
        v.textTracks[0].mode = "hidden";
        return v.play();
      });
      await p.waitForFunction(() => {
        let v = document.querySelector("video");
        return v.currentTime > 0.1 && v.textTracks[0].cues?.length === 9;
      });
      await p.locator("video").evaluate((v) => v.pause());
      await p.locator(".switch button").last().click();
      assert.match(await p.locator(".reading").innerText(), /997/);
    } else if (i === 1) {
      const choices = p.locator(".switch button");
      assert.deepEqual(await choices.allTextContents(), [
        "Above benchmark",
        "Below benchmark",
        "Unresolved limits",
      ]);
      assert.equal(await choices.first().getAttribute("aria-pressed"), "true");
      for (const [j, expected] of ["13.1029", "0.1959", "0.852"].entries()) {
        await choices.nth(j).click();
        assert(
          (await p.locator(".sample small").first().innerText()).includes(
            ["340-M01-03RT", "722-M01-01PT", "346-M02-15W"][j],
          ),
        );
        assert((await p.locator(".hiNumber").innerText()).includes(expected));
      }
      await p.locator("summary").click();
      await p.locator("details[open]").waitFor();
    } else {
      await p.locator(".switch button").first().click();
      assert.match(
        await p.locator(".picture img").first().getAttribute("src"),
        /dots.webp/,
      );
    }
    if (i !== 1) {
      await p.locator(".picture").first().click();
      await p.locator("dialog[open]").waitFor();
      await p.keyboard.press("Escape");
    }
    await p.getByText("View scientific methods", { exact: false }).click();
    await p
      .locator("#" + id + " h2")
      .first()
      .waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(650);
    const y = await p
      .locator("#" + id + " h2")
      .first()
      .evaluate((h) => h.getBoundingClientRect().top);
    console.log(id, name, y);
    assert(y > 40 && y < 500);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
