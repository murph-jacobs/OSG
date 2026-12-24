import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage();
p.on("response", (r) => {
  if (r.status() >= 400) console.log(r.url());
});
p.on("pageerror", (e) => console.log(e.message));
p.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 100));
});
await p.goto("http://localhost:5173");

import assert from "node:assert/strict";
await p.locator(".selected").waitFor({ state: "attached" });
assert.match(await p.locator("h1").innerText(), /23.4/);
assert.equal(await p.locator(".ports button").count(), 8);
assert.match(await p.locator(".water").innerText(), /46.75 ft NGVD29/);
await p.locator(".ports button").first().click();
assert.match(await p.locator(".info h2").innerText(), /577-0051/);
await p.locator("input").fill("413826070324601");
await p.locator("input").press("Enter");
await p.getByText("USGS 413826070324601").waitFor();
assert.equal(await p.locator(".ports button").count(), 27);
await p.locator(".ports button").last().click();
assert.equal(
  await p.locator(".ports button").last().getAttribute("aria-pressed"),
  "true",
);
await p.getByRole("button", { name: "chloride" }).click();
await p.locator(".filters select").selectOption("1995");
await p.locator("input").fill("413818070324008");
await p.locator("input").press("Enter");
await p.getByText("USGS 413818070324008").waitFor();
assert.match(await p.locator("h1").innerText(), /568/);
await p.locator("summary").click();
assert.match(
  await p.locator("details").innerText(),
  /444 µmol.*[\s\S]*199509071400001/,
);
const tile = p.waitForResponse(
  (r) => r.url().includes("/tiles/street/") && r.ok(),
);
await p.getByText("Street map").click();
await tile;
await p.setViewportSize({ width: 390, height: 844 });
await p.reload();
await p.locator("h1").waitFor();
await p.getByLabel("Close inspector").click();
await p.getByText("Map layers").click();
await p.getByText("chloride", { exact: true }).click();
console.log("Browser checks passed");
await b.close();
