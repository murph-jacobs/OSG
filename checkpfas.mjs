import { screen, criteria, panel, ingest } from "./pfas/core.mjs";
function check(ok) {
  if (!ok) throw Error("PFAS check failed");
}
const [tap, soil] = criteria;
function test(value, mark, expected, rule = tap, type = "GW", units = "ng/L") {
  check(
    screen(
      { type, units, results: { PFOS: [value, mark, "n"] } },
      "PFOS",
      rule,
    ) === expected,
  );
}
test("0.2", "", "At or below");
test("4.01", "", "Above");
test("0.2", "<", "Non-detect");
test("5", "<", "Unresolved");
test("9", "", "No comparison", soil);
test("9", "", "No comparison", tap, "RV");
test("9", "", "No comparison", tap, "GW", "ng/g");
test("9", "", "No comparison", null);
check(screen({ results: {} }, "PFOS", tap) === "No result");
check(
  screen(
    { type: "GW", units: "ng/L", results: { TFA: ["10", "", ""] } },
    "TFA",
    tap,
  ) === "No comparison",
);
// Exercise CSV quoting, whitespace, filtering and v2.0 shape using synthetic data.
const names = [
  ...panel.map((n) => n.replace("-", ".")),
  ...Array.from({ length: 42 }, (_, i) => "example" + i),
];
const rows = [
  "\uFEFFSite_name,SiteID_DON,Sample_Type,Date_yyyymmdd,Time_hhmm,Latitude_dd.ddddd,Longitude_dd.ddddd,LatLong_Datum,Sample_depth_ftbls,Sample_Altitude_ft,Sample_Altitude_Datum,PFAS_lab,PFAS_units," +
    names.flatMap((n) => [n + "_val", n + "_rmk", n + "_qual"]).join(","),
];
for (let i = 0; i < 1059; i++) {
  const type = i < 928 ? "GW " : "WGQ";
  const count = i >= 921 ? 0 : i < 302 ? 32 : 31;
  rows.push(
    [
      '"Site, ""North"""',
      "00" + (i % 569),
      type,
      i < 569 ? "20220919" : "20230919",
      "0900",
      "41.6",
      "-70.5",
      "NAD83",
      "5",
      "1",
      "NGVD29",
      "lab",
      "ng/L",
      ...names.flatMap((_, j) => [
        j < count ? "5" : "",
        "",
        j < count ? "n" : "",
      ]),
    ].join(","),
  );
}
const csv = rows.join("\r\n") + "\r\n,,,,";
const data = ingest(csv);
check(data.samples[0].id === "000" && data.samples[0].name === 'Site, "North"');
check(data.samples[0].results["HFPO-DA"][0] === "5");
let rejected = false;
try {
  ingest(csv.replace("ng/L", "mg/L"));
} catch {
  rejected = true;
}
check(rejected);
test("0.2", "", "At or below", criteria[0]);
test("0.21", "", "Above", criteria[0]);
test("0.21", "<", "Unresolved", criteria[0]);
test("0.21", "", "At or below", criteria[2]);
test("10000", "", "No comparison", criteria[1]);
check(criteria[0].limits.PFOA === 0.0027 && criteria[1].limits.PFOS === 0.63);
