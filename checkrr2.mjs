import { chromium } from "playwright";
import assert from "node:assert/strict";
import { study } from "./reports/cape-cod-pfas-2022/study.mjs";

const url = new URL(
  "reports/cape-cod-pfas-2022/",
  process.env.OSG_URL || "http://127.0.0.1:4791/OSG/",
).href;
const sites = study();
assert.deepEqual(
  sites.map((s) => [
    s.number,
    s.day,
    s.count,
    s.hits,
    s.peak.pfos.slice(0, 3),
    s.peak.depth,
  ]),
  [
    [211, "19", 15, 12, ["343", "", ""], "76.32"],
    [212, "21", 14, 10, ["475", "", "d"], "26.71"],
    [213, "21", 14, 6, ["173", "", ""], "37.05"],
    [214, "20", 15, 10, ["342", "", ""], "36.77"],
    [215, "20", 13, 6, ["223", "", ""], "46.09"],
  ],
);
const six = ["66.5", "<1.8", "<1.8", "9.1", "3", "<1.9"];
assert.deepEqual(
  sites[4].sequence.map((s) => s.pfos[1] + s.pfos[0]),
  six,
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const errors = [];
try {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const find = (q) => p.locator(q);
  const click = (q) => find(q).click();
  const texts = (q) => find(q).allTextContents();
  const ready = async () => {
    await find("h1").waitFor();
    await p.evaluate(() => document.fonts.ready);
  };
  const at = async (id) =>
    p.waitForFunction((id) => document.activeElement.id === id, id);
  const fits = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Horizontal overflow",
    );
  const selected = async (s) => {
    await find(".studyMap [aria-pressed=true]")
      .filter({ hasText: String(s.number) })
      .waitFor();
    assert.equal(await find(".card h3").textContent(), "MA-MIW " + s.number);
    assert.equal(await find("tr.selected a").textContent(), String(s.number));
    assert.equal(new URL(p.url()).hash, "#location-" + s.number);
    assert.equal(
      await find(".maxBox strong").textContent(),
      s.peak.pfos[0] + " ng/L",
    );
    assert.equal(await find(".maxBox b").count(), Number(s.number === 212));
    assert.doesNotMatch(
      await find(".card").innerText(),
      /47\.07|vertical reference|needs review/i,
    );
  };
  await p.goto(url);
  await ready();
  assert.doesNotMatch(
    await find("main").innerText(),
    /needs review|review remains open/i,
  );
  assert.match(
    await find("#sources").textContent(),
    /168 ng\/L.*47\.07 feet.*MA-MIW 213.*9\.97 feet.*excludes this sample from elevation comparisons/s,
  );
  assert.equal(
    await find(".photo")
      .first()
      .evaluate((el) => el.naturalWidth),
    3000,
  );
  assert.deepEqual(await texts("tfoot [data-title]"), ["71", "44", "27"]);
  for (const width of [1360, 901, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 820 });
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
    await fits();
    assert.equal(await find(".coverMap .pair").count(), 2);
    assert(
      await p.evaluate(() => {
        const box = document.querySelector(".intro").getBoundingClientRect();
        return Array.from(document.querySelectorAll(".pinLabel")).every(
          (el) => {
            const rect = el.getBoundingClientRect(),
              map = el.closest(".map").getBoundingClientRect();
            return (
              rect.left >= map.left &&
              rect.right <= map.right &&
              rect.top >= map.top &&
              rect.bottom <= map.bottom &&
              (rect.top >= box.bottom || rect.left > box.right)
            );
          },
        );
      }),
      "Map labels must fit at " + width,
    );
    if (width <= 900) {
      await click(".menu");
      await p.keyboard.press("Escape");
      assert.equal(await find("nav").isVisible(), false);
      await click(".menu");
    }
    await click('nav a[href="#overview"]');
    await at("overview");
    await click(".cover .action");
    await at("findings");
    await find(".comparison").waitFor();
    assert.equal(await find(".dot").count(), 30);
    assert.deepEqual(await texts(".bubble strong"), ["343 ng/L", "342 ng/L"]);
    await click(".split .action");
    await find(".sequence").waitFor();
    assert.deepEqual(await texts(".reading strong"), six);
    const focus = () => texts(".emphasis span:first-child");
    assert.deepEqual(await focus(), ["76.16", "86.17"]);
    await find(".detailLink").press("Enter");
    assert.deepEqual(await focus(), ["96.18", "106.19"]);
    assert.deepEqual(await texts(".reading strong"), six);
    await fits();
    await click(".detailLink");
    assert.deepEqual(await focus(), ["76.16", "86.17"]);
    await click(".split .action");
    await at("study");
    for (const [i, s] of sites.entries()) {
      await find(".coverMap .pinLabel").nth(i).click();
      await at("locations");
      await selected(s);
      await click(".card summary");
      assert.deepEqual(await texts(".card details dd"), [
        s.peak.id,
        s.peak.time.slice(0, 2) + ":" + s.peak.time.slice(2),
        s.lab,
        s.peak.pfos[3] + " ng/L",
        s.peak.pfos[4] + " ng/L",
        i === 1 ? "d · Dilution" : "None",
      ]);
      await fits();
      await click('[aria-label="Next location"]');
      await selected(sites[(i + 1) % 5]);
      assert.equal(await find(".card details[open]").count(), 0);
      await find(".studyMap .pinLabel").nth(i).click();
      await selected(s);
      const row = find("tbody tr").nth(i);
      assert.deepEqual(await row.locator("td").allTextContents(), [
        "Sep " + s.day,
        String(s.count),
        String(s.hits),
        String(s.count - s.hits),
        s.peak.pfos[0] + (i === 1 ? " d" : ""),
        s.peak.depth,
      ]);
      await row.locator("td").last().click();
      await at("locations");
      await selected(s);
    }
    await click("footer a[href='#overview']");
    await at("overview");
    console.log(
      "Checked findings, map, sampling table, records and navigation at",
      width,
    );
  }
  await p.goto(url + "#location-213");
  await p.reload();
  await at("locations");
  await selected(sites[2]);
  await p.goto(url + "#detections");
  await p.reload();
  await at("findings");
  assert.deepEqual(await texts(".emphasis strong"), ["9.1", "3"]);
  await click('.switch a[href="#findings"]');
  await find(".comparison").waitFor();
  await p.goBack();
  await find(".sequence").waitFor();
  assert.deepEqual(await texts(".emphasis strong"), ["9.1", "3"]);
  await p.route("**/naip-aoc.jpg", (route) => route.abort());
  await p.reload();
  await find(".studyMap .mapBase")
    .filter({ hasText: "Imagery unavailable" })
    .waitFor();
  await click(".coverMap .pin:last-of-type");
  await selected(sites[4]);
  assert.deepEqual(errors, []);
  console.log("Deep links, history and missing imagery passed", url);
} finally {
  await browser.close();
}
