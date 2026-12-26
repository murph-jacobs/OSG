import { useEffect, useMemo, useState } from "react";
import type { Screen } from "./Globe";
import type { Source } from "./Callouts";
import type { Trend } from "./trends";
import {
  classes,
  magnitudeLimit,
  slopeColor,
  trendInputs,
} from "./trendDisplay";

export function useSectionTrends(
  network: Screen[],
  source: Source,
  analyte: string,
  mode: string,
) {
  const enabled = mode !== "peak";
  const [run, setRun] = useState<{
    network: Screen[];
    analyte: string;
    data?: Trend[];
  }>();
  useEffect(() => {
    if (!enabled) return;
    const worker = new Worker(new URL("./trends.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }) => {
      setRun({ network, analyte, data });
      worker.terminate();
    };
    worker.onerror = () => {
      setRun({ network, analyte });
      worker.terminate();
    };
    worker.postMessage(trendInputs(network, source, analyte));
    return () => worker.terminate();
  }, [enabled, network, source, analyte]);
  const current =
    run?.network === network && run.analyte === analyte ? run : undefined;
  return useMemo(() => {
    if (!enabled) return;
    const data = current?.data ?? [];
    const cap = magnitudeLimit(data);
    const rates = mode === "rate";
    const entries = new Map(data.map((t) => [t.id, t]));
    const legend = rates
      ? [-1, -0.5, 0, 0.5, 1].map((f) => [
          (f === -1 ? "<= " : f === 1 ? ">= " : "") +
            Number((f * cap).toPrecision(3)),
          slopeColor(f * cap, cap),
        ])
      : classes.map(([name, , color]) => [name, color]);
    if (rates)
      legend.push(...classes.slice(3).map(([name, , color]) => [name, color]));
    legend.push(["Outside scope", "#dedede"]);
    const message = !current
      ? "Calculating…"
      : !current.data
        ? "Trend calculation failed"
        : "";
    function color(id: string) {
      const t = entries.get(id);
      if (rates && t?.estimate) return slopeColor(t.estimate.slope, cap);
      return classes.find(([name]) => name === t?.status)?.[2] ?? "#dedede";
    }
    function describe(id: string) {
      const t = entries.get(id);
      if (!t) return message || "Outside scope";
      const e = t.estimate;
      return (
        t.status +
        " · " +
        t.days +
        " dates" +
        (e
          ? " · " +
            Number(e.slope.toPrecision(3)) +
            " µmol/L/year · adjusted p " +
            Number(e.adjusted.toPrecision(3))
          : " · " + t.censored + " non-detects")
      );
    }
    return {
      entries,
      color,
      describe,
      message,
      legend,
      title: (rates ? "Sen’s slope" : "Trend direction") + " · " + analyte,
      rates,
    };
  }, [enabled, current, mode, analyte]);
}
