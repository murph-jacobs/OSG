import assert from "node:assert/strict";
import { chromium } from "playwright";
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
  const page = await browser.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const find = (q) => page.locator(q);
  const [a, , , b, c] = study();
  for (const width of [1360, 901, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await page.goto(url + "#profiles-97");
    await find("#profiles .picked").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(await find("#profiles .picked b").allTextContents(), [
      "186",
      "1.3 n",
    ]);
    for (const [id, expected] of Object.entries({
      profiles: [
        ["342", "343"],
        ["153", "342"],
        ["343", "138"],
        ["186", "1.3 n"],
      ],
      compounds: [["342", "53.6", "318"], ["342"], ["53.6"], ["318"]],
      lower: [
        ["<1.8", "<1.8"],
        ["9.1", "3"],
        ["<1.8", "<1.8", "9.1", "3"],
      ],
    })) {
      const el = find("#" + id);
      for (const [i, values] of expected.entries()) {
        await el.locator(".choices button").nth(i).click();
        assert.deepEqual(
          await el.locator(".picked b").allTextContents(),
          values,
        );
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        const results = el.locator(".assay");
        const sites = id === "profiles" ? [a, b] : id === "lower" ? [c] : [b];
        const keys =
          id === "compounds"
            ? i
              ? [[null, "PFOS", "PFOA", "PFHxS"][i]]
              : ["PFOS", "PFOA", "PFHxS"]
            : ["PFOS"];
        const records = sites[0].profile.flatMap((_, n) =>
          sites.flatMap((s) => keys.map((k) => [s, s.profile[n], k])),
        );
        const shown =
          id === "lower" && i !== 2 ? records.slice(4, 10) : records;
        assert.deepEqual(
          await results.locator("b").allTextContents(),
          shown.map(([, r, k]) => {
            const [v, q, f] = r.results[k];
            return q + v + (f ? " " + f : "");
          }),
        );
        const trigger = el.locator(".picked").last();
        await trigger.click();
        const dialog = find("dialog[open]");
        await dialog.waitFor();
        const index = await trigger.evaluate((e) =>
          Array.from(e.closest(".plate").querySelectorAll(".assay")).indexOf(e),
        );
        const [site, row, key] = shown[index];
        const [v, q, flag, mdl, rl] = row.results[key];
        assert.equal(
          await dialog.locator("h3").textContent(),
          "MA-MIW " + site.number + " · " + key,
        );
        assert.equal(
          await dialog.locator(".labValue").textContent(),
          q + v + " ng/L",
        );
        assert.deepEqual(
          (await dialog.locator("dd").allTextContents()).slice(0, 5),
          [
            row.id,
            row.time.slice(0, 2) + ":" + row.time.slice(2) + " local",
            site.lab,
            mdl + " ng/L",
            rl + " ng/L",
          ],
        );
        await page.keyboard.press("Escape");
        assert(await trigger.evaluate((e) => e === document.activeElement));
      }
    }
    await page.reload();
    await find("#lower .gap").waitFor();
    assert.equal(await find("#lower .assay").count(), 13);
    console.log(
      "Checked profiles, compounds, deeper samples and records",
      width,
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
