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
import { readFile } from "node:fs/promises";
const data = JSON.parse(
  await readFile("public/cape/screen_interval.json", "utf8"),
);
p.setDefaultTimeout(15000);
await p.locator(".selected").waitFor();
await openTool("Filters");
await click("Depth filter");
const axis = p.getByLabel("Depth reference");
async function band(name, lo, hi) {
  await axis.selectOption(name);
  for (const [label, n] of [
    ["Minimum", lo],
    ["Maximum", hi],
  ]) {
    const input = p.getByLabel(label + " value");
    await input.fill(String(n));
    await input.press("Enter");
  }
  const a = data.filter((r) =>
    name === "depth"
      ? r.top_ft <= hi && r.bottom_ft >= lo
      : r.top_m_ngvd29 >= lo && r.bottom_m_ngvd29 <= hi,
  );
  const count = new Set(a.map((r) => [r.longitude, r.latitude].join())).size;
  const total = await p
    .locator(".legend b")
    .evaluateAll((ns) => ns.reduce((a, b) => a + Number(b.textContent), 0));
  console.log(name, a.length, total);
  assert.equal(count, total);
  assert.ok(
    (await p.locator(".depthFilter small").innerText()).startsWith(
      a.length.toLocaleString(),
    ),
  );
}
await band("depth", 109, 111);
await band("elevation", -10, 5);
await p.getByLabel("Sampling year").selectOption("2016");
await p.screenshot({ path: "/tmp/depthdesk.png" });
await openTool("Views");
await p.getByLabel("View name").fill("Plume test");
await click("Save view");
await p.locator(".views .savedItem").waitFor();
await p.reload();
await openTool("Views");
await p.locator(".views .savedItem button").first().click();
await p.locator(".chip").waitFor();
assert.match(await p.locator(".chip").innerText(), /-10 to 5 m NGVD29/);
await openTool("Sections");
await click("Draw transect");
await p.mouse.click(760, 230);
await p.mouse.click(720, 453);
await p.mouse.click(670, 700);
await click("Done");
await click("Report");
assert.match(
  await p.locator(".reportSheets").textContent(),
  /-10 to 5 m NGVD29/,
);
await click("Back to section");
await click("Back to map");
await p.setViewportSize({ width: 390, height: 844 });
await p.reload();

await openTool("Filters");
await click("Depth filter");
await band("depth", 20, 60);
await p.screenshot({ path: "/tmp/depthmobile.png" });
await openTool("Filters");
await click("Reset filters");
assert.equal(await axis.inputValue(), "all");
assert.deepEqual(errors, []);
await b.close();

async function openTool(name) {
  const button = p.locator(".rail").getByRole("button", { name, exact: true });
  if ((await button.getAttribute("aria-pressed")) !== "true")
    await button.click();
}
