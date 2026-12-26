import { median } from "simple-statistics";

export type Observation = {
  interval_id: string | null;
  sampled: string;
  concentration: number | null;
};
type Estimate = {
  score: number;
  tau: number | null;
  slope: number;
  p: number;
  adjusted: number;
};
export type Trend = {
  id: string;
  days: number;
  censored: number;
  first?: string;
  last?: string;
  status:
    | "Insufficient data"
    | "Indeterminate"
    | "Increasing"
    | "Decreasing"
    | "No significant trend";
  estimate?: Estimate;
};

// Coefficients of the q-multinomial count distinct permutations by inversion
// count. Insert each tied group using the factors (1-q^(n+j))/(1-q^j).
function permutationP(groups: number[], score: number) {
  if (!score) return 1;
  let counts = [1],
    n = 0;
  for (const size of groups) {
    for (let j = 1; j <= size; j++) {
      const next = Array<number>(counts.length + n).fill(0);
      for (let k = 0; k < next.length; k++) {
        next[k] =
          (counts[k] ?? 0) - (counts[k - n - j] ?? 0) + (next[k - j] ?? 0);
      }
      counts = next;
    }
    n += size;
  }
  const limit = (counts.length - 1 - Math.abs(score)) / 2;
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  return Math.min(1, (2 * sum(counts.slice(0, limit + 1))) / sum(counts));
}

function evaluate(id: string, rows: Observation[]): Trend {
  const dates = new Map<string, number[]>();
  let censored = 0;
  for (const row of rows) {
    const values = dates.get(row.sampled) ?? [];
    if (row.concentration === null) censored++;
    else values.push(row.concentration);
    dates.set(row.sampled, values);
  }
  const days = [...dates.keys()].sort();
  const result: Trend = {
    id,
    days: days.length,
    censored,
    first: days[0],
    last: days.at(-1),
    status: "Insufficient data",
  };
  const time = days.map((day) => Date.parse(day) / 86400000);
  if (days.length < 8 || time.at(-1)! - time[0] < 730) return result;
  if (censored) return { ...result, status: "Indeterminate" };
  const values = days.map((day) => median(dates.get(day)!));
  const ties = new Map<number, number>();
  const slopes: number[] = [];
  let score = 0,
    comparable = 0;
  values.forEach((value, i) => {
    ties.set(value, (ties.get(value) ?? 0) + 1);
    for (let j = 0; j < i; j++) {
      const change = value - values[j];
      score += Math.sign(change);
      if (change) comparable++;
      slopes.push((change * 365.2425) / (time[i] - time[j]));
    }
  });
  const p = permutationP([...ties.values()], score);
  result.estimate = {
    score,
    tau: comparable ? score / Math.sqrt(comparable * slopes.length) : null,
    slope: median(slopes),
    p,
    adjusted: 1,
  };
  result.status = "No significant trend";
  return result;
}

export function analyze(ids: string[], rows: Observation[]) {
  const groups = new Map(ids.map((id) => [id, [] as Observation[]]));
  for (const row of rows)
    if (row.interval_id) groups.get(row.interval_id)?.push(row);
  const results = [...groups].map(([id, series]) => evaluate(id, series));
  const tested = results
    .filter((r) => r.estimate)
    .sort((a, b) => a.estimate!.p - b.estimate!.p);
  let adjusted = 1;
  for (let i = tested.length - 1; i >= 0; i--) {
    const e = tested[i].estimate!;
    adjusted = Math.min(adjusted, (e.p * tested.length) / (i + 1));
    e.adjusted = adjusted;
    if (adjusted <= 0.05)
      tested[i].status = e.score > 0 ? "Increasing" : "Decreasing";
  }
  return results;
}
