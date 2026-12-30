import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.OSG_URL || "http://127.0.0.1:4900/OSG/";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: !!process.env.OSG_IGNORE_TLS,
    viewport: { width: 1400, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(() =>
    localStorage.setItem(
      "sitelens.basemap.v1",
      JSON.stringify({ choice: "none", opacity: 100 }),
    ),
  );
  const search = p.getByLabel("Find site", { exact: true });
  const guide = p.getByText("Reading qualifiers and limits", { exact: true });
  await p.goto(base + "app.html");
  await search.fill("413811070323236");
  await p.locator(".search section button").first().click();
  await guide.click();
  await p.getByText(/Some labs use J/).waitFor();
  const records = p
    .locator("details")
    .filter({ has: p.getByText("Sample records", { exact: true }) })
    .last();
  await records.locator("summary").click();
  for (const limit of [1, 2, 5])
    assert.ok(
      (await records.innerText()).includes(
        "Non-detect (<) · RL " + limit + " µmol/L",
      ),
    );
  await p.getByRole("button", { name: "chloride", exact: true }).click();
  if (!(await records.locator("p").first().isVisible()))
    await records.locator("summary").click();
  assert.match(
    await records.innerText(),
    /< 5 µmol\/L\s+Non-detect \(<\) · RL 5 µmol\/L/,
  );
  assert.match(await records.innerText(), /Detected · RL/);
  console.log("Nitrate and chloride histories verified");
  for (const [id, date, name, value, limit] of [
    ["413735070320723", "2021-11-16", "PFOS", "<4.67", "14.84"],
    ["413742070315306", "2023-12-01", "PFOS", "4 m u n", "6.4"],
    ["413736070320740", "2020-02-18", "11Cl.PF3OUdS", "<53", "—"],
  ]) {
    await p.goto(base + "pfas/");
    await p.locator(".pfMark").first().waitFor();
    await search.fill(id);
    await p.waitForFunction(
      () => document.querySelectorAll(".pfMark").length === 1,
    );
    await p.locator(".pfMark").evaluate((el) => el.click());
    const samples = p.getByLabel("Sample at location");
    await samples.selectOption(
      await samples
        .locator("option")
        .filter({ hasText: date })
        .first()
        .getAttribute("value"),
    );
    if (name !== "PFOS") await p.getByText("View all 50 compounds").click();
    const row = p
      .locator("tbody tr")
      .filter({ has: p.getByText(name, { exact: true }) })
      .first();
    await row.scrollIntoViewIfNeeded();
    const cell = row.locator("td").nth(1);
    assert.equal(await cell.locator("span").textContent(), value);
    assert.equal(await cell.locator("small").textContent(), "RL/MQL " + limit);
    console.log(id, date, value, limit);
    if (process.env.OSG_CAPTURE)
      await p.screenshot({ path: "/tmp/q" + id + ".jpg" });
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
