# Working on SiteLens

Read [HANDOFF.md](HANDOFF.md) first. Check branch, recent commits and working tree before editing. Preserve unrelated work. The repository is OSG and the product is SiteLens.

- Consult [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) and [ROADMAP.md](ROADMAP.md) for priorities. Planned features are context until requested.
- Use [ARCHITECTURE.md](ARCHITECTURE.md) for the current implementation. Early README proposals are aspirational.
- Follow [DESIGN_PRINCIPLES.md](DESIGN_PRINCIPLES.md) for interactions and [SCIENTIFIC_METHODS.md](SCIENTIFIC_METHODS.md) for calculations. Explain assumptions in plain language. Challenge misleading interpretations.
- Keep raw releases, databases, generated exports and builds out of main. Preserve old browser saves when changing configuration formats.
- Publish tested app changes to GitHub Pages and verify https://murph-jacobs.github.io/OSG/ for review.
- For app changes, run relevant numerical and browser checks and the Pages build. Distinguish local work, pushed source and deployed assets. Report verification gaps.
- Update the handoff and roadmap at phase transitions. Documentation alone needs no Pages deployment.

## Restoring and verifying SiteLens

- Read [RECOVERY.md](RECOVERY.md) before setup. In a new clone run
  `python3 scripts/restore.py` with Python 3.12 and Node from .nvmrc.
  For an existing checkout use `python3 scripts/restore.py verify` before
  changing dependencies. Never discard mismatched local data.
- Distinguish the six published demo assets from the full USGS rebuild.
  Use a second clean clone for `rebuild`. Record source availability,
  validation failures and differences. Never relax hashes to get a pass.
- Preserve the pinned Pages commit in history. Change the pin and reference
  counts only after reviewing a new release. Avoid force pushes.
- Documentation and recovery changes require no deployment. Check the
  changed paths, run clean restoration and keep verification evidence
  separate from the live site's publication status.
