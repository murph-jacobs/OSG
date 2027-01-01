import { chromium } from "playwright";
import assert from "node:assert/strict";
import { study } from "./reports/cape-cod-pfas-2022/study.mjs";
const url = new URL(
  "reports/cape-cod-pfas-2022/",
  process.env.OSG_URL || "http://127.0.0.1:4791/OSG/",
).href;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const find = (q) => p.locator(q);
  const rows = study().flatMap((s) =>
    s.profile.map((r) => ({ ...r, number: s.number })),
  );
  assert.equal(rows.length, 71);
  await p.goto(url + "#section");
  await find(".theatre").waitFor();
  for (const width of [1400, 901, 390, 320]) {
    await p.setViewportSize({ width, height: 850 });
    for (const [i, values] of [
      ["343", "342"],
      ["343", "342"],
      ["475 d", "1.9", "120"],
      ["<1.8", "<1.8"],
      ["9.1", "3"],
    ].entries()) {
      await find(".stops button").nth(i).click();
      assert.deepEqual(
        await find(".picks strong").allTextContents(),
        values.map((x) => x + " ng/L"),
      );
      const geometry = await find(".bead").evaluateAll((nodes) =>
        nodes.map((n) => [
          n.offsetLeft,
          n.offsetTop,
          n.offsetParent.clientWidth,
          n.offsetParent.clientHeight,
          n.ariaLabel,
        ]),
      );
      assert.equal(geometry.length, 71);
      const origin = {};
      geometry.forEach(([x, y, w, h, label], j) => {
        const {
          number,
          depth,
          pfos: [v, q, f],
        } = rows[j];
        assert.equal(
          label,
          number +
            " · " +
            depth +
            " ft · " +
            q +
            v +
            (f ? " " + f : "") +
            " ng/L",
        );
        assert(x >= 18 && x <= w - 18 && y >= 10 && y < h - 10);
        origin[number] ??= y - 2 * depth;
        assert(Math.abs(y - origin[number] - 2 * depth) < 1.01);
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await find(".halo").first().click();
      await find("dialog[open]").waitFor();
      if (i === 2)
        assert.match(await find("dialog.lab[open]").innerText(), /Dilution/);
      await p.keyboard.press("Escape");
    }
    await find(".picks button").last().click();
    assert.equal(
      await find("dialog[open] dd").first().textContent(),
      "413817070303009",
    );
    await p.keyboard.press("Escape");
    console.log("All five views and geometry passed", width);
  }
  await p.reload();
  await find("#section .stops button:last-child[aria-pressed=true]").waitFor();
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await find(".tour button").nth(1).click();
  await p.waitForURL("**/#section-shallow", { timeout: 14000 });
  await find(".tour button").nth(1).click();
  assert.match(await find(".tour").innerText(), /Play tour/);
  assert.deepEqual(errors, []);
  console.log("Deep link, guided advance and pause passed");
} finally {
  await browser.close();
}
