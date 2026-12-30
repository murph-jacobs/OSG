import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
import assert from "node:assert/strict";
const p = await b.newPage({ viewport: { width: 1440, height: 840 } });
const errors = [];
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:5173").href);
const click = (label) => p.getByText(label, { exact: true }).first().click();
await p.locator(".selected").waitFor();
await click("3D");
await p.locator(".orientation span").waitFor();
await openTool("Filters");
await click("Depth filter");
await p.getByLabel("Depth reference").selectOption("depth");
await p.getByLabel("Minimum value").fill("109");
await p.getByLabel("Minimum value").press("Enter");
await p.getByTitle("Orbit right").click();
await p.waitForTimeout(1000);
async function save(name) {
  await openTool("Views");
  await p.getByLabel("View name").fill(name);
  await click("Save view");
  await p.locator(".views .savedItem").first().waitFor();
  await p.getByLabel("Close panel").click();
}
await save("original");
await click("2D");
await p.locator(".selected").waitFor();
await openTool("Filters");
await click("Reset filters");
await openTool("Views");
await p.locator(".views .savedItem button").first().click();
await p.locator(".orientation span").waitFor();

await save("restored");
const [a, c] = await p.evaluate(() =>
  JSON.parse(localStorage.getItem("osg.cape.views.1")).map((e) => e.data),
);
assert.deepEqual(a.band, c.band);
for (const key of ["position", "direction", "up"])
  assert.ok(a.pose[key].every((x, i) => Math.abs(x - c.pose[key][i]) < 1e-6));
assert.deepEqual(errors, []);
await b.close();

async function openTool(name) {
  const button = p.locator(".rail").getByRole("button", { name, exact: true });
  if ((await button.getAttribute("aria-pressed")) !== "true")
    await button.click();
}
