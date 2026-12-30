import { classify, initialStyle } from "../Symbology";
import type { Reading } from "../sampleTable";

const scale = classify([], initialStyle);
export const capeKey = scale.labels.map((label, i) => ({
  label: label
    .replace("Below limit only", "Below limit")
    .replace(" – < ", "–<")
    .replace("≥ 500", "500+"),
  color: scale.colors[i],
}));
export function capeClass(row?: Reading) {
  const value = row?.concentration;
  return capeKey[
    scale.index(
      value != null && Number.isFinite(value)
        ? value
        : row?.reported?.trim().startsWith("<")
          ? -1
          : -2,
    )
  ];
}
type Item = { label: string; color: string };
export function ConcentrationKey({
  entries,
  title,
  pfas = false,
}: {
  entries: Item[];
  title: string;
  pfas?: boolean;
}) {
  const offsets = pfas
    ? [259, 386, 509, 625, 755, 887]
    : [0, 71, 166, 269, 372, 453, 558];
  return (
    <g
      data-concentration-key={title}
      fontSize={pfas ? 14 : 13}
      fill="#122a37"
      transform={pfas ? "translate(40 977)" : "translate(338 947)"}
    >
      <text y={pfas ? 0 : -21} fontWeight="bold" fontSize={pfas ? 14 : 15}>
        {title}
      </text>
      {entries.map(({ label, color }, i) => (
        <g key={label} transform={`translate(${offsets[i]} 0)`}>
          <circle cx="6" cy="-5" r="6" stroke="#172d39" fill={color} />
          <text x="17">{label}</text>
        </g>
      ))}
    </g>
  );
}
