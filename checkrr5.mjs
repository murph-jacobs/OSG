import { chromium } from "playwright";
import assert from "node:assert/strict";
import { study } from "./reports/cape-cod-pfas-2022/study.mjs";
const cases = study()
  .flatMap((s) => s.profile)
  .filter((r) => r.hi);
assert.deepEqual(
  cases.map((r) => [r.depth, r.hi.lower, r.hi.upper]),
  [
    ["106.38", "0.64", "1.241"],
    ["56.75", "0.51", "1.0509"],
    ["106.82", "0.7", "1.2409"],
    ["106.97", "0.67", "1.23095"],
    ["106.19", "0.64", "1.1809"],
    ["116.18", "0.67", "1.24095"],
  ],
);
const url = new URL(
  "reports/cape-cod-pfas-2022/",
  process.env.OSG_URL || "http://127.0.0.1:4791/OSG/",
).href;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ ignoreHTTPSErrors: true });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const find = (q) => p.locator(q);
  await p.goto(url + "#screening");
  await find(".gauge").waitFor();
  await p.evaluate(() => document.fonts.ready);
  assert.deepEqual(await find(".counts strong").allTextContents(), [
    "28",
    "37",
    "6",
  ]);
  await find(".calc summary").click();
  for (const width of [1400, 1041, 901, 390, 320]) {
    await p.setViewportSize({ width, height: 840 });
    for (const { id, hi } of cases) {
      await find(".hi select").selectOption(id);
      assert.equal(
        await find(".bounds strong").textContent(),
        hi.lower + " ≤ HI < " + hi.upper,
      );
      assert.deepEqual(
        await find(".parts strong").allTextContents(),
        hi.components.map((c) => c.remark + c.upper),
      );
      assert((await find(".calc").innerText()).includes(id));
      assert(
        await p.evaluate(() => {
          const box = (q) => document.querySelector(q).getBoundingClientRect();
          const range = box(".unknown"),
            line = box(".threshold").x + box(".threshold").width / 2,
            end = box(".end"),
            label = box(".endPoint");
          return (
            range.left < line &&
            range.right > line &&
            (end.left > label.right || end.bottom < label.top) &&
            document.documentElement.scrollWidth <= innerWidth
          );
        }),
      );
      await find(".hiToggle button").first().click();
      assert.equal(await find(".bounds strong").textContent(), hi.lower);
      assert.equal(await find(".endPoint").count(), 0);
      await find(".hiToggle button").last().click();
    }
    console.log("Six ranges, contribution tables and both views passed", width);
  }
  await find(".nextGrid a").nth(1).click();
  await find(".stops button:last-child[aria-pressed=true]").waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
