# Working on SiteLens

## New-thread continuity

Read AGENTS.md, the top of HANDOFF.md and CODEX_START_HERE.md in that order. Use the latest handoff and current roadmap direction to interpret historical notes. During orientation, report findings and wait for the owner’s assignment. Keep proposed work distinct from approved work. Refresh these records when priorities change, including decisions to pause.

For a new thread use [CODEX_START_HERE.md](CODEX_START_HERE.md) after the handoff. Follow [product priorities](PRODUCT_VISION.md) and [publishing instructions](DEPLOYMENT.md). The owner reviews public changes on GitHub Pages. Advice requests and onboarding do not authorize implementation.

For environmental report writing, use [the narrative guide](REPORT_NARRATIVE_GUIDE.md) with the scientific methods. Use third-person consulting language throughout. Follow A for executive openings, B for technical evidence and C for question-led exploration. See the [RR1 design](RR1_REPORT_DESIGN.md) and [manuscript](RR1_PFAS_REPORT.md). Keep draft wording and proposed interactions separate from approved report content.

For film, narration, music, captions or capture work, consult [media recovery](VIDEO_PRODUCTION.md). Use tagged archives in separate directories. Keep original masters intact and review new cuts with the owner before replacement. Avoid fetching large production branches during ordinary onboarding.

Check branch, recent commits and working tree before editing. Preserve unrelated work. The repository is OSG and the product is SiteLens.

- Consult [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) and [ROADMAP.md](ROADMAP.md) for priorities. Planned features are context until requested.
- Use [ARCHITECTURE.md](ARCHITECTURE.md) for the current implementation. Use [Developer setup](DEVELOPER_SETUP.md) for new clones and [Developer guide](DEVELOPER_GUIDE.md) for feature boundaries.
- Follow [DESIGN_PRINCIPLES.md](DESIGN_PRINCIPLES.md) for interactions and [SCIENTIFIC_METHODS.md](SCIENTIFIC_METHODS.md) for calculations. Explain assumptions in plain language. Challenge misleading interpretations.
- Keep raw releases, databases, generated exports and builds out of main. Preserve old browser saves when changing configuration formats.
- In the original public repository, publish tested app changes to GitHub Pages and verify https://murph-jacobs.github.io/OSG/ for review.
- For app changes, run relevant numerical and browser checks and the Pages build. Distinguish local work, pushed source and deployed assets. Report verification gaps.
- Update the handoff and roadmap at phase transitions. Repository-only documentation stays on main. Publish online guide changes to Pages.


## D1 handoff maintenance

- Test setup changes in a fresh clone. Keep scripts/setup-demo.mjs independent of npm hooks, the application and deployment. Preserve differing local files and exercise ZIP restore and repeat runs.
- Keep the pinned snapshot and its eight hashes together. When changing a release, verify both datasets and the scientific briefing independently before updating references.
- Keep internal mirrors separate from the public deployment. Never publish work data, credentials, or private configurations to the demo.

## Documentation consistency

Use the Scientific Methods header, logo, Inter Variable typography, chapter navigation, shared methods/style.css and print conventions for online technical guides. Compare each new guide against /methods/ at desktop and mobile widths before publication. Extend scripts/check-model.mjs for new guides. Review diagrams and PDF headers visually as well.
