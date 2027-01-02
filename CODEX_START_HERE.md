# Resume SiteLens

## Current direction · DI4 public application review

[Gelman Sciences](https://murph-jacobs.github.io/OSG/gelman/) is the third SiteLens application. The owner approved the complete DI4 browser dataset for public review through GitHub Pages. All three applications share a dataset selector. Preserve the Cape Cod readers and isolated SM9.2 reference. See [application architecture](ARCHITECTURE.md), [setup](DEVELOPER_SETUP.md) and [deployment](DEPLOYMENT.md). Keep source archives, database files and internal evaluation material separate. DI5 and VR2 remain paused. RR7 is live. RR8 and SM9.3 remain deferred.

The owner approved the broader [VR0 · Beyond the Surface](VR0_BEYOND_THE_SURFACE.md) narrative. The [VR1 storyboard](VR1_STORYBOARD.md) has been reviewed by the owner. Lead with one fictional industrial landscape and seven themes. Keep the Cape Cod comparison in Reporting Reimagined. Read the [VR and CSM roadmaps](VISION_ROADMAPS.md) and [technology outlook](TECHNOLOGY_OUTLOOK.md). VR2, public implementation, scientific modeling and the pilot await separate approval. RR7 remains live. RR8 and SM9.3 remain deferred.

SiteLens is a working public environmental investigation product. OSG is the repository name. Restore the three application datasets using DEVELOPER_SETUP.md. The owner reviews changes on the live Pages site. Treat the latest user request as the assignment and the roadmap as background.

## Message for a new thread

~~~text
Resume SiteLens, our open-source environmental remediation and geospatial visualization platform.
Repository https://github.com/murph-jacobs/OSG.git
Branch main
Production https://murph-jacobs.github.io/OSG/

Read AGENTS.md, HANDOFF.md and CODEX_START_HERE.md in order. Follow the full orientation checklist and linked documentation. Use the single-branch main setup in DEVELOPER_SETUP.md. Verify GitHub branch tips, both Cape Cod datasets, the live site, applications, Reporting Reimagined, training, scientific methods, canonical model and deployment workflow. Confirm archive availability without downloading media.

Read DATA_INTEGRATION_PLAN.md, ROADMAP.md, VISION_ROADMAPS.md, TECHNOLOGY_OUTLOOK.md, VR0_BEYOND_THE_SURFACE.md and VR1_STORYBOARD.md. VR1 is complete as concept work. DI4 is approved for GitHub Pages. Verify the Gelman entry and all three dataset selections. DI5 and VR2 remain paused. The SM9.2 model is isolated and both enterprise routes are proposals. RR7 remains live. RR8 and SM9.3 remain deferred.

Preserve scientific safeguards, accessible navy and mint visuals, third-person consulting language and live Pages review for future approved changes. Summarize continuity, verification results, gaps and the live review status. Stop after orientation and wait for my direction. Do not process new data, implement, commit or publish yet.
~~~

## Orientation checklist

1. Confirm the checkout with `git remote get-url origin`, `git status -sb`, `git log -1 --oneline` and `git worktree list`. If missing, use the single-branch main clone in DEVELOPER_SETUP.md to skip archive branches. Run `git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main refs/heads/gh-pages:refs/remotes/origin/gh-pages` and compare their tips with the checkout. Fast-forward a clean main with `git merge --ff-only origin/main`. Preserve local changes and investigate divergence. Never assume a workspace, token or previous temporary directory survived.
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
5. Review [Methods release notes](methods/README.md), the [live model guide](https://murph-jacobs.github.io/OSG/model/) and the RC2 boundary in ARCHITECTURE.md. Inspect both flight planners, the scientific cards and documentation downloads. Run the following baseline checks where supported. The model generator writes tracked artifacts and is unnecessary for orientation.

~~~sh
node checkvertical.mjs
node checkgroundwater.mjs
node checkfield.mjs
node checkpfasflightdata.mjs
node checkreportqa.mjs
python -B scripts/check-hazard.py
~~~

6. Follow [deployment checks](DEPLOYMENT.md) without publishing. Review [PFAS at depth](https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/), including the two findings and the five study locations. Run `node checkrr2.mjs` with the appropriate OSG_URL. Compare the live routes with the build. Check GitHub access separately from public read access. Report missing permissions or unavailable WebGL honestly. A successful fetch alone cannot prove write access.
7. Review the [six demos](https://murph-jacobs.github.io/OSG/#updates), [gallery](https://murph-jacobs.github.io/OSG/#gallery), [evidence](https://murph-jacobs.github.io/OSG/evidence/) and [architecture](https://murph-jacobs.github.io/OSG/architecture/). Read [media recovery](VIDEO_PRODUCTION.md). Confirm tag availability with `git ls-remote origin refs/tags/sitelens-production-v7 refs/tags/sitelens-production-v6.1`. The git tags hold the archives separately from the application.
8. Summarize branch tips, local changes, data and build results, live routes tested, how the workspaces fit together, current training, deferred work and suggested next steps. Flag discrepancies and wait for direction when onboarding.

## Maintaining continuity

At each milestone update current status, completed scope, remaining limitations, reproduction steps and next proposal. Keep the detailed history below it. Update setup or publishing instructions when those procedures change. Link durable assets and name anything that exists only outside Git. Keep secrets and private paths out of the repository. Do not depend on chat uploads or temporary worktrees for recovery.
