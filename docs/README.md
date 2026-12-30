# SiteLens learning materials

[Five-minute Quick Start PDF](https://murph-jacobs.github.io/OSG/SiteLens-Quick-Start.pdf) · [Browser edition](https://murph-jacobs.github.io/OSG/SiteLens-Quick-Start.html) · [Feature inventory](INVENTORY.md)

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
4. Copy the two SiteLens-Quick-Start files to the gh-pages root after the app build. Preserve these files on subsequent deployments. Keep generated outputs out of main.

Future chapters should reference the inventory and use their own capture scenario. This package covers the five-minute guide only.
