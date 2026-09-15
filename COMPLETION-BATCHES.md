# Phase 2 completion and Phase 3 delivery batches

Created September 13, 2026 from `BUILD-ROADMAP-AUDIT-2026-09-13.md`, the approved `PHASE2-COMPLETION-PROPOSAL.md` and Phase 3 requirements in `PHASE2-PLAN.md`.

This is the current execution queue. Batches 1–24 remain historical records. Their completion claims do not override the reopened Phase 2 gate. Batch numbers continue at 25 to preserve those records.

Authorization: the user explicitly authorized merging completed work into main and completing Batches 27-30 in one continuous pass. Batch 27 was already verified. Batches 28-29 and the Batch 30 implementation/verification work are now delivered; see `BATCH28-30-REVIEW.md`. Phase 2 was subsequently accepted through the user instruction to begin Phase 3. Windows restart recovery passed on September 14; see verification/phase2-windows-restart.md. The user then authorized Batches 31-33 as one continuous job. Those batches are implemented and targeted acceptance is verified; see BATCH31-33-REVIEW.md. The user subsequently authorized Batches 34-36 and a complete browser pass. All six Phase 3 batches are now implemented and verified; see BATCH36-REVIEW.md. Final user release acceptance remains pending.

## Common completion requirements

Every implementation job includes its domain contract, runtime execution, validation, authoring/control wiring, persistence and readable errors/logs where relevant. Add meaningful legal/illegal/boundary and save/resume tests; verify affected browser workflows on the original board. Invalid/cancelled operations must not mutate state or spend resources. Preserve old saves and frozen system snapshots. Unsupported operations must be rejected explicitly rather than silently stored or ignored.

Run the build and applicable TypeScript/Python/browser suites. Report baseline failures separately from regressions. Commit verified implementation changes on `Build`. The separately authorized pre-implementation merge into main is recorded in the review; no remote push is included. Record evidence and remaining limitations in the batch review. Phase completion requires execution and acceptance, not checked documentation boxes.

## Phase 2

### Batch 25 — Objective pickup, drop and delivery correctness

Status: IMPLEMENTED AND VERIFIED; READY FOR REVIEW. See `BATCH25-REVIEW.md`. The user authorized continuation to Batch 26.

- [x] **25.1** Define valid operations for capture/hold/contest and portable pickup/carry/deliver objectives; reject mismatched operations, invalid carriers and repeated delivery.
- [x] **25.2** Resolve pickup reach at the source or dropped position, delivery reach at the authored destination, using existing base geometry and authored range. Reject remote/incorrect-elevation delivery without changing state.
- [x] **25.3** Permit only the carrier to drop/deliver; persist the actual drop position, permit legal re-pickup there, and keep source board markers unchanged. Preserve saves that predate dropped-position state.
- [x] **25.4** Expose correct objective controls and visible carrier/destination/drop/delivery state. Share runtime legality explanations with the UI; guard turn/activation and pending-choice boundaries.
- [x] **25.5** Validate objective marker/team/tag references and persisted position/carrier state. Record operations and points consistently, with no awards for drop or duplicate delivery.
- [x] **25.6** Add regression tests for geometry, invalid/foreign/dead carriers, state immutability, operation mapping and save/resume; verify pickup → move → drop → reload → pickup → delivery in the browser at desktop and compact widths.
- [x] **25.7** Reconcile active roadmap status, document the interaction contract and remaining scoring/casualty policies, run build/regressions, commit and stop for review.

Acceptance: the wrong-location delivery defect is closed; the complete manual carrying workflow is usable and persists. Optional check/payment policies, casualty-driven drops and boundary scoring are explicitly assigned to Batch 28, not claimed complete here.

### Batch 26 — Scenario initialization, reserves and reset

Status: IMPLEMENTED AND VERIFIED; READY FOR REVIEW. See `BATCH26-REVIEW.md`. Reopens original Batch 20. The user authorized continuation to Batch 27.

- [x] **26.1** Validate teams/alliances, deployment order/zones, counts, model positions, setup choices and all reserve references before starting; reject invalid packages without replacing valid data.
- [x] **26.2** Apply authored starting resources/statuses once through existing resource/status systems; validate IDs, limits and immutable snapshots.
- [x] **26.3** Execute battle-start/round-start/team-turn-start/manual reserve timing exactly once, surviving save/resume.
- [x] **26.4** Enforce reserve ownership, permitted entry zones, base/elevation/terrain/collision legality and capacity; allow a user to select a legal entry position/alternative zone on the existing board.
- [x] **26.5** Execute remain-reserve/choose-entry/eliminate outcomes as real state transitions; preserve distinctions between reserve, undeployed, arrived, incapacitated and eliminated.
- [x] **26.6** Reset all scenario/battle state from the original snapshot, including random/check progress, activations, resources, statuses, reserves, objectives, equipment, pending choices and logs; honor reset eligibility without editing the source library/board.
- [x] **26.7** Verify blocked arrivals, wrong-team/wrong-zone attempts, boundaries, reset and restart in runtime and browser tests; publish review and commit.

Acceptance: a custom scenario applies its starts, deploys reserves legally at the intended time and resets to equivalent initial state. See the Batch 26 review for the supported opposing-team contract, deterministic automatic entry search and older-save reset limitation. Phase 2 still requires Batches 28–30.

### Batch 27 — Executable linked terrain, hazards and environment

Status: IMPLEMENTED AND VERIFIED; READY FOR REVIEW. See `BATCH27-REVIEW.md`. Reopens original Batch 19. The user authorized continuation through Batch 30.

- [x] **27.1** Validate and execute linked terrain triggers, requirements/tags, success conditions, uses and resource costs; enforce bounded deterministic propagation and missing-reference errors.
- [x] **27.2** Wire ownership, enable/disable, durability/destruction, door and hazard effects into authoritative spatial/runtime state and logs, including chained interactions and support-loss handling.
- [x] **27.3** Run hazard enter/end-activation/round-start triggers on supported normal, advanced and forced movement; apply damage/status/movement cost with explicit additive/highest overlap policies, without duplicate application.
- [x] **27.4** Apply environment movement-cost, sight-range and check modifiers at authored boundaries and durations; remove expired contributions without rewriting base values.
- [x] **27.5** Expose readable active effects and configuration errors through the existing authoring/battle panels; reject unsupported terrain/environment requests explicitly.
- [x] **27.6** Verify legal/illegal/cyclic links, conflicting effects, expiry, movement modes and interrupted-save equivalence; publish review and commit.

Acceptance: terrain/environment definitions measurably affect legality/results, expire correctly and resume identically.

### Batch 28 — Objective checks, scoring, victory and lifecycle integration

Depends on Batches 25–27. Reopens original Batch 21.

- [x] **28.1** Resolve authored objective interaction checks and explicit action/resource payment policies through the existing check/action engine; explain failed checks and preserve pending/manual dice state.
- [x] **28.2** Execute hold/contest and interaction/activation/team-turn/round/battle-end scoring once per intended boundary; reconcile legacy and Phase 2 score totals and prevent repeat-award exploits.
- [x] **28.3** Define and execute carrier casualty/incapacitation, forced movement, handoff/drop and contested eligibility policies; display moving/dropped objective state on the existing board.
- [x] **28.4** Execute authored threshold/elimination/survival/extraction and bounded AND/OR combinations; validate required parameters and preserve legacy configurations explicitly.
- [x] **28.5** Apply scenario round limits, reserve-aware elimination, simultaneous victory/ties and no-progress/manual-end policies with one authoritative finish path.
- [x] **28.6** Provide readable objective/check/scoring/victory controls and explanations without silently mapping operations to capture; preserve source snapshots.
- [x] **28.7** Verify multi-objective play, boundary transitions, failed checks, pending reactions, repeated commands and save/reload through legitimate victories; publish review and commit.

Acceptance: configured scoring and victory rules determine results, with logs that reconcile to state and no duplicate awards.

### Batch 29 — Portable persistence, recovery and local launch

Implemented and verified; see `BATCH28-30-REVIEW.md`. Reopens original Batch 23 reliability obligations. Actual OS restart remains a separate user-side verification.

- [x] **29.1** Connect portable board/system/scenario/optional-runtime bundles to app save/load/import/export; validate manifests, all references and runtime snapshots before replacement.
- [x] **29.2** Integrate previous-copy backup, recoverable interrupted writes and visible recovery choices; test first save, subsequent saves, corruption, quota failures and interrupted operations.
- [x] **29.3** Provide the required larger-record local storage path where browser quota is insufficient; retain migrations and atomic replacement semantics across existing save formats.
- [x] **29.4** Preserve pending sequences/interrupts, random state/version metadata, costs and effects exactly through bundle round trips; no reroll or duplicate effects on resume.
- [x] **29.5** Deliver a supported local launch/stop workflow outside Codex, dependency detection for Python/service runtime and actionable failures; verify production preview/service connectivity.
- [x] **29.6** Verify restart/reopen, backup recovery, import/export and sustained manual play. Record any OS-restart step requiring the user's actual restart rather than claiming a server restart is equivalent.
- [x] **29.7** Publish persistence/launch guidance, exact evidence, limitations and review; commit.

Acceptance: a user can launch locally, reopen the same battle and recover valid data after simulated storage failures.

### Batch 30 — Phase 2 acceptance and handoff

Implementation and verification delivered; user acceptance and Windows restart recovery completed September 14. See `BATCH28-30-REVIEW.md`. Reopens original Batches 22–24.

- [x] **30.1** Reconcile every original Batches 19–24 requirement with code, controls, persistence and evidence; close remaining functional gaps, reject unsupported fields and replace stale completion claims.
- [x] **30.2** Repair inherited spatial/display test navigation; review each visual mismatch and update only accepted baselines, retaining layout/interaction assertions and renderer tolerances.
- [x] **30.3** Complete editor field/error/focus/keyboard review, compact layout, long-name libraries and direct reduced-motion camera runtime checks. Fix workflow blockers without unrelated redesign.
- [x] **30.4** Author three distinct reference systems: summed roll-over, success pool and opposed/roll-under, with materially different turn/resource/scenario rules.
- [x] **30.5** Play those systems to legitimate results across interior/elevated combat, reactions, area effects, reserves, hazards, carrier objectives and scoring; include pending-choice save/resume and restart.
- [x] **30.6** Run all TypeScript/Python and inherited/independent QA browser suites, old-save migrations, invalid references and original board-editor regressions; resolve failures rather than importing another branch's pass counts.
- [x] **30.7** Profile ordinary and stress scenes plus sustained manual play/input latency. Meet documented 50-unit/25-structure and 100-unit/100-structure targets; investigate the large bundle and measured slow paths.
- [x] **30.8** Publish accurate supported operations, quickstart, troubleshooting, fixtures and a recoverable release snapshot/hash manifest; list any explicitly accepted limitations.
- [x] **30.9** Present Phase 2 acceptance evidence to the user and obtain acceptance before Phase 3 implementation. Never mark the phase complete based solely on the final batch's code presence.

Acceptance: all mandatory manual-platform jobs pass or have an explicit accepted scope change; no unresolved illegal-resolution/data-loss/core-workflow/reproducibility defect.

## Phase 3

Detailed job listings and full roadmap coverage: [PHASE3-BATCHES.md](PHASE3-BATCHES.md). The user has authorized synchronizing completed work across main, Build, Testing and UI/UX and preparing these six batches. This supersedes the earlier no-push scope for the synchronization task; implementation and Phase 2 acceptance status remain unchanged.

The streams below implement the remaining 3.1–3.3 requirements from `PHASE2-PLAN.md`; its old 3.0 scope is now Phase 2. Batches 31-33 are implemented with targeted acceptance verified. Batches 34-36 remain planned; the combined review records two inspector visual-reference checks for release follow-up.

### Batch 31 — Deterministic automated player

Depends on Phase 2 user acceptance.

- [x] **31.1** Define versioned policy contracts for objective priorities, aggression/risk, targets, movement preferences, tie-breaks and fallbacks.
- [x] **31.2** Enumerate legal candidates for every supported action and pending decision: equipment/loadouts, checks, morale, objectives, reserves, reactions and interrupts. Reject unsupported configurations before execution.
- [x] **31.3** Implement deterministic route/destination selection respecting the existing measured-inch geometry, bases, floors, links, costs and authored movement policies.
- [x] **31.4** Select and execute through the same manual engine; record candidate rejection and decision explanations, policy version and deterministic random inputs.
- [x] **31.5** Expose human/human, human/automated and automated/automated control, speed/pause and explicit pending-choice ownership on the existing board.
- [x] **31.6** Detect no legal action/stalemate and bound action/reaction/turn loops; distinguish stalled/capped/unsupported from valid victory.
- [x] **31.7** Verify identical seed/policy outcomes and manual-command parity with representative mechanics and browser workflows; publish review and commit.

Acceptance: one complete inspectable bot battle, with deterministic decisions and no bypass of legality.

### Batch 32 — Headless execution and durable run records

Depends on Batch 31.

- [x] **32.1** Establish a shared battle-run contract and choose the worker/service boundary using the existing TypeScript battle engine and Python numeric resolver; do not create a divergent rules implementation.
- [x] **32.2** Run complete battles without rendering while retaining legal actions, decisions, events and final state; isolate work from the editor.
- [x] **32.3** Persist initial snapshots, commands/decisions, engine/system/scenario/policy versions, seeds and outcome diagnostics with stable run IDs.
- [x] **32.4** Implement run cancellation, failures, time/turn/action caps and resumable checkpoints with explicit status records.
- [x] **32.5** Verify interactive/headless equivalence, deterministic resume, unavailable Python/service handling and editor responsiveness; publish review and commit.

Acceptance: a headless run and its interactive counterpart agree, and interrupted execution resumes without duplicate work.

### Batch 33 — Repeatable simulation batches

Depends on Batch 32.

- [x] **33.1** Author run count, seed sets, scenarios, policies and speed/concurrency with validation and immutable batch manifests.
- [x] **33.2** Schedule isolated workers with bounded resource use and deterministic run identities/order-independent aggregation.
- [x] **33.3** Expose progress, cancellation, partial results, failed/capped/unsupported diagnostics and restart/resume checkpoints.
- [x] **33.4** Persist completed results before cancellation/worker failure; prevent duplicate run accounting on resume/retry.
- [x] **33.5** Verify repeatable batches, crash recovery, mixed failures, cancellation and UI responsiveness under representative load; publish review and commit.

Acceptance: a batch can finish or stop safely, retaining completed runs and reproducing them from its manifest.

### Batch 34 — Explained replay

Depends on Batch 32; present after Batch 33 review.

- [x] **34.1** Reconstruct playback from stored snapshots/events without new dice draws; validate event order/version compatibility and missing/corrupt records.
- [x] **34.2** Implement event stepping, round navigation, play/pause/speed and seek with deterministic intermediate states.
- [x] **34.3** Render movement/attack/objective/casualty overlays on the original board and readable roll/modifier/cover/effect/decision explanations.
- [x] **34.4** Keep replay state separate from editable boards and live battles; support reopen/export of run records without mutating sources.
- [x] **34.5** Verify replay final/intermediate state against recorded runs, interrupted actions, seek order, large logs and browser controls; publish review and commit.

Acceptance: users can inspect why a result happened and reproduce its state without rerunning the battle.

### Batch 35 — Controlled experiments, metrics and heatmaps

Depends on Batches 33–34.

- [x] **35.1** Define version comparisons using shared scenarios, seed sets and policy versions; vary only selected rules/units/weapons and store experiment metadata.
- [x] **35.2** Aggregate win/draw rates, casualties, damage, objective scores, game length, resource use and action effectiveness from underlying run records.
- [x] **35.3** Present distributions, sample counts, uncertainty intervals and explicit failed/capped/unsupported exclusions; explain limits of conclusions about balance.
- [x] **35.4** Add board heatmaps for movement, casualties and contested objectives with interpretable scales and traceability to runs.
- [x] **35.5** Provide reproducible reopen and JSON/CSV exports for manifests, raw results and summaries; reconcile exported totals to logs.
- [x] **35.6** Verify controlled comparisons, determinism, statistical edge cases, filtering/exclusions, exports and browser exploration; publish review and commit.

Acceptance: an experiment can be reopened/reproduced and each comparison reconciles to its underlying runs.

### Batch 36 — Phase 3 release acceptance

Depends on Batches 31–35.

- [x] **36.1** Run the three distinct reference systems through complete manual and automated battles, covering interiors/elevation/bridges/woods/destruction/reactions/objective victory.
- [x] **36.2** Prove interactive/headless/replay equivalence, batch cancellation/restart, corrupted/interrupted saves, old board migration and frozen version handling.
- [x] **36.3** Run complete engine/Python/browser/QA regressions and real designer workflows; verify original editor functionality, console/network failures, keyboard conflicts and readable interfaces.
- [x] **36.4** Measure sustained worker throughput, memory, large replay/experiment data, ordinary/stress rendering and input latency against recorded targets; fix bottlenecks.
- [x] **36.5** Deliver examples, supported policy/rule operations, limitations, local setup, recovery and troubleshooting documentation; archive reproducible fixtures and a release snapshot.
- [x] **36.6** Audit the complete Phase 3 checklist against evidence, report remaining accepted limitations and present final user acceptance.

Acceptance: the full Phase 3 checklist passes with recorded evidence, not just the presence of the new interfaces.

## Scope exclusions

Online multiplayer/accounts/cloud collaboration, campaigns, photorealistic miniature pipelines, unrestricted scripts/prose execution and unlisted specialist mechanics remain outside this plan. Batch counts are work packages, not equal time estimates. Newly discovered required fixes belong in the relevant batch with explicit status; do not silently omit them to reach a completion claim.
