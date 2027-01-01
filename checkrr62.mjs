import { chromium } from "playwright";
import assert from "node:assert/strict";
import { study } from "./reports/cape-cod-pfas-2022/study.mjs";
import {
  mapModel,
  commonRows,
  band,
  peaks,
} from "./reports/cape-cod-pfas-2022/mapModel.mjs";
const sites = study(),
  model = mapModel(sites);
const samples = sites.flatMap((s) => s.profile);
assert.equal(model.chemicals.length, 28);
assert.equal(samples.length, 71);
assert.equal(Object.values(model.counts).filter(Boolean).length, 17);
let comparisons = 0;
for (const key of model.chemicals) {
  for (const site of sites) {
    assert(site.profile.every((r) => r.results[key].length >= 5));
    const hits = site.profile.filter((r) => r.results[key][1] === "");
    const max = Math.max(...hits.map((r) => Number(r.results[key][0])));
    assert.deepEqual(
      peaks(site, key),
      hits.filter((r) => Number(r.results[key][0]) === max),
    );
  }
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 5; j++) {
      const pair = [i, j];
      const selected = commonRows(sites, pair);
      for (const [a, b] of selected) {
        assert(Math.abs(a.depth - b.depth) < 1.2);
        const state = {
          ...model.initial(1),
          pair,
          focus: j,
          step: band(a),
          chemical: key,
        };
        assert.deepEqual(model.parse(model.serialize(state)), state);
        const { story } = model.describe(state);
        for (const row of [a, b]) {
          const [v, q] = row.results[key];
          assert(
            story.includes(row.depth) && story.includes(q + v + " ng/L"),
            story,
          );
        }
        comparisons++;
      }
    }
}
assert.deepEqual(
  model.parse("#map-depths?compound=bad&pair=213,213&depth=999"),
  model.initial(1),
);
console.log(
  "Checked 1,988 results and",
  comparisons,
  "compound and depth comparisons",
);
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
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(8500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const q = (s) => p.locator(s),
    pick = (k) => q(".allChem select").selectOption(k);
  async function checkFit() {
    const collisions = await q(".mapSheet").evaluate((m) => {
      const issues = [];
      const pins = [...m.querySelectorAll(".wellTag")].map((el) =>
        el.getBoundingClientRect(),
      );
      for (const el of m.querySelectorAll(
        ".dataSlip,.mapTools,.explorerBar,.keyList,.finding62,.fieldRow,.chemLine,.depthLine",
      )) {
        if (el.scrollWidth > el.clientWidth + 1) issues.push(el.className);
        if (el.matches(".dataSlip")) {
          const a = el.getBoundingClientRect();
          if (
            pins.some(
              (b) =>
                a.left < b.right &&
                b.left < a.right &&
                a.top < b.bottom &&
                b.top < a.bottom,
            )
          )
            issues.push(el.className);
        }
      }
      return issues;
    });
    assert.deepEqual(collisions, [], p.url() + " " + collisions);
  }
  for (const width of [1360, 900, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    await p.goto(base + "#analytical-map");
    await q(".mapSheet").waitFor();
    await p.evaluate(() => document.fonts.ready);
    if (width === 1360)
      for (const k of model.chemicals) {
        await pick(k);
        const cards = await q(".peakBtn").allInnerTexts();
        assert.equal(cards.length, 5);
        sites.forEach((s, i) => {
          const peak = peaks(s, k)[0];
          assert(
            peak
              ? cards[i].includes(peak.depth) &&
                  cards[i].includes(peak.results[k][0])
              : cards[i].includes("No detections"),
          );
        });
        await checkFit();
      }
    await pick("PFNA");
    await q(".wellTag").first().click();
    assert.equal(await q(".tieLink").count(), 2);
    assert.match(await q(".finding62").innerText(), /66.31, 76.32, and 86.36/);
    await q(".tieLink").last().click();
    await q(".lab[open]").waitFor();
    assert.match(await q(".lab").innerText(), /86.36 ft/);
    await p.keyboard.press("Escape");
    await pick("11Cl.PF3OUdS");
    await checkFit();
    await q(".customize").click();
    await q(".hitsOnly input").check();
    await q(".emptyPeaks").click();
    await q(".noPeak").first().click();
    await q(".chemLine .resultLink").first().click();
    await q(".lab[open]").waitFor();
    assert.match(await q(".lab").innerText(), /Not reported/);
    await p.keyboard.press("Escape");
    await q('[aria-label="Reset map"]').click();
    await q(".mapModes button").nth(1).click();
    await q(".pairTools button").nth(2).click();
    await pick("PFOA");
    assert.match(
      await q(".finding62").innerText(),
      /12.6 ng\/L at 211.*<1.9 ng\/L at 214/,
    );
    await q(".customize").click();
    await q(".hitsOnly input").check();
    assert.equal(await q(".match .omitted").count(), 1);
    await q(".hitsOnly input").uncheck();
    const controls = q(".fieldRow select");
    await controls.nth(0).selectOption("2");
    await controls.nth(1).selectOption("4");
    await controls.nth(2).selectOption("17");
    assert.equal(await controls.nth(2).locator("option[value='6']").count(), 0);
    await pick("11Cl.PF3OUdS");
    await checkFit();
    await q(".mapModes button").last().click();
    await q(".wellTag").first().click();
    await q(".keyList select").selectOption("PFNA");
    assert.equal(await q(".keyList button").count(), 5);
    assert(await q(".keyList select").isDisabled());
    await controls.nth(1).selectOption("116.39");
    await controls.nth(2).selectOption("96.37");
    await checkFit();
    const story = await q(".finding62").innerText(),
      table = await q(".chemLine").allTextContents();
    await q(".copyView").click();
    await q(".copyView").getByText("Copied").waitFor();
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      p.url(),
    );
    await p.reload();
    await q(".chemLine").first().waitFor();
    assert.deepEqual(await q(".chemLine").allTextContents(), table);
    assert.equal(await q(".finding62").innerText(), story);
    await q('[aria-label="Reset map"]').click();
    await q(".customize").click();
    await q(".buildBox").click();
    assert.match(await q(".chosenKeys").innerText(), /212/);
    await q('[aria-label="Reset map"]').click();
    assert.equal(p.url(), base + "#analytical-map");
    console.log("Explorer, share and findings passed", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
