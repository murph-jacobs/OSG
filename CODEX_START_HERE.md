# Resume SiteLens

SiteLens is a working public environmental investigation product. OSG is the repository name. A fresh thread can recover the project from Git without the previous chat. Treat the latest user request as the assignment and the roadmap as background.

## Message for a new thread

> Resume SiteLens from https://github.com/murph-jacobs/OSG.git on main. Read AGENTS.md, HANDOFF.md and CODEX_START_HERE.md. Follow the orientation checklist, verify both datasets and the live GitHub Pages deployment, and report back before editing or publishing. For future approved changes, follow DEPLOYMENT.md. I review website changes on GitHub Pages.

## Orientation checklist

1. Confirm the checkout with `git remote get-url origin`, `git status -sb`, `git log -1 --oneline` and `git worktree list`. If missing, clone the URL above. Fetch main and gh-pages and compare their tips with the checkout. Fast-forward a clean main with `git merge --ff-only origin/main`. Preserve local changes and investigate divergence. Never assume a workspace, token or previous temporary directory survived.
2. Read the current status at the top of [HANDOFF](HANDOFF.md) and [ROADMAP](ROADMAP.md). Older entries record what was true at each release. Check later commits for changes. Read [README](README.md), [product priorities](PRODUCT_VISION.md), [project context](PROJECT_CONTEXT.md) and [design principles](DESIGN_PRINCIPLES.md).
3. Follow [developer setup](DEVELOPER_SETUP.md) with Node 24.22.x. In a fresh public clone use the commands below in order. If a restored file differs, preserve it and follow the conflict instructions. A clone of main alone lacks the published data snapshot. DuckDB supports data preparation. The published demo needs no running database or AI key.

```sh
node scripts/setup-demo.mjs
node scripts/setup-demo.mjs --check
npm ci
node checkidw.mjs
node checkpfas.mjs
node checkpfas-depth.mjs
node checkselection.mjs
npm run build:pages
```

4. Review [architecture](ARCHITECTURE.md), [feature boundaries](DEVELOPER_GUIDE.md), [scientific methods](SCIENTIFIC_METHODS.md) and [training instructions](docs/README.md). For data work follow [ingestion](INGESTION.md), [PFAS](PFAS.md), [vertical references](VERTICAL.md), [terrain](TERRAIN.md) and [geology](GEOLOGY.md).
5. Follow [deployment checks](DEPLOYMENT.md) without publishing. Compare the live routes with the build. Check GitHub access separately from public read access. Report missing permissions or unavailable WebGL honestly. A successful fetch alone cannot prove write access.
6. Summarize branch tips, local changes, data and build results, live routes tested, how the workspaces fit together, current training and next proposed milestone. Flag discrepancies and wait for direction when onboarding.

## Maintaining continuity

At each milestone update current status, completed scope, remaining limitations, reproduction steps and next proposal. Keep the detailed history below it. Update setup or publishing instructions when those procedures change. Link durable assets and name anything that exists only outside Git. Keep secrets and private paths out of the repository. Do not depend on chat uploads or temporary worktrees for recovery.
