# Run SiteLens from a clean checkout

[Developer guide](DEVELOPER_GUIDE.md) · [System architecture](ARCHITECTURE.md) · [Source data rebuild](INGESTION.md) · [PFAS](PFAS.md)

For a first evaluation, use the published demo snapshot. It includes the nitrate/chloride observations, water levels, terrain, PFAS sample browser and the Gelman 1,4-dioxane investigation. The app runs in the browser. No database server, AI key, Python environment or Codex account is needed for this path.

## 1. Prepare a clean directory

Use Git with HTTPS or an approved internal mirror, Node **24.22.x** and bundled npm (tested with Git 2.x, Node 24.22.3 and npm 11.19.1 on Linux). Use current Chrome or Edge with WebGL 2 and hardware acceleration. On Windows use PowerShell and `npm.cmd` if script policy blocks npm.ps1. On macOS and Linux use Terminal. Run commands one at a time and stop on errors.

```sh
git clone --single-branch --branch main https://github.com/murph-jacobs/OSG.git
cd OSG
git status -sb
node --version
npm --version
```

The single-branch clone skips the large media archive. Fetch gh-pages explicitly as described in [deployment](DEPLOYMENT.md) when needed. [Video production](VIDEO_PRODUCTION.md) covers separate recovery of the V7 master and audio.

For a corporate import substitute the internal clone URL and directory. Use the D1 revision of `main` or later. Keep local work in a separate checkout. `npm ci` replaces node_modules, Vite refreshes public/cape and public/cesium, and production builds regenerate dist. Keep originals outside those directories.

## 2. Restore the two Cape Cod datasets

**Choose one route.** The setup utility uses only Node built-ins and Git for online restoration. It checks the eight SHA-256 values in [demo-snapshot.json](scripts/demo-snapshot.json) before writing missing files, skips matching files and stops on conflicts. It never publishes or installs packages.

| Available source | Command |
|---|---|
| Original repository or mirror with published history | `node scripts/setup-demo.mjs` |
| Only main, with permitted access to the original | `node scripts/setup-demo.mjs --remote https://github.com/murph-jacobs/OSG.git` |
| Approved internal Git server containing the pinned commit | `node scripts/setup-demo.mjs --remote "INTERNAL_GIT_URL"` |
| Extracted data ZIP | `node scripts/setup-demo.mjs --from "../SiteLens-data"` |

The script looks for the pinned Pages commit `9d76da5` locally before fetching that exact commit. A shallow import, rewritten history or server restrictions may make the commit unavailable. Use the ZIP route in that case. No branch switch is needed.

### Transfer data to a restricted network

On a permitted connected machine, use a normal clone of the public repository. Run `node scripts/setup-demo.mjs --zip ../SiteLens-data.zip`. This exports only the eight public files from the pinned Git snapshot. The target must be new. Review transfer permissions, then extract the ZIP outside the recipient's checkout.

**Windows PowerShell**

```powershell
Expand-Archive -LiteralPath ../SiteLens-data.zip -DestinationPath ../SiteLens-data
node scripts/setup-demo.mjs --from ../SiteLens-data
```

**macOS or Linux**

```sh
unzip -n ../SiteLens-data.zip -d ../SiteLens-data
node scripts/setup-demo.mjs --from ../SiteLens-data
```

The directory passed to `--from` must directly contain `cape/` and `pfas/`. The package excludes application source, npm dependencies, original USGS releases and basemap tiles. Use an approved internal npm registry or a populated platform-specific npm cache for isolated installs. The ZIP includes a single NAIP photograph for the PFAS reporting areas. Choose Local NAIP in the report or figure preview to avoid remote basemap calls there. Interactive maps still need tiles. Use a UX10B.3 or later transfer containing terrain-vertcon3.json. The older terrain.json belongs to the legacy conversion. Transfers without the photograph can restore seven current files with a warning. Existing clones can rerun setup to fetch the new file without overwriting the old one. Run setup again with a fresh ZIP to add the photograph before using --check.

### Restore Gelman

Run `npm run setup:gelman` to restore the public DI4 browser snapshot separately. The script checks SHA-256 before writing `public/gelman/snapshot.bin` and refuses to replace a different local file. For offline setup, copy the [published binary](https://murph-jacobs.github.io/OSG/gelman/snapshot.bin) separately and use `npm run setup:gelman -- --from /path/to/snapshot.bin`. It is outside the Cape Cod ZIP. With the original DI3 build and projected Census context directories, `npm run setup:gelman -- --di3 BUILD_DIR CONTEXT_DIR` rebuilds and checks the same bytes. The Pages build requires the verified snapshot.

## 3. Install and start

```sh
node scripts/setup-demo.mjs --check
npm run setup:gelman -- --check
npm ci
node checkidw.mjs
node checkpfas.mjs
node checkpfas-depth.mjs
node checkselection.mjs
npm run dev
```

Expect six Cape Cod exports, PFAS and local imagery verified. Some tests exit silently on success. Use the localhost URL printed by Vite, usually http://localhost:5173/. Choose Enter SiteLens or open `/app.html` directly for nitrate and chloride. Use `/pfas/` for PFAS. Serve over localhost or HTTPS for browser features including the briefing verification. Opening index.html directly bypasses Vite and asset routing.

### Acceptance checklist

- [ ] Open `/gelman/` or choose Gelman from either Cape Cod application. Expect 393 stations and MW-96 at 95 ppb. In Split, open Section and compare the three MW-53 completions.

- [ ] Select a Cape Cod location. Switch to Split and check the corresponding 3D interval and chemistry history.
- [ ] Under Analysis → Plumes, select nitrate, 2016, elevation 0–5 m NGVD29, All, 500 m radius, Standard grid and power 2. Expect 55 eligible coordinates and 7,265 supported nodes.
- [ ] Open PFAS with default groundwater settings. Expect 127 locations. Open Reports → Report Studio. Select all three AOCs. Expect 71 locations, 381 samples and 23 pages with the prepared briefing on pages 4–5.
- [ ] Switch to Data only. Expect 21 pages for that same full report. Inspect the print preview for Letter text and landscape 11 × 17 maps.
- [ ] Run `git status --short`. Generated assets should be ignored.

## 4. Build and test for the target host

Use `npm run build` at the site root. Use `npm run build:pages` for the original `/OSG/` path. For another prefix use `npm run build -- --base=/team-demo/` and test both entry points there. Serve all of dist, including Cesium resources and both data folders. Keep confidential files out of public. Nothing in setup deploys a site.

For the full browser regression on Linux, install Chromium at `/usr/bin/chromium` in an approved test environment. After `npm run build:pages` run `npm exec -- vite preview --base=/OSG/ --port 4399 --strictPort`. Run `node checkreports.mjs` in a second terminal. This test uses Playwright, writes temporary files under /tmp and blocks external imagery by default. Use manual acceptance checks on other platforms. Check actual imagery separately.

## Troubleshooting

| Symptom | Check |
|---|---|
| Missing data/processed at startup | Run the restore step before starting Vite. Check working directory and all six files including terrain.bin. Restart Vite. |
| Hash mismatch | Preserve the original directory. Verify the snapshot in a fresh clone. Custom exports may intentionally differ. Never relax hashes to make a check pass. |
| PFAS asks for a CSV | Verify public/pfas/samples.json. Check the network response for a 404 or an HTML fallback. |
| Briefing missing | Check the original snapshot, all three areas, default EPA tap water HQ 0.1, all years and compounds, no filters, executive summary enabled, narrative style and HTTPS or localhost. |
| npm or Git fails | Confirm registry access, approved proxy settings and trusted corporate CA with IT. Use `npm ci --cache ../sitelens-npm-cache` for an unwritable cache. Keep TLS verification enabled. |
| Blank imagery or slow report | Inspect requests to server.arcgisonline.com and basemaps.cartocdn.com. Vite proxies some tile traffic. Static builds and exported imagery can need direct browser access. Automatic figure recovery can also contact tiles.arcgis.com and imagery.nationalmap.gov with geographic extents or tile coordinates. Review provider terms and what geographic bounds leave your network. |
| Empty 3D view | Check WebGL 2, GPU policy, browser console, terrain.bin and Cesium worker paths. Remote desktops can restrict acceleration. |
| Browser saves missing | Saved views and layouts belong to the browser origin and profile. Report edits are session-scoped. |

## Rebuild the scientific inputs separately

For data lineage work, use a second checkout and [INGESTION.md](INGESTION.md). Obtain the original files matching [the manifest](data/manifest.json), install Python 3.12 and [requirements.txt](requirements.txt) in a virtual environment, run scripts/build.py and then scripts/terrain.py. DuckDB is local to preparation. Public source availability can change. The snapshot cannot recover the original database or QA rows.

For PFAS use [PFAS.md](PFAS.md) and the original v2.0 CSV with `node scripts/package-pfas.mjs PATH_TO_CSV` in a checkout without a packaged PFAS file. [Reproduce the investigation](PFAS_INVESTIGATION.md) separately. Keep the two vertical references distinct. Changes to data or EPA inputs require scientific review before reusing prepared conclusions.


## LP1 landing page

Serve the project root with a trailing slash. The landing page uses the Cape Cod illustration and stills in public/lp. The illustration selects wells and exaggerates depths for readability. The app entry points stay independent of the film.

Watch demo requests lp/film.mp4 only on demand. The 1080p web copy lives on gh-pages. For local playback without a network connection or before publishing a complete replacement build, copy gh-pages:lp/film.mp4 into public/lp/film.mp4 before building. Keep this file out of main. Without it the player tries the public Pages copy. The player download link saves the current web copy. Update the duration, captions and versioned URLs together when replacing the film.

The LP4 gallery uses previews in main. Restore the two PDF downloads after fetching gh-pages and before building or testing.

```sh
for name in SiteLens-Figure SiteLens-Report; do
  git show "origin/gh-pages:lp/gallery/$name.pdf" > "public/lp/gallery/$name.pdf"
done
```

Run `checkgallery.mjs` alongside the landing page checks with OSG_URL set to the preview root.

Run `OSG_URL=http://localhost:4399/OSG/ node checklanding.mjs` on the preview to check desktop and mobile layouts, video playback, seeking and both dataset routes. Other browser checks still accept the site root as OSG_URL.
