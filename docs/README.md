# SiteLens learning materials

[Five-minute Quick Start PDF](https://murph-jacobs.github.io/OSG/SiteLens-Quick-Start.pdf) · [Browser edition](https://murph-jacobs.github.io/OSG/docs/) · [Feature inventory](INVENTORY.md)

## Teaching standard

Start each lesson with a question a first-time user could answer in one sitting. Name the workspace, starting filters and expected duration. Use the exact control label in bold. Give a visible checkpoint after a change of mode. Explain what a number counts, its units, and which records it covers. End with a recovery step or interpretation check. Separate illustrative boundaries, estimated values, observations and regulatory context.

For this lesson, a location, a sample and a compound are three different things. The map counts distinct compounds above criteria across filtered samples. The table reports a single sample. The demo compares two depths on the same date, then resets the search and year before selecting West. These are public USGS records reviewed against the example EPA tap water reference in the app. Do not generalize the reference to other media.

## Page and screenshot standard

- Use US Letter portrait, Inter, white paper, navy headings and teal action numbers. Use the shared CSS and a consistent page counter, footer links and margins. Body text is 15 CSS pixels (11.25 pt).
- Use a short goal, three numbered actions per page and a closing interpretation note. Match each action number to a marker near the target. Leave labels and measurements visible.
- Capture the running product with a fresh profile at 1440 × 900, reduced motion and default browser zoom. Preserve the original JPEGs. Use figure dimensions and image offsets in the HTML for close-ups. Provide alt text and repeat essential values in prose.
- Inspect imagery, attribution, date, location, units, selected row, report scope and loading state. Recapture blank tiles and retarget annotations after UI changes. The proof is an example, not a QA approval.
- Screenshots show SiteLens with USGS Cape Cod PFAS v2.0 observations and EPA screening references. Aerial sources can vary by availability, including Esri World Imagery and USDA NAIP via USGS The National Map.

## Reproduce or extend

Run from the repository root after installing project dependencies per [developer setup](../DEVELOPER_SETUP.md). Set CHROME to your Chromium executable if different from /usr/bin/chromium. Use a trusted SiteLens build.

1. Run `OUT=dist node docs/publish.mjs` for the offline HTML and PDF using committed captures. The build embeds Inter and screenshots. No capture or live data is needed. Edit quick-start/guide.html, not the generated files.
2. To refresh images, run `OSG_URL=https://murph-jacobs.github.io/OSG/ SHOTS=/tmp/guide-review node docs/capture.mjs` or supply the local Pages preview root ending in a slash. Check all five images before replacing the files in quick-start/images. Omitting SHOTS writes to the source image directory.
3. The capture script checks the depth count, two PFOS readings and number of tables. Run `node checkpfas-depth.mjs` to check the data. Then publish again, confirm two Letter pages with pdfinfo, inspect the links with pdfinfo -url and review both pages at print size. The publisher rejects insufficient footer clearance.
4. Copy the PDF to the gh-pages root. The optional -Offline.html is the standalone print edition. Do not overwrite SiteLens-Quick-Start.html, which redirects existing bookmarks to the online guide.

Future chapters should reference the inventory and use their own capture scenario. This package covers the five-minute guide only.

## UG2.5 web edition

Vite builds docs/index.html at /docs/. The legacy root HTML file redirects to it. The Quick Start text and numbered screenshot positions come from quick-start/guide.html. Keep its six h2 elements, adjacent paragraphs, two notes and five figures in order, or update the extraction in topics.js alongside them. All HTML comes from reviewed repository content. Never use external input for the HTML fields.

Add reference chapters in topics.js with unique chapter and step IDs. These IDs are bookmark targets. Use the keywords field for synonyms. Search runs locally and favors heading matches. The app buttons open the actual workspace. The user invokes the depth shortcut manually.

Run npm run build:pages, then preview the output with Vite. Run OSG_URL=http://localhost:4791/OSG/ node checkguide.mjs with the actual preview port. Restore the published Quick Start PDF to public/ before a fresh Pages deployment or generate it with docs/publish.mjs. The site links to the canonical public PDF.

## UG3A exploration chapters

Edit chapters.js for the eight Explore chapters, including screenshot captions and percentage markers. Keep chapter and section IDs stable. Each chapter opens its assigned dataset. The article screenshots have numbered keys, while the enlarged image is unmarked for inspection.

To regenerate screenshots with a trusted preview running, set OSG_URL to its root including the trailing slash. Set SHOTS to a review directory. Run `node docs/explore.mjs map`, then repeat for focus, cut, geo, profile and section. Review tiles and camera position before copying images into docs/explore. The section capture restores only the example geometry and starting selection in an isolated browser, then uses Table and Pin interval to create both callouts. The 270 m route is an illustration. Drawing by hand will vary.

Run `node docs/check-explore.mjs` and `node checkguide.mjs` against the published root. The latter verifies the PDF through its same-origin download link. The two-page PDF remains the Quick Start. The complete manual is a later phase.

## UG3B analysis chapters

Edit analysis.js for the four Analyze chapters and their screenshot keys. Preserve the screening anchors markers, results and limits. Run `node docs/capture-analysis.mjs plume` against the same preview as UG3A and repeat with trend, pfas and intel. Check the 12 captures against the worked examples before replacing docs/analysis images. The selected sample also uses the existing Quick Start image. Run both guide checks above after building.

## UG3C Figure Studio

The six chapters in studio.js use 20 annotated screenshots in studio/. Keep figures/areas, figures/leaders and figures/export stable for older bookmarks. Run `node docs/capture-studio.mjs pfas` and `node docs/capture-studio.mjs cape` with SHOTS set to a separate review directory and OSG_URL set to the preview root. For the Cape batch, optional AOC_CACHE uses the same exact URL matches as checkbatch.mjs (1.url through 3.url and aoc1.jpg through aoc3.jpg). The blocked example came from unavailable imagery. The passing example used matching cached imagery. Never substitute an unrelated photograph.

Review the West totals, unknown depths and table 2 first. Compare the paired run and confirm 35 samples at 20 locations. For the historical batch, verify the coverage denominator and inspect 8-01 with context locations. Check both the old links and the new mobile routes with docs/check-explore.mjs. Use checkguide.mjs on the deployed site for search and Quick Start regression checks.

### UG3D · Report Studio

Start at [First report](https://murph-jacobs.github.io/OSG/docs/#reports). The seven chapters in reports.js follow one full investigation. To refresh the 35 unannotated source images, run the following from the repository root with the Pages preview running. Use SHOTS=/tmp/report-shots to inspect results before replacing docs/reports. The guide adds numbered pins at display time. Check their placement after any layout change.

    export OSG_URL=http://localhost:4791/OSG/
    node docs/capture-reports.mjs
    node checkreportqa.mjs
    node checkreports.mjs
    npm run build:pages
    node docs/check-explore.mjs

Check the 71-location, 381-sample baseline and inspect the Letter to Tabloid transition on pages 20–21. After publishing, run both docs/check-explore.mjs and checkguide.mjs with OSG_URL=https://murph-jacobs.github.io/OSG/ to verify navigation and existing Quick Start downloads.
