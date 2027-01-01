# Resume SiteLens

The owner approved the broader [VR0 · Beyond the Surface](VR0_BEYOND_THE_SURFACE.md) narrative. The [VR1 storyboard](VR1_STORYBOARD.md) is ready for owner review. Lead with one fictional industrial landscape and seven themes. Keep the Cape Cod comparison in Reporting Reimagined. Read the [VR and CSM roadmaps](VISION_ROADMAPS.md) and [technology outlook](TECHNOLOGY_OUTLOOK.md). VR2, public implementation, scientific modeling and the pilot await separate approval. RR7 remains live. RR8 and SM9.3 remain deferred.

SiteLens is a working public environmental investigation product. OSG is the repository name. A fresh thread can recover the project from Git without the previous chat. Treat the latest user request as the assignment and the roadmap as background.

## Message for a new thread

~~~text
Resume SiteLens, our open-source environmental remediation and geospatial visualization platform.

Repository https://github.com/murph-jacobs/OSG.git
Branch main
Live website https://murph-jacobs.github.io/OSG/

Read AGENTS.md, HANDOFF.md and CODEX_START_HERE.md in order. Complete the orientation checklist and read the linked project documentation. Confirm the latest GitHub branches, restore the local environment, verify both Cape Cod datasets and review the live site, both applications, Flight Studio, training, Scientific Methods and the data model guide.

RR1 defined the Reporting Reimagined investigation, manuscript and design. Read REPORT_NARRATIVE_GUIDE.md, RR1_PFAS_REPORT.md and RR1_REPORT_DESIGN.md with the latest handoff. The owner chose third-person consulting language and especially likes question-led sample C. RR2 added a public preview of chapters 1 and 2. Retain the navy and mint cover, labels and shape cues. RR3 added interactive figures and laboratory cards. Run checkrr3.mjs alongside checkrr2.mjs. RR4 added the measured section and guided underground views. Include checkrr4.mjs and review the RR5 screening and conclusions with checkrr5.mjs. Review the RR6 PDF and test the downloads with checkrr6.mjs after the PDF build in DEPLOYMENT.md. RR6.1 added Figure 1A and the landscape exhibit on page 4 of Edition 02. Include checkrr61.mjs for the three map views, responsive callouts and full-screen laboratory records. RR6.2 adds the compound selector, editable boxes, findings and share links. Include checkrr62.mjs for all 28 compounds and the expanded controls. RR7 added the Reporting Reimagined homepage section after Capabilities. Review #reporting and run checkrr7.mjs with the landing, rotation and gallery checks. RR8 is deferred by owner decision. Read the [RR8 repeatable authoring plan](RR8_AUTHORING_PLAN.md) and await stakeholder feedback and explicit approval before starting any phase.

We finished PM2.15. Review the V7 film, six showcases, gallery, evidence and architecture diagrams. Read VIDEO_PRODUCTION.md for the archived audio and video sources. Leave the large archives on GitHub unless editing media.

We completed SM9.2, Canonical Data Model Refinement and Enterprise Readiness. SiteLens is a public demonstration. The RC2 model is an isolated reference design. SM9.3 is deferred. I want to consider stakeholder demonstrations, feedback and potential pilot needs before investing in more integration work.

Preserve the scientific safeguards, visual consistency and existing application behavior. I review approved website and application changes on live GitHub Pages. Follow DEPLOYMENT.md for future commits, pushes, publishing and live verification.

First summarize the product, architecture, delivered capabilities, scientific limits, deployment workflow, verification results, access gaps and recommended next steps. Stop after orientation. Do not implement, commit or publish anything yet.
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
