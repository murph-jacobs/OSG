import React from "react";
import { labelsByShape, sampleShape, type Shape } from "./sampleTypes";
import "./sampleKey.css";
export function SampleKey({
  codes,
  borings,
}: {
  codes: string[];
  borings: boolean;
}) {
  const shown = new Set(codes.map(sampleShape));
  if (borings) shown.add("square");
  if (!shown.size) return null;
  return (
    <span className="sampleKey" role="group" aria-label="Sample types">
      {(Object.keys(labelsByShape) as Shape[])
        .filter((s) => shown.has(s))
        .map((s) => (
          <span key={s}>
            <i aria-hidden="true" data-shape={s} />
            {labelsByShape[s]}
          </span>
        ))}
    </span>
  );
}
