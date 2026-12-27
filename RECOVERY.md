# SiteLens recovery at R8.1

Use a clean Git clone on Linux or macOS. Run commands from its root.
The source checkpoint is [fad261f](https://github.com/murph-jacobs/OSG/commit/fad261fca220eea37d60405465da35b25ca36674).
The data checkpoint is [095718d](https://github.com/murph-jacobs/OSG/tree/095718d023e5c074e0afadc325357aed0c399391/cape).
Both are immutable Git references as long as their objects are retained.
Keep a clone with both histories for independent backup.

## Run the published dataset

Install Git, Python 3.12 and Node 24.22 with npm. With nvm, use
`nvm install` in the clone. Use a POSIX shell with python3 on PATH.

```sh
python3 scripts/restore.py
npm run dev
```

The default setup uses Git to fetch the exact Pages commit if absent,
stages the six exports under data, validates the snapshot and installs it
as data/processed only if absent. It compares existing exports and stops
on mismatches. It runs npm ci (replaces node_modules), the IDW regression
and the local Pages build (refreshes generated public assets and dist).
The packaged data must match the local exports. Nothing is deployed.

| Command | What it checks |
| --- | --- |
| `python3 scripts/restore.py check` | Local structure and counts, offline |
| `python3 scripts/restore.py verify` | All six files against the pinned commit, fetching if needed |
| `python3 scripts/restore.py rebuild` | Independent source reconstruction and comparison in a new clone |

Expect 1,735 features, 2,224 intervals, 16,165 nitrate and 15,723 chloride
rows, 8,290 water levels and a 1,280 × 1,280 float32 terrain grid.
The comparison accepts equivalent JSON after formatting and record order
changes. Terrain binary must match byte for byte. These checks do not
validate remote tiles, browser preferences or scientific adequacy.
Use the [reference plume](HANDOFF.md#reproduce-the-reference-case) and the
[production demo](README.md#batch-production-and-qa) for visual checks.

## Reconstruct the scientific database

Use a second clean clone at the same source revision. Do this before setup
in that clone. The published data alone cannot reconstruct the complete
DuckDB database. The three originals are listed in [the manifest](data/manifest.json).
Place them unchanged in data/raw or allow the rebuild to request them by
exact name from ScienceBase. Direct requests are checked against the manifest.
On connection failure the script tries the publisher inventory. The publisher has previously returned HTTP 403.
Terrain processing also needs remote grids. See [INGESTION.md](INGESTION.md).

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python scripts/restore.py rebuild
```

The existing build validates SHA-256 hashes, runs SQL checks and compares
reference rows. Terrain generation verifies its source files. Recovery then
compares the six resulting browser exports with the published data. The
database stays in data/processed/cape.duckdb. A failed comparison leaves
the rebuild available for diagnosis. Preserve it and retry in another clone.
A publisher outage or changed release blocks source verification even when
the demo works. Never substitute a new release silently.

## Recovery boundaries

- When a working directory differs, keep it intact and use a separate clone.
  Do not run multiple restoration processes in one checkout.
- GitHub supplies source and the demo snapshot. npm and Python registries
  supply dependencies. External basemaps and imagery are separate services.
  Browser-local views, report settings and private uploads are outside Git.
- Preserve the original input files separately with their hashes. Verify
  redistribution terms before hosting additional copies anywhere.
- The recovery workflow runs clean demo and source jobs independently.
  Check both logs before claiming end-to-end recovery. No job deploys.
- To inspect the pre-change version use `git worktree add --detach ../sitelens-r81 fad261fca220eea37d60405465da35b25ca36674`.
  This leaves the current checkout and Pages unchanged.
