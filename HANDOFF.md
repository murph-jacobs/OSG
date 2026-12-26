# SiteLens handoff for Remediation Experiment

Phase 6.2 is live at [GitHub Pages](https://murph-jacobs.github.io/OSG/). The application baseline is [49855bf](https://github.com/murph-jacobs/OSG/commit/49855bf) on main and the corresponding published build is 327dcd1 on gh-pages. Later documentation commits do not change that build.

Read [AGENTS.md](AGENTS.md), [project goals](PROJECT_CONTEXT.md), [architecture](ARCHITECTURE.md), [design principles](DESIGN_PRINCIPLES.md), [methods](SCIENTIFIC_METHODS.md) and [roadmap](ROADMAP.md). The [README](README.md) includes the user guide.

## Start in a new workspace

Open murph-jacobs/OSG on main. Use Node 24.22 and npm. If data/processed already contains all six exports, skip restoration. For an empty checkout, restore the public demo data from the published branch. Run from the repository root in Bash.

```sh
(
  set -eo pipefail
  git fetch origin gh-pages
  mkdir -p data
  test ! -e data/processed
  stage=$(mktemp -d)
  git archive FETCH_HEAD cape | tar -x -C "$stage"
  mv "$stage/cape" data/processed
  rmdir "$stage"
)
```

This avoids overwriting local exports. For a full rebuild or data audit, follow [INGESTION.md](INGESTION.md) including terrain generation. Original uploads are outside main. The demo snapshot supports UI development without those uploads.

```sh
npm ci
node checkidw.mjs
npm run dev
```

With Chromium at /usr/bin/chromium and the server on port 5173, run `node checkplume.mjs` in a second terminal. Other useful checks include checksplit.mjs, checksection.mjs and checkreport.mjs. Use `npm run build:pages` for the production build. For a release, publish dist contents with .nojekyll to gh-pages separately from source on main. Verify the live assets. Previous cloud browser checks encountered external tile certificate failures.

## Reproduce the reference case

Open Plumes, select nitrate, 2016, elevation 0–5 m NGVD29, All, then Generate plume. With 500 m radius, Standard grid and power 2, expect 55 eligible coordinates, 7,265 supported nodes and median prediction about 38.82 µmol/L. Try Logarithmic, Turbo and Rounded. Expect two separated areas of coverage. These are regression checks for this release.

## Next discussion

Phase 6.3 is proposed. Kriging and Mann–Kendall are still pending. Begin with an ordinary kriging comparison inside Plumes. Keep existing IDW available. Decide how to fit a variogram, reject inadequate support or unstable fits, communicate uncertainty and compare identical inputs with a shared scale. Test the solver independently before UI integration. Avoid interpreting smoother contours as greater accuracy.

For the later trend analysis, work at the interval level and decide how to handle censoring, changing reporting limits, ties, uneven sampling and seasonality before assigning trend labels.
