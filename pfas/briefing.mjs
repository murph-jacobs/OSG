// Bind prepared interpretations to the packaged release and the exact EPA table.
const verified = new WeakSet();
export async function verifyBriefing(data, rule) {
  if (!globalThis.crypto?.subtle) return data;
  const bytes = new TextEncoder().encode(JSON.stringify([data, rule]));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  if (
    hex === "3fae770e275795c96c993ad1307f37ed2017801873b7400b948bf2cca343d152"
  )
    data.samples.forEach((s) => verified.add(s));
  return data;
}

const bounds = [
  [-70.515, 41.635, -70.5115, 41.641],
  [-70.5115, 41.635, -70.509, 41.64],
  [-70.509, 41.635, -70.505, 41.64],
];
export function supportsBriefing(d, options, standard) {
  if (
    options.medium !== "GW" ||
    options.rule !== standard ||
    ["compound", "min", "max", "filter", "search", "year"].some(
      (k) => options[k],
    )
  )
    return false;
  return (
    d.samples === 381 &&
    d.groups.length === 71 &&
    d.areas.length === 3 &&
    bounds.every(([x, y, a, b], i) =>
      d.areas.some(
        (area) =>
          JSON.stringify(area.ring) ===
            JSON.stringify([
              [x, y],
              [a, y],
              [a, b],
              [x, b],
            ]) && area.groups.length === [24, 24, 23][i],
      ),
    ) &&
    d.groups.every((g) => g.rows.every((s) => verified.has(s)))
  );
}

// The import check covers the complete release, even for a filtered report.
export const verifiedSource = (sample) => verified.has(sample);
