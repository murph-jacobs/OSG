import type { Screen } from "./Globe";
export type Reading = {
  unit?: string;
  interval_id: string | null;
  sample_id: string;
  analyte_id: string;
  concentration: number | null;
  sampled: string;
  reported: string;
};
export function selectSample(
  members: Screen[],
  sites: Map<string, { rows: Reading[] }>,
  year: string,
  deep: boolean,
) {
  const records = members.flatMap((screen) =>
    sites
      .get(screen.site_id)!
      .rows.filter(
        (r) =>
          r.interval_id === screen.interval_id &&
          r.sampled >= "1994" &&
          r.sampled < "2018",
      )
      .map((row) => ({ row, screen })),
  );
  records.sort(
    (a, b) =>
      b.row.sampled.localeCompare(a.row.sampled) ||
      (deep ? -1 : 1) * (a.screen.top_ft - b.screen.top_ft) ||
      b.row.sample_id.localeCompare(a.row.sample_id),
  );
  const selected = records.find(({ row }) => row.sampled.startsWith(year));
  if (!selected) return;
  const { row, screen } = selected;
  const history = records.filter(
    (r) => r.screen.interval_id === screen.interval_id,
  );
  const previous = history.find((r) => r.row.sampled < row.sampled)?.row;
  const column = (sample: Reading | undefined) => ({
    date: sample?.sampled,
    values: ["nitrate", "chloride"].map(
      (a) =>
        history.find(
          (r) =>
            r.row.sample_id === sample?.sample_id &&
            r.row.sampled === sample.sampled &&
            r.row.analyte_id === a,
        )?.row,
    ),
  });
  return { screen, columns: [column(row), column(previous)] };
}
