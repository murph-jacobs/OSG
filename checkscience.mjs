import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.OSG_URL || "http://127.0.0.1:19838/OSG/";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const pf of [false, true]) {
    const p = await browser.newPage({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message.slice(0, 100));
    });
    p.setDefaultTimeout(40000);
    const shot = (n) =>
      p.screenshot({
        path:
          (process.env.SHOTS || "/tmp/") + (pf ? "PFAS" : "Cape") + n + ".jpg",
      });
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).first();
    const header = p.locator("header .smTrigger").first(),
      card = p.locator(".smPopup");
    async function check(id) {
      await card.waitFor();
      assert.equal(await card.locator("select").inputValue(), id);
      const r = await card.boundingBox();
      assert(
        r.x >= 0 &&
          r.y >= 0 &&
          r.x + r.width <= p.viewportSize().width &&
          r.y + r.height <= p.viewportSize().height,
      );
      assert(
        (await card.locator("a").getAttribute("href")).includes("/methods/#"),
      );
    }
    const esc = async () => {
      await p.keyboard.press("Escape");
      await card.waitFor({ state: "hidden" });
    };
    await p.goto(base + (pf ? "pfas/" : "app.html"), {
      waitUntil: "domcontentloaded",
    });
    await header.hover();
    await check(pf ? "screen" : "map");
    await header.click();
    await p.mouse.move(30, 600);
    await p.waitForTimeout(450);
    await check(pf ? "screen" : "map");
    await shot("Map");
    const [tab] = await Promise.all([
      p.waitForEvent("popup"),
      card.locator("a").click(),
    ]);
    await tab.locator(pf ? "#screen h2" : "#maps h2").waitFor();
    assert(tab.url().endsWith(pf ? "methods/#screen" : "methods/#maps"));
    await tab.close();
    await card.locator("select").selectOption("vertical");
    await check("vertical");
    await esc();
    if (pf) {
      await p.getByLabel("Map meaning").selectOption("Hazard Index");
      await header.click();
      await check("mixture");
      await shot("HI");
      await esc();
      await p.getByLabel("Medium", { exact: true }).selectOption("LK");
      await header.click();
      await check("concentration");
      await esc();
      await p.getByLabel("Medium", { exact: true }).selectOption("GW");
    } else {
      const map = p
        .locator(".rail")
        .getByRole("button", { name: "Map", exact: true });
      if ((await map.getAttribute("aria-pressed")) !== "true")
        await map.click();
      const gw = p.getByLabel("Groundwater elevation contours", {
        exact: true,
      });
      await gw.check();
      await p.waitForTimeout(900);
      await button("Surface method").click();
      await check("water");
      await shot("Survey");
      await card.locator("summary").click();
      assert.equal(await card.locator(".smWells>div").count(), 9);
      await esc();
      await header.click();
      await check("water");
      await esc();
      await gw.uncheck();
      await button("Analysis").click();
      await button("Interpolation method").click();
      await check("plume");
      await esc();
      await button("Trend analysis").click();
      await button("Trend method").click();
      await check("trends");
      await esc();
      await p.waitForTimeout(450);
      assert.equal(await card.count(), 0);
      await button("Analysis").click();
    }
    for (const name of ["3D", "Split", "2D"]) {
      await button(name).click();
      await header.focus();
      await p.keyboard.press("Enter");
      await card.waitFor();
      await esc();
    }
    if (pf) await button("Flight Studio").click();
    else
      await p
        .locator(".syncbar button")
        .filter({ hasText: "Flight Studio" })
        .click();
    await p.locator(".flHead .smTrigger").click();
    await check(pf ? "flight" : "nitrate");
    await shot("Flight");
    await esc();
    await button("Exit flight").click();
    for (const width of [1100, 800, 580, 390, 320]) {
      await p.setViewportSize({ width, height: 700 });
      await header.click();
      await card.waitFor();
      const overflow = await p
        .locator("header")
        .first()
        .evaluate((el) => el.scrollWidth - innerWidth);
      assert(overflow <= 1, String(width));
      if (width === 390 || overflow > 1) await shot(width);
      await esc();
    }
    assert.deepEqual(errors, []);
    await p.close();
    console.log(pf ? "PFAS passed" : "Cape passed");
  }
} finally {
  await browser.close();
}
