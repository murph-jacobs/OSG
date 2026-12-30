import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ ignoreHTTPSErrors: true });
  p.setDefaultTimeout(12000);
  p.on("pageerror", console.error);
  const base = process.env.OSG_URL || "http://localhost:4791/OSG/";
  const button = (name) => p.getByRole("button", { name, exact: true });
  const responsive = async () => {
    for (const width of [320, 375, 460, 621, 780, 961, 1151, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      await p.evaluate(() => document.fonts.ready);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Overflow " + width + " " + p.url(),
      );
    }
  };
  await p.goto(base);
  await responsive();
  await p.getByText("User Guide", { exact: true }).click();
  await p.locator("main h1").waitFor();
  await p.evaluate(() =>
    Promise.all(
      Array.from(document.images, (i) => {
        i.loading = "eager";
        return i.decode();
      }),
    ),
  );
  await p.screenshot({ path: "/tmp/ugdesktop.jpg" });
  assert.equal(await p.locator("section").count(), 6);
  await responsive();
  await p.locator(".shot").first().click();
  await button("Zoom in").click();
  await p.waitForTimeout(250);
  assert(
    await p.locator(".pan").evaluate((el) => el.scrollWidth > el.clientWidth),
  );
  await button("Fit").click();
  await p.keyboard.press("Escape");
  for (const [q, id] of [
    ["how do I pan underground", "cameras"],
    ["why are my locations missing", "missing"],
    ["red numbers", "markers"],
    ["move leader line", "leaders"],
  ]) {
    await button("Search documentation").click();
    await p.locator("input").fill(q);
    console.log(q, await p.locator(".results a").first().innerText());
    await p.keyboard.press("Enter");
    await p.waitForURL("**/" + id);
    await p.locator("#" + id).waitFor();
  }
  await p.setViewportSize({ width: 375, height: 810 });
  await p.goto(base + "SiteLens-Quick-Start.html");
  await p.waitForURL("**/docs/");
  await p.setViewportSize({ width: 375, height: 810 });
  await p.locator("main h1").waitFor();
  assert.equal(await p.locator("nav").count(), 0);
  await p.screenshot({ path: "/tmp/ugphone.jpg" });
  await button("Toggle navigation").click();
  await p.getByText("Maps and 3D", { exact: true }).first().click();
  await p.waitForURL("**/#navigation");
  const [pdf] = await Promise.all([
    p.waitForEvent("download"),
    p.locator("main a[download]").click(),
  ]);
  assert.equal(await pdf.failure(), null);
  const stream = await pdf.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  assert.equal(Buffer.concat(chunks).toString("ascii", 0, 4), "%PDF");
  if (process.env.GUIDE_COPY) await pdf.saveAs(process.env.GUIDE_COPY);
  console.log("Guide checks passed");
} finally {
  await b.close();
}
