import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1240, height: 800 } });
  p.setDefaultTimeout(70000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:3000").href, {
    waitUntil: "domcontentloaded",
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Investigate this well");
  const d = p.locator(".intelligence");
  await d.getByRole("heading", { name: "Indeterminate" }).waitFor();
  await d.getByText(/Observed results/).click();
  await d.getByText("1998-06-18").waitFor();
  await click("Exit investigation");
  await click("Intelligence");
  await p.locator(".tourStart").click();
  await d.locator("#storyEarth canvas").first().waitFor();
  await click("Pause tour");
  await p.getByLabel("Tour chapter").selectOption("2");
  await d.locator(".senFit").first().waitFor();
  await d.getByRole("heading", { name: "Increasing" }).waitFor();
  await p.waitForTimeout(1100);
  await p.screenshot({ path: "/tmp/intel8.png" });
  await click("Play tour");
  await click("Next");
  await d
    .getByRole("heading", { name: "Seventy feet deeper" })
    .waitFor({ state: "attached" });
  await p.waitForTimeout(4800);
  await click("Pause tour");
  await p.screenshot({ path: "/tmp/deep8.png" });
  assert.match(await d.locator(".sen h3").innerText(), /Decreasing/);
  await d.locator(".pairLink").click();
  await d.getByRole("heading", { name: "Increasing" }).waitFor();
  await click("Resume tour");
  await d.getByRole("heading", { name: "Decreasing" }).waitFor();
  await click("Pause tour");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByLabel("Tour chapter").selectOption("6");
  await d.getByRole("heading", { name: "Indeterminate" }).waitFor();
  await p.screenshot({ path: "/tmp/mobile8.png" });
  await click("Exit investigation");
  assert.deepEqual(errors, []);
  console.log("Briefing and tour passed");
} finally {
  await b.close();
}
