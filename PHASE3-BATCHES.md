# Phase 3 delivery batches

Status: fully planned, implementation not started. The user authorized branch synchronization and creation of this plan. Phase 2 acceptance and actual computer-restart recovery verification remain open; planning does not close those checks.

## Execution order

| Batch | Deliverable | Jobs | Dependency |
| --- | --- | --- | --- |
| [31](BATCH31-JOBS.md) | Deterministic automated player and per-team control | 31.1-31.7 | Phase 2 acceptance |
| [32](BATCH32-JOBS.md) | Headless execution, durable records and checkpoints | 32.1-32.5 | 31 |
| [33](BATCH33-JOBS.md) | Repeatable batches, bounded workers and recovery | 33.1-33.5 | 32 |
| [34](BATCH34-JOBS.md) | Explained replay, navigation and overlays | 34.1-34.5 | 32; delivered after 33 review |
| [35](BATCH35-JOBS.md) | Controlled comparisons, metrics and heatmaps | 35.1-35.6 | 33-34 |
| [36](BATCH36-JOBS.md) | Full regression, performance and release acceptance | 36.1-36.6 | 31-35 |

There are 34 jobs across six batches. [COMPLETION-BATCHES.md](COMPLETION-BATCHES.md) remains the canonical checkbox queue. Each linked job document adds architecture guidance, deliverables and browser acceptance. Keep job status synchronized with that queue; retain historical Batches 1-30.

## Roadmap coverage

The approved phase revision moved manual tactical mechanics (former 3.0) into Phase 2. The remaining Phase 3 scope in [PHASE2-PLAN.md](PHASE2-PLAN.md) maps as follows.

| Roadmap requirement | Delivery and verification |
| --- | --- |
| 3.1 Explicit objective/aggression/risk/target/movement policies | 31.1-31.4; 31.7 |
| All supported decisions; human/human, human/automated, automated/automated | 31.2, 31.5-31.7 |
| Isolated execution, deterministic parity and durable records | 32.1-32.5 |
| Run count, seeds, progress, speed, cancellation, resume and failures | 33.1-33.5; loop bounds in 31.6 and 32.4 |
| 3.2 Explained event/round replay without new dice | 34.1-34.5 |
| Controlled rule/unit/weapon comparisons with frozen metadata | 35.1, 35.5-35.6 |
| All required metrics, distributions, uncertainty and exclusions | 35.2-35.3, 35.6 |
| Movement/casualty/objective heatmaps and JSON/CSV exports | 35.4-35.6 |
| 3.3 Three authored systems and spatial/tactical coverage | 36.1 |
| Migration, persistence, invalid references and interrupted saves | 36.2-36.3 |
| Real designer workflow, keyboard/mouse and original editor regressions | 36.3 |
| Measured performance, documentation, examples and release archive | 36.4-36.5 |
| Full completion checklist and explicit release acceptance | 36.6 |

Batch 36 revalidates every item in the original Phase 3 completion checklist, including inherited system/content authoring, dice families, force deployment, spatial rules, manual combat and objectives. Existing Phase 2 coverage is a foundation, not a waiver of release regression testing.

## Working protocol

Start each repository session by checking the branch and dirty state, fetching current remote main and integrating it into the working branch before editing. Preserve uncommitted work and inspect worktree ownership. Keep main canonical; implement on Build. Merge and push only within user authorization.

Before coding each batch, inspect the relevant engine, domain types, stores, persistence and current tests. Use the same manual command engine for automated and headless execution; do not duplicate game rules. Freeze and version scenario, system, policy, engine and random inputs in run records. Unsupported decisions must produce explicit diagnostics.

Review each batch with its implementation, tests, browser evidence and limitations before proceeding unless the user authorizes a continuous pass. No Phase 3 implementation is included in this planning change. Begin Batch 31 once the Phase 2 gate is closed and implementation is authorized.
