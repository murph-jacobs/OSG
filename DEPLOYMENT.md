# Publishing SiteLens

## Implementation guide releases

For approved model changes, regenerate affected reference artifacts with `python scripts/canonical.py` using Graphviz and the pinned demo files. Review the diff. After the final Pages build, serve dist under /OSG/ as below. Run `node scripts/check-model.mjs http://127.0.0.1:4791/OSG/ --print` against that preview. Check desktop and mobile layout, ERD selection and rendered PDF pages. Include dist/model/ and required dependencies. Clean builds remove generated manuals, so preserve the separate Methods manual and unrelated published assets. Repeat `node scripts/check-model.mjs https://murph-jacobs.github.io/OSG/` after publishing and verify the live SQL, diagrams and PDF. Repository-only continuity updates follow the Markdown rule below.

The public repository is [murph-jacobs/OSG](https://github.com/murph-jacobs/OSG). Source lives on main. GitHub Pages serves the root of gh-pages at https://murph-jacobs.github.io/OSG/. A push to main alone does not publish the site. Never publish from a corporate mirror to the public demo.

| Change | Destination |
| --- | --- |
| Repository instructions or Markdown only | Check links and diff, push main and verify the remote commit. Leave Pages untouched. |
| Online guide or download | Push source to main. Publish the changed guide entry, assets and intended downloads on gh-pages. |
| Application or landing page | Push tested source to main. Publish the relevant built entries and dependencies on gh-pages. Verify live behavior. |

## DI4 · Three-application releases

Use [developer setup](DEVELOPER_SETUP.md) to restore both Cape Cod datasets and the Gelman snapshot. Run `node checkgelman.mjs` with OSG_URL set to the preview, assembled tree and live base URL in turn. With GELMAN_DB set to the local DI3 SQLite path it also compares each served field with the database. Run the Cape Cod checks below. Include `app.html`, `pfas/index.html`, `gelman/index.html`, `gelman/snapshot.bin` and their referenced assets for shared selector releases. Keep raw databases and internal materials out of both branches. Verify all three live links before handing the review to the owner.

## Prepare and test

Confirm origin, branch tips, status and Pages settings. With authenticated GitHub CLI use `gh api repos/murph-jacobs/OSG/pages --jq .source`. Check existing workflows before pushing. Avoid new workflows, empty rebuild commits and redundant runs. Previous main documentation releases used `[skip ci]` where no required checks applied. Keep the Pages commit free of skip markers.

Restore the verified snapshot following [developer setup](DEVELOPER_SETUP.md). Check the film and gallery instructions there. Run relevant numerical and browser tests. Build with `npm run build:pages` to keep the /OSG/ base path. In a separate terminal run:

```sh
node_modules/.bin/vite preview --base /OSG/ --host 127.0.0.1 --port 4791 --strictPort
```

Set `export OSG_URL=http://127.0.0.1:4791/OSG/` for scripts honoring that variable. Use the applicable checks below. Published-only downloads may require the live checks. Verify staged changes with `git diff --cached --check`, commit the intended files and push main. Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main`.

## Publish only when public content changed

Use a fresh worktree from the current production branch. Run from the source root in Bash.

```sh
git fetch origin refs/heads/gh-pages:refs/remotes/origin/gh-pages
pages=$(mktemp -d)
git worktree add --detach "$pages" origin/gh-pages
git -C "$pages" status -sb
```

- Preserve .nojekyll, cape, cesium, land, pfas, lp, docs, the root Quick Start HTML and PDF, and all unrelated assets. Never replace the branch with a clean dist directory. Keep old hashed dependencies available to cached pages.
- For a guide release copy dist/docs/index.html to the matching worktree path and include every new referenced asset under assets, including shared chunks, fonts, styles and images. Inspect nested imports. For site releases include each changed entry and its complete dependency tree. Check for unexpected changes to existing files. Test the assembled tree before pushing.
- Preserve lp/film.mp4 unless replacing the demo with an approved cut. Keep lp/gallery/SiteLens-Figure.pdf and SiteLens-Report.pdf intact. The current web film is V7. See [film and audio recovery](VIDEO_PRODUCTION.md) for the review master, V6.1 sources and showcase exports. Keep production archives separate. For approved film replacements update captions, poster, duration, versioned URLs, download and playback tests together. Verify playback, captions and seeking on Pages.
- Stage only intended paths in the Pages worktree. Review `git -C "$pages" diff --cached --stat` and `git -C "$pages" diff --cached --check`. Commit there and run `git -C "$pages" push origin HEAD:gh-pages`. If rejected, fetch and reconcile concurrent changes. Never force-push.

For a methods release follow [methods/README.md](methods/README.md). Generate the manual after the final build. Include the complete dist/methods/ directory and the new entry dependencies. Keep the existing application entries and unrelated content intact.

## RR6.2 analytical map and companion edition

After the final Pages build, run the following at the source root with a Python virtual environment. The clean build clears the PDF. Keep the generated file together with the report entry and assets on Pages. Use the same unmodified dist copy for live byte comparisons.

```sh
python -m pip install reportlab fonttools brotli qrcode pymupdf pillow zxing-cpp
python reports/cape-cod-pfas-2022/edition.py
python reports/cape-cod-pfas-2022/check_pdf.py dist/reports/cape-cod-pfas-2022/SiteLens-PFAS-at-Depth.pdf
node checkrr6.mjs
node checkrr61.mjs
node checkrr62.mjs
```

Set OSG_URL for the local preview, assembled tree and live checks. Render and inspect all pages and reconcile the manually authored text with study.mjs. Check the two download links, QR destinations, profile values, bounds and qualifiers. QR codes always target the public report. Edition 02 has 13 pages. Inspect the landscape map on page 4, its five leaders, aerial attribution, scale and dilution flag. Check the QR and panel link to #analytical-map and the #map-depths and #map-compounds web routes.

RR6.2 keeps Edition 02 unchanged. For an interactive-only release compare the rebuilt PDF with the published file. If only binary metadata differs, verify text, links and page renders before retaining the published bytes for download checks. Inspect a shared comparison link after reload, the three tied PFNA records at 211, a non-detect with no reporting level and the five-compound limit. The map control tests use the browser clipboard permission in an isolated Playwright context.

## Verify production

Compare the Pages commit with `gh api repos/murph-jacobs/OSG/pages/builds/latest --jq '[.commit,.status]'`. Wait for the matching build to be built. If unavailable, check the public entry and its new hashed assets directly. Confirm the intended behavior in a fresh browser session. A successful HTTP response alone can still be an old page.

Set `export OSG_URL=https://murph-jacobs.github.io/OSG/` for live checks. Inspect each script’s URL support before relying on it.

| Surface | Checks |
| --- | --- |
| Reporting Reimagined | Include dist/reports/cape-cod-pfas-2022/index.html and its new dependencies. Verify the existing pfas/naip-aoc.jpg matches the snapshot. Run `node checkrr2.mjs`, `node checkrr3.mjs`, `node checkrr4.mjs` and `node checkrr5.mjs` with OSG_URL on the preview, assembled tree and live site. Check both findings, location links and the image fallback. After study or figure changes also verify the RR7 homepage preview and shared links. |
| Homepage report preview | Run `node checkrr7.mjs` with OSG_URL on the preview, assembled tree and live site. Include index.html and its recursive dependencies including the lazy reportPreview, mapModel and landingScene chunks. Keep pfas/naip-aoc.jpg, the report and Edition 02 PDF in place. Check the three map links, chapter links and direct PDF download. |
| Landing page | checklanding.mjs, checkrotation.mjs, checkgallery.mjs. Include the dynamic landingScene asset and updated lp/gallery/ files. Play the film, open six samples and verify demo links. |
| Environmental evidence | Publish homepage, dist/evidence/ and linked assets including shared Guide dependencies. Preserve methods/holdouts.csv. Run node checkevidence.mjs with OSG_URL locally and live. |
| Architecture explorer | Include dist/architecture/, homepage, shared illustration module, styles and dynamic landingScene asset. Run node checkarchitecture.mjs with OSG_URL against the assembled and live sites. |
| Explore capability | Run node checkexplore.mjs with OSG_URL. Include dist/capabilities/explore/, dist/explore/, the homepage and their linked assets. |
| Analyze capability | Run node checkanalyze.mjs with OSG_URL. Include dist/capabilities/analyze/, dist/capabilities/explore/, dist/analyze/, the homepage and linked assets. |
| Deliver capability | Run node checkdeliver.mjs with OSG_URL. Include dist/deliver/, all three capability entries, homepage and linked assets. For figure updates include lp/gallery/figure.jpg, figure.webp and SiteLens-Figure.pdf. Check both PDF downloads and the interactive legend. |
| Shared showcase guidance | Publish the six features and capabilities entries with linked assets. Run checkdiscovery.mjs, checkshowcase.mjs, checkexplore.mjs, checkanalyze.mjs and checkdeliver.mjs with OSG_URL locally and live. |
| Feature showcases | Run node checkshowcase.mjs with OSG_URL. Publish dist/features/, dist/showcase/, linked assets and the homepage together. |
| app.html and pfas/ | Load observations, select a location, try Split and inspect a depth. Exercise the changed workflow on both affected routes. |
| docs/ | Run node docs/check-explore.mjs and node checkguide.mjs. Check mobile navigation, image enlargement and PDF download. |
| pfas/#report | Run node checkreportqa.mjs and node checkreports.mjs for reporting changes. Check mixed paper sizes and the three-area example. |

Return the live link and steps to reproduce. Distinguish tested locally, source pushed, Pages deployed and live verified. If blocked, give the exact step and remaining work. For a regression, restore affected entries from the last verified Pages commit through a new reviewed commit, preserve unrelated changes and verify again.
