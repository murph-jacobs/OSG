import assert from "node:assert/strict";
import { chromium } from "playwright";
import { study } from "./reports/cape-cod-pfas-2022/study.mjs";
import { mapModel } from "./reports/cape-cod-pfas-2022/mapModel.mjs";

const url = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
const report = new URL("reports/cape-cod-pfas-2022/", url).href;
const sites = study(),
  model = mapModel(sites);
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 860 },
  });
  const errors = [],
    requests = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => requests.push(r.url()));
  p.setDefaultTimeout(12000);
  await p.goto(url);
  const q = (sel) => p.locator(sel);
  assert(
    !requests.some((r) =>
      /reportPreview-|mapModel-|naip-aoc.jpg|samples.json/.test(r),
    ),
  );
  await q('.hero a[href="#reporting"]').click();
  await q(".rrMap").waitFor();
  await p.evaluate(async () => {
    await document.fonts.ready;
    await document.querySelector(".rrMap img").decode();
  });
  const href = (s) => q(s).evaluate((el) => el.href);
  assert.equal(await href(".rrActions .primary"), report);
  assert.equal(await href('footer a[href*="cape-cod-pfas"]'), report);
  assert.equal(
    await href(".rrActions [download]"),
    report + "SiteLens-PFAS-at-Depth.pdf",
  );
  assert.match(
    await q(".rrNote").innerText(),
    /342 ng\/L.*36.77 feet.*20.05 feet/,
  );
  const checkLayout = async () => {
    await p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
    const problems = await p.evaluate(() => {
      let problems = [];
      const nodes = Array.from(
        document.querySelectorAll(
          ".rrPoint,.rrSlip:not([hidden]),.rrNorth,.rrCredit,.rrScale",
        ),
      );
      const box = document.querySelector(".rrMap").getBoundingClientRect();
      const table = document.querySelector(".rrTable");
      if (table.clientWidth < 225) problems.push("narrow table");
      if (document.documentElement.scrollWidth > innerWidth)
        problems.push("page overflow");
      for (const el of document.querySelectorAll(
        "#navLinks a:not(.git),.rrRow,.rrColumns,.rrLocation,.rrToolbar,.rrTable,.rrSlip:not([hidden])",
      )) {
        if (
          el.scrollWidth > el.clientWidth + 1 ||
          el.scrollHeight > el.clientHeight + 1
        )
          problems.push("overflow " + el.outerHTML.slice(0, 55));
      }
      for (const [i, n] of nodes.entries()) {
        const a = n.getBoundingClientRect();
        if (
          a.left < box.left - 1 ||
          a.top < box.top - 1 ||
          a.right > box.right + 1 ||
          a.bottom > box.bottom + 1
        )
          problems.push("clipped " + n.className);
        for (const m of nodes.slice(i + 1)) {
          const c = m.getBoundingClientRect();
          if (
            a.left < c.right &&
            a.right > c.left &&
            a.top < c.bottom &&
            a.bottom > c.top
          )
            problems.push(n.innerText + " / " + m.innerText);
        }
      }
      return problems;
    });
    assert.deepEqual(
      problems,
      [],
      p.viewportSize().width + " " + problems.join(", "),
    );
  };
  for (const width of [
    1440, 1241, 1101, 1051, 971, 930, 768, 721, 720, 601, 600, 587, 586, 585,
    390, 320,
  ]) {
    await p.setViewportSize({ width, height: 870 });
    await checkLayout();
    if (width === 1440 || width === 320) {
      for (const [i, k] of ["PFOS", "PFOA", "PFHxS"].entries()) {
        await q(".rrChoices button").nth(i).click();
        for (const [j, site] of sites.entries()) {
          await q(width === 1440 ? ".rrSlip" : ".rrPoint")
            .nth(j)
            .click();
          await checkLayout();
          const chip = q(".rrSlip").nth(j);
          const max = site.profile
            .filter((r) => !r.results[k][1])
            .sort((a, b) => b.results[k][0] - a.results[k][0])[0];
          const [v, , flag] = max.results[k];
          assert((await chip.innerText()).includes(max.depth));
          assert(
            (await chip.innerText()).includes(
              v + " ng/L" + (flag ? " (" + flag + ")" : ""),
            ),
          );
          assert(
            (await q(".rrNote").innerText()).includes(
              k + " peaked at " + v + " ng/L",
            ),
          );
          const map = model.parse(new URL(await href(".rrOpen")).hash);
          assert.equal(map.chemical, k);
          assert.equal(map.focus, j);
          const table = model.parse(new URL(await href(".rrBox")).hash);
          assert.equal(table.focus, j);
          assert.deepEqual(await q(".rrColumns b").allTextContents(), [
            "ng/L",
            ...table.depths.map((d) => d + " ft"),
          ]);
          const comparison = model.parse(
            new URL(await href(".rrCompare")).hash,
          );
          assert.equal(comparison.step, 10);
          assert.equal(comparison.chemical, k);
          assert(comparison.pair.includes(j));
        }
      }
      await q(".rrNext button").last().click();
      assert.equal(await q(".rrLocation h3").innerText(), "MA-MIW 211");
      await q(".rrRow").first().click();
      await q(".rrPoint").nth(3).click();
    }
  }
  console.log(
    "All compounds and locations, mobile and desktop geometry passed",
  );
  await p.evaluate(() => scrollTo(0, 0));
  await q("#navToggle").click();
  await q('#navLinks a[href="#reporting"]').click();
  assert(await q("#navLinks").isHidden());
  await q(".rrRow").nth(1).click();
  assert.match(await q(".rrNote").innerText(), /53.6 ng\/L.*20.05 feet deeper/);
  const mapUrl = await href(".rrOpen"),
    boxUrl = await href(".rrBox"),
    compareUrl = await href(".rrCompare");
  await q(".rrOpen").click();
  await q(".mapSheet .slip214 .peakBtn").waitFor();
  assert.equal(p.url(), mapUrl);
  assert((await q(".mapSheet .slip214 .peakBtn").innerText()).includes("53.6"));
  await p.goto(boxUrl);
  await q(".mapSheet .mode2 .slip214").waitFor();
  assert.equal(await q(".chemLine button").count(), 6);
  await p.goto(compareUrl);
  await q(".mapSheet .mode1").waitFor();
  assert.deepEqual(await q(".depthLine.match .resultLink").allTextContents(), [
    "12.6",
    "<1.9",
  ]);
  await p.route("**/pfas/naip-aoc.jpg", (r) => r.abort());
  await p.goto(url + "#reporting");
  await q(".rrCredit").getByText("Location diagram").waitFor();
  assert.equal(await q(".rrPoint").count(), 5);
  assert.deepEqual(errors, []);
  console.log(
    "Mobile menu, handoff to three report views and image fallback passed",
  );
} finally {
  await b.close();
}
