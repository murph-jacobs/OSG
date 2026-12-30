import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
try {
  const p = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true,
  });
  const shot = async (name) => {
    await p.waitForTimeout(2000);
    await p.screenshot({
      path: (process.env.SHOTS || "docs/quick-start/images") + "/" + name + ".jpg",
      quality: 94,
    });
    console.log(name);
  };
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  p.setDefaultTimeout(60000);
  await p.goto(process.env.OSG_URL || "http://localhost:4791/OSG/");
  await p.locator(".hero .primary").click();
  await p.getByLabel("Cape Cod dataset").selectOption("pfas");
  await p.locator(".pfMark").first().waitFor();
  await click("Map");
  await shot("start");
  await p.getByText(/Explore 15 depths/).click();
  await p.locator(".pfInspect").waitFor();
  await p.waitForTimeout(2500);
  assert.equal(await p.locator(".pfPlot button").count(), 15);
  assert.match(
    await p.locator(".pfPlot button[aria-pressed=true]").innerText(),
    /343/,
  );
  await shot("split");
  await p.locator(".pfPlot button").first().click();
  assert.match(
    await p.locator(".pfPlot button[aria-pressed=true]").innerText(),
    /54/,
  );
  await p.locator(".pfInspect table").first().scrollIntoViewIfNeeded();
  await shot("sample");
  await click("2D");
  await click("Clear all");
  await click("Reports");
  await p.getByText("AOC 1 ·", { exact: false }).first().click();
  await shot("area");
  await click("Generate preview");
  await p.locator("[data-box]").first().waitFor();
  await p.waitForFunction(
    () => !document.querySelector(".pfProof").innerText.includes("Loading"),
  );
  assert.equal(await p.locator("[data-box]").count(), 24);
  await shot("proof");
} finally {
  await browser.close();
}
