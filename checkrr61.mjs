import assert from "node:assert/strict";
import { chromium } from "playwright";
import { study } from "./reports/cape-cod-pfas-2022/study.mjs";

const sites = study();
const base = new URL(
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(8000);
  const map = p.locator(".mapSheet");
  const modes = map.locator(".mapModes button");
  const lab = p.locator("dialog.lab[open]");
  async function geometry() {
    await p.waitForFunction(() => {
      const frame = document.querySelector(".plotFrame");
      return (
        frame &&
        frame.querySelector("img")?.naturalWidth === 3000 &&
        frame.offsetWidth >= 790 === !!frame.querySelector("polyline")
      );
    });
    await p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
    const collisions = await map.evaluate((m) => {
      const nodes = [
        ...m.querySelectorAll(
          ".wellTag,.dataSlip,.arrowN,.mapScale,.mapCredit",
        ),
      ];
      const problems = [];
      for (const [i, el] of nodes.entries()) {
        const a = el.getBoundingClientRect();
        if (
          a.left < 0 ||
          a.right > innerWidth + 1 ||
          el.scrollWidth > el.clientWidth + 2
        )
          problems.push(el.className);
        for (const other of nodes.slice(i + 1)) {
          const b = other.getBoundingClientRect();
          if (
            a.left < b.right &&
            a.right > b.left &&
            a.top < b.bottom &&
            a.bottom > b.top
          )
            problems.push(el.className + " / " + other.className);
        }
      }
      return problems;
    });
    assert.deepEqual(
      collisions,
      [],
      p.url() + " " + p.viewportSize().width + " " + collisions,
    );
  }
  async function record(button, id) {
    await button.click();
    await lab.waitFor();
    assert((await lab.innerText()).includes(id));
    await p.keyboard.press("Escape");
    await lab.waitFor({ state: "hidden" });
  }
  await p.goto(base + "#analytical-map");
  await p.evaluate(() => document.fonts.ready);
  for (const width of [1360, 900, 390, 320]) {
    await p.setViewportSize({ width, height: 850 });
    await modes.first().click();
    await geometry();
    assert.equal(await map.locator(".dataSlip").count(), width > 800 ? 5 : 1);
    for (const [i, s] of sites.entries()) {
      await map.locator(".wellTag").nth(i).click();
      const chosen = map.locator(".chosen .peakBtn");
      assert((await chosen.innerText()).includes(s.peak.depth));
      assert((await chosen.innerText()).includes(s.peak.pfos[0]));
      if (i === 1) assert((await chosen.innerText()).includes("(d)"));
      await record(chosen, s.peak.id);
    }
    await modes.nth(1).click();
    await geometry();
    assert.equal(p.url(), base + "#map-depths");
    for (const [i, row] of [
      ["153", "342"],
      ["343", "138"],
      ["186", "1.3 n"],
    ].entries()) {
      await map.locator(".pairTools button").nth(i).click();
      assert.deepEqual(
        await map.locator(".depthLine.match .resultLink").allTextContents(),
        row,
      );
    }
    await record(
      map.locator(".slip214 .match .resultLink"),
      sites[3].profile.find((r) => r.depth === "96.94").id,
    );
    await modes.nth(2).click();
    await geometry();
    assert.deepEqual(
      await map.locator(".chemLine button.match").allTextContents(),
      ["◆ 342", "◆ 53.6", "◆ 318"],
    );
    await map.locator(".mapActions button").last().click();
    await p.locator(".mapDialog[open]").waitFor();
    await geometry();
    await record(
      map.locator(".chemLine button.match").last(),
      sites[3].profile.find((r) => r.depth === "56.82").id,
    );
    await p.locator(".mapDialog[open]").waitFor();
    await map.locator(".mapActions button").first().click();
    await geometry();
    await p.keyboard.press("Escape");
    await p.locator(".mapDialog[open]").waitFor({ state: "hidden" });
    assert.equal(p.url(), base + "#analytical-map");
    console.log("Figure 1A passed", width);
  }
  for (const [i, hash] of ["map-depths", "map-compounds"].entries()) {
    await p.goto(base + "#" + hash);
    await p.reload();
    await map.locator(".mode" + (i + 1)).waitFor();
    await p.waitForFunction(
      () => document.activeElement.id === "analytical-map",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
