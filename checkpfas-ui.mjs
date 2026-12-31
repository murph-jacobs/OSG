import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 1040 } });
  p.setDefaultTimeout(14000);
  if (process.env.SYSTEM_CA)
    await p.route(
      /^https:\/\/(server\.arcgisonline\.com|basemaps\.cartocdn\.com)\//,
      async (route) => {
        try {
          const response = await fetch(route.request().url(), {
            signal: AbortSignal.timeout(10000),
          });
          if (!response.ok) console.log(response.status, route.request().url());
          await route.fulfill({
            status: response.status,
            headers: { "access-control-allow-origin": "*" },
            contentType: response.headers.get("content-type") || "image/jpeg",
            body: Buffer.from(await response.arrayBuffer()),
          });
        } catch {
          await route.abort().catch(() => {});
        }
      },
    );
  const errors = [];
  p.on("requestfailed", (r) => {
    if (r.failure().errorText !== "net::ERR_ABORTED")
      console.log(r.failure().errorText, r.url().slice(0, 75));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Failed to load"))
      console.log(m.text().slice(0, 135));
  });
  const base = process.env.OSG_URL || "http://localhost:4298/OSG/";
  await p.goto(base + "app.html", { waitUntil: "domcontentloaded" });
  const sel = p.getByLabel("Cape Cod dataset");
  await sel.selectOption("pfas");
  await p.locator(".pfMark").first().waitFor();
  assert.equal(await p.locator(".pfMark").count(),127);
  const button=name=>p.getByRole("button",{name,exact:true});
  await button("Map").click();
  await p.getByText(/Explore 15 depths/).click();
  await p.locator(".pfHost .cesium-widget canvas").first().waitFor();
  await p.locator(".pfInspect").waitFor();
  assert.equal(await p.locator(".pfPlot button").count(),15);
  assert.match(await p.locator(".pfSummary").innerText(),/3 compounds above/);
  assert.match(await p.locator(".pfPlot button[aria-pressed=true]").innerText(),/343/);
  await p.waitForTimeout(2200); await p.screenshot({path:"/tmp/p3split.jpg"});
  const canvas=p.locator(".pfHost .cesium-widget canvas").first();
  const bounds=await canvas.boundingBox();
  await canvas.click({position:{x:bounds.width/2,y:bounds.height*0.354}});
  await p.waitForTimeout(400);
  assert.equal(await p.getByLabel("Sample at location").inputValue(),"2");
  await p.locator(".pfPlot button").first().click();
  assert.equal(await p.getByLabel("Sample at location").inputValue(),"0");
  await button("3D").click();
  await button("2D").click();
  await button("Analysis").click();
  await p.getByLabel(/Individual/).check();
  await p.getByLabel(/View soil reference/).check();
  assert.match(await p.locator(".syncbar").innerText(),/HQ 1/);
  await button("Close panel").click();
  await button("Clear all").click();
  await p.getByLabel("Compound",{exact:true}).selectOption("TFA");
  assert.equal(await p.getByLabel("Map meaning").inputValue(),"Concentration");
  await p.getByLabel("Medium",{exact:true}).selectOption("RV");
  assert(await button("3D").isDisabled());
  assert.equal(await p.locator(".pfMark").count(),67);
  await p.setViewportSize({width:390,height:844});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1440,height:1040});
  await sel.selectOption("cape");
  await p.waitForURL(new URL("app.html", base).href);
  await sel.waitFor();
  assert.equal(await sel.inputValue(),"cape");
  assert.deepEqual(errors,[]);
} finally {
  await b.close();
}
