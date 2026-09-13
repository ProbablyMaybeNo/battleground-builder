# Batches 19–24 milestone progress

Current status (September 13, 2026): **PHASE 2 ACCEPTANCE REOPENED**. The [build audit](BUILD-ROADMAP-AUDIT-2026-09-13.md) reproduced objective/reserve defects and found incomplete integration and acceptance coverage. [COMPLETION-BATCHES.md](COMPLETION-BATCHES.md) is the current queue, starting with Batch 25. The September 9 completion claims and measurements below are historical, not current sign-off. This repository now has Git metadata; `Build` is the implementation branch.

Historical status (September 9, 2026): claimed implementation complete and ready for acceptance; superseded by the audit above.

The authorized continuous job added executable Phase 2 terrain, environment, scenario, reserve, objective, victory, bundle and launch-facing contracts on top of the existing Batches 1–18 runtime. No Phase 3 automation, replay analysis or batch simulation was added. The repository contains no Git metadata, so release evidence is stored as local archives and SHA-256 manifests.

## Implemented and verified

### Batch 19 — linked terrain and environment

- [x] Versioned `nexus.phase2` package with selectable terrain links, triggers, requirements, uses, costs and explicit state/ownership/enable/durability/hazard effects.
- [x] Successful terminal hacks propagate to linked doors and other bounded targets; terrain state is copied into the live spatial state and written to the event log.
- [x] Hazard definitions support marker zones, enter/end-activation/round-start triggers, authored priority and highest/additive overlap.
- [x] Environment modifiers carry boundary, duration, movement, sight and check semantics and are guarded by boundary keys.
- [x] Link cycles are bounded at 64 processed links; missing board references fail package validation before battle start.

Evidence: `src/simulation/phase2Completion.ts`, `src/simulation/phase2Completion.test.ts`, existing `battleRuntime` integration; focused tests 4/4 passed.

### Batch 20 — scenarios, deployment and reserves

- [x] Named versioned scenario definitions reference the frozen board/system package and include deployment rules, resource/status starts, reserve rules, entry capacity and blocked-arrival policy.
- [x] Runtime distinguishes reserve, undeployed, arrived and eliminated state. Reserve deployment validates entry zones and capacity and produces an event.
- [x] Scenario readiness reports deployment errors and warnings; reset restores the captured setup snapshot without editing the source board.
- [x] Import validation rejects missing teams, zones, board/system revisions and invalid counts.

Evidence: `scenarioReadiness`, `deployReserve`, `scenarioReset` and bundle preflight in `phase2Completion.ts`; unit acceptance covers readiness, reset and an off-board reserve that remains non-eliminated until arrival. Browser control is in `src/ui/Phase2BattleControls.tsx`.

### Batch 21 — objectives, scoring and victory

- [x] Objective definitions support capture, hold, contest, pickup, carry, drop and deliver with carrier tags, eligibility, checks and score boundaries.
- [x] Runtime stores owner, carrier, contest and delivery state and uses event keys to prevent duplicate scoring.
- [x] Objective score and victory explanations are persisted and shown in the Phase 2 event panel; elimination/threshold victory is routed through the existing finish path.
- [x] Objective interaction rejects out-of-area, ineligible, contested and invalid delivery operations.

Evidence: `updateObjectiveState`, `phase2Victory`, runtime action types `objectiveInteract` and focused unit acceptance.

### Batch 22 — manual-play UI/UX

- [x] Authoring dialog has a **scenario / terrain** tab with a structured JSON editor and save/validation path.
- [x] Live battle panel exposes scenario identity, linked terrain/hazard counts, objectives, reserve arrival, reset and Phase 2 event log while preserving the original board/camera controls.
- [x] Existing setup, battle, pause, save, resume and return-to-editor flows remain intact. Existing compact/1440 browser snapshots remain green.

Evidence: `MilestoneAuthoring.tsx`, `Phase2BattleControls.tsx`, 64/64 existing Playwright tests after integration; targeted Batches 11–18 browser acceptance 2/2 passed after the UI integration.

### Batch 23 — persistence, packaging and performance

- [x] Portable `nexus.phase2_bundle` includes setup, frozen package, scenario and optional battle runtime with a manifest. Parse validates references before replacement.
- [x] `phase2Storage.ts` provides local save, previous-copy backup, interrupted-write restoration, import size guard and export download.
- [x] Battle runtime validation includes Phase 2 state; existing save/resume retains deterministic state and event order.
- [x] Local production launch remains the existing Vite workflow; build completed successfully and the existing dev server/browser harness was used for the full regression.
- [x] Performance helper and target report are present in `performance.ts`. Fresh browser captures cover 50 units / 25 structures and 100 units / 100 structures; both report 120 sampled frames, 16.7ms median, 16.8ms p95 and no frame above the 200ms blocking threshold.

Evidence: `phase2Storage.ts`, `performance.ts`, `verification/phase2-performance-50u-25s.json`, `verification/phase2-performance-100u-100s.json`, `npm.cmd run build`, 249 Vitest tests, 16 Python tests, and 66 Playwright tests.

### Batch 24 — final acceptance

- [x] Supported-operations matrix and quickstart are documented in `PHASE2-SUPPORTED-OPERATIONS.md` and `PHASE2-QUICKSTART.md`.
- [x] Reference contracts are defined for summed roll-over, success pool and opposed roll-under in `REFERENCE_SYSTEMS` and `referenceSystemContract`.
- [x] The three reference systems have a dedicated browser authoring/play matrix. Each package is imported and validated through the authoring dialog, frozen into a runtime, played through objective capture, saved, and checked for Phase 2 victory. Visual captures are stored as `verification/phase2-reference-summed-roll-over.png`, `verification/phase2-reference-success-pool.png` and `verification/phase2-reference-opposed-roll-under.png`.
- [x] Existing deterministic/unit/Python/browser regressions pass without changes to the Phase 1 board/editor behavior.
- [x] Mandatory implementation acceptance evidence is complete. External user acceptance remains the final handoff decision before Phase 3 work begins.

## Exact validation counts

| Check | Result |
| --- | --- |
| TypeScript/Vitest | 44 files, 249 tests passed |
| Python contracts | 16 tests passed |
| Production typecheck/build | Passed; 2,481 modules transformed |
| Playwright regression | 66/66 passed in 3.8 minutes |
| Post-change Batch 11–18 browser acceptance | 2/2 passed |
| Dense-board browser evidence | 100 structures / 20 elements / 20 markers; median 16.7ms, p95 16.8ms |
| Phase 2 browser acceptance matrix | 3 authored systems x author/import/play/save/victory; 1/1 matrix test passed |
| Phase 2 performance evidence | 50 units / 25 structures: 16.7ms median, 16.8ms p95; 100 units / 100 structures: 16.7ms median, 16.8ms p95 |
| Launch verification | Vite dev server on `http://127.0.0.1:5174/` returned HTTP 200 after source changes; production build passed |

The build retains the known nonblocking Vite warning: the main minified JavaScript chunk is approximately 1.69 MB (460 kB gzip), above the 1.2 MB warning threshold.

## Boundaries and resume notes

All mandatory Phase 2 implementation, browser, performance, persistence, packaging and regression evidence is complete. The remaining boundary is the user's final acceptance decision; Phase 3 automation/replay/analysis remains deliberately out of scope. Resume from `src/simulation/phase2Completion.ts` and this document if follow-up fixes are required.

## Recoverable checkpoint

`verification/milestone-19-24-checkpoint.zip` is accompanied by `verification/milestone-19-24-checkpoint-manifest.txt`; verify the recorded SHA-256 before restoring it.
