# Batch 36 review — Phase 3 release verification

September 14, 2026. **Batches 34–36 are implemented and verified; Phase 3 build work is complete and presented for user acceptance.** This does not record the user's final approval. The user authorized all three batches and the subsequent browser pass as one job.

Work began on clean Build at fec66d9. Fetch/prune and a fast-forward-only integration of origin/main reported already up to date. No branch switch, push or cross-branch release merge was performed. The release commit on Build and its archived source are the reproducible snapshot.

## What shipped

- Explained recorded playback with stepping, seek, rounds, speed, original board geometry and event/check/policy detail (Batch 34).
- Atomic paired experiments, rule/profile/weapon variations, traceable metrics, uncertainty, exclusions, board heatmaps and portable JSON/CSV analysis (Batch 35).
- Three selectable reference systems with optional automation setup; release quickstart, performance budgets, recovery guidance and full release evidence (Batch 36).
- Browser-found fixes for circular unit profiles, designer stat IDs in starter rules, basic objective targets, switching between saved games and cover inspection after casualties. These preserve the existing UI layout and shared simulation engine.

See [Batch 34](BATCH34-REVIEW.md), [Batch 35](BATCH35-REVIEW.md), [hands-on browser matrix](PHASE3-MANUAL-ACCEPTANCE.md) and [quickstart](PHASE3-QUICKSTART.md).

## Verification results

Environment: Windows, Python 3.13, repository-installed Node/TypeScript/Vite/Playwright; exact versions and source hashes in verification/phase3-release/release-manifest.json. Development origin 5221; final production origin 5222. Original user origin 5199 preserved.

| Check | Result and evidence |
| --- | --- |
| Baseline | Build passed, 413 TypeScript tests and 16 Python tests passed before implementation. |
| Final build | npm run build: TypeScript and production bundling passed; build-final.txt. Simulation/replay UI loads as a separate chunk. |
| Full TypeScript | npm test: **425 passed in 55 files**; unit-final.txt. |
| Python | py -3.13 -m unittest discover -s simulation -p "test_*.py": **16 passed**; python.txt. |
| Complete application browser suite | PLAYWRIGHT_BASE_URL=http://127.0.0.1:5221 npx playwright test: **131 passed**; application-final.txt. This full run preceded the final two focused UI restore/casualty repairs. |
| Final production coverage after repairs | Ten authoring, replay/comparison, three-reference and cross-game/casualty workflows: **10 passed**; production-verified.txt. The suite includes both 1024 and 1440 replay/analysis widths and console/page-error collection. |
| Independent production QA | QA_BASE_URL=http://127.0.0.1:5222 npx playwright test --config testing/playwright.config.ts: **25 passed**, zero unexpected/skipped/flaky; qa-final.txt and qa-summary.json. |
| Hands-on production | Created custom board/stats/unit/teams/check, deployed, manually fought to victory, saved/reloaded, compared/replayed, ran all three references, paused/recovered exactly 100 actions, restored a different game; PHASE3-MANUAL-ACCEPTANCE.md. |
| Diff validation | git diff --check with cr-at-eol enabled passed; existing mixed line endings retained. |

The final focused production command is:

`npx playwright test e2e/phase3-restore.spec.ts e2e/content.spec.ts e2e/batch1Authoring.spec.ts e2e/batch34-36.spec.ts e2e/phase3-examples.spec.ts --grep-invert "archive round trip"`

The archive contract test imports development modules, so it runs in the complete development suite, not against production assets. That is a test-environment distinction, not skipped archive verification.

## Performance and parity

Budgets were recorded before measurement in PHASE3-RELEASE-VERIFICATION.md. Raw observations are in verification/phase3-release/performance-summary.json.

| Workload | Observed | Target |
| --- | --- | --- |
| Ordinary editor, 8 structures, 20 inputs | p95 14.5 ms | ≤150 ms |
| Stress editor, 100 structures, 20 inputs | p95 40.1 ms | ≤250 ms |
| Sustained 50-unit battle, 25 structures, 20 manual moves | p95 browser event duration 192 ms, largest long task 198 ms; exact final position and AP saved | Stress ≤250 ms; inherited long-task gate ≤200 ms |
| Six small runs, two workers | 20 committed actions in 1.53 seconds, ~13 actions/second | ≤120 seconds, ≥0.5 actions/second |
| Validate 1,000 recorded events | 985 ms | ≤5,000 ms |
| Replay seek | p95 85 ms | ≤200 ms |
| Observe and compare 100 small-run replicas | 67 ms | ≤2,000 ms |
| Extra replay JS heap | 63.3 MiB | ≤128 MiB |

The 1,000-event and 100-observation workloads are synthetic and explicitly labeled. Timing is workstation-specific, not a universal hardware guarantee. Replay retains at most eight reconstruction checkpoints; batch/archive/checkpoint size limits preserve prior saves on failure.

The real Python check service produced complete interactive-command/headless/replay equivalence for summed roll-over (131 actions, 51 checks), success pool (17 actions, 7 checks), and opposed roll-under (5 actions, no numeric check required on that automated path). Separate manual UI and Python integration checks exercised opposed dice. These results verify engine consistency, not strategy quality or balance.

## Failures investigated and resolved

The earlier whole-app run passed 123/126: one 202 ms long task versus a 200 ms gate, plus two inspector screenshot comparisons. A later development timing sample reached 204 ms. Production sustained input passed; the final complete suite passed the unchanged 200 ms gate at 198 ms. This gate remains timing-sensitive and is documented rather than weakened.

The inspector images were traced to old goldens captured while both bundled fonts had failed to load. The current build loaded both fonts correctly; computed typography settings were unchanged. Added explicit font-loaded assertions and refreshed only the four affected element/marker goldens. The complete suite then passed without snapshot updates. Evidence: font-load-comparison.json, font-baselines.txt and icon-baseline.txt (historical diagnostic filename; the cause was fonts).

The hands-on pass found five real behavior defects; their fixes and exact retests are recorded in PHASE3-MANUAL-ACCEPTANCE.md. A draft restore regression initially used invalid fabricated unit IDs; corrected the fixture to use its team's generated identities, then both restore tests and the final ten-workflow production run passed. One diagnostic production invocation incorrectly targeted a development-module archive test; its proper development run passed.

The THREE.Clock dependency deprecation is a remaining warning. No unresolved product error remained in the final targeted production workflows. Earlier errors are retained in the investigation record; this is not a claim that the whole development session had no errors.

## Phase 3 checklist audit

| Original completion requirement | Evidence |
| --- | --- |
| Validate/version/save/export game systems | gameSystemPackages/advanced validation unit coverage; authoring and portable browser tests |
| Custom stats, profiles, equipment and effects | content/equipment/status suites; custom hands-on design; round-base/custom-stat regressions |
| Supported dice families | Python 16, reference integration, three full reference/parity runs and hands-on checks |
| Forces and model deployment | content/deployment/footprint suites; custom two-team deployment; original editor QA |
| Movement/elevation/sight/cover/terrain | spatial acceptance, reference integration, full e2e interior/bridge/woods/destruction/reaction matrix |
| Complete manual combat and tactical choices | Batches 1–30 regressions; custom hands-on elimination victory; full shared-engine command paths |
| Objectives/scenarios/victory | phase2 acceptance and completion suites; reference outcomes; five-point default-scenario regression |
| Persistence and explained replay | corruption/abort/quota/migration tests; save/reload hands-on; replay hash-chain and old-engine read-only tests |
| Automated battles and batches | Batches 31–33 plus complete parity, cancellation/restart, explicit unsupported/capped outcomes |
| Traceable comparisons and uncertainty | Batch 35 statistical/unit/weapon/archive tests; paired UI workflow and JSON/CSV reconciliation |
| Original editor and readable interface | complete application suite, independent QA 25, loaded-font goldens, keyboard isolation, 1024/1440 review |

Jobs 36.1–36.6 are delivered as implementation, verification, documentation and presentation for acceptance. User approval itself is pending and is not inferred from these tests.

## Limits and follow-up

This remains a local-first individual-model game testing tool with supported authored operations. It does not translate arbitrary rulebooks, provide every possible game mechanic, learn optimal strategies, or establish balance from a few seeds. Experiments vary one supported field at a time. Old runs without replay data remain exportable but cannot acquire missing history. Engine changes require fresh execution batches; compatible old recordings remain inspectable. Resource metrics use net per-action changes; heatmaps count arrivals/transitions.

The hands-on browser API could not perform right-button building drags; those and the full spatial matrix were verified in actual automated browser tests. No new physical Windows restart was performed; prior accepted Phase 2 restart evidence is retained. Final user review is the remaining release acceptance step.

Reproduction: install locked dependencies, run build/unit/Python tests and the application/QA browser suites against their documented origins. Fixed examples live in src/simulation/referenceBattles.ts; dedicated fixtures in src/testing/runFixtures.ts and e2e. The source ZIP is generated from the final Build commit as test-results/phase3-release.zip, with a SHA-256 sidecar. Original historical verification artifacts are unchanged.
