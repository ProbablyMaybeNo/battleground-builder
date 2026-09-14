# Batch 31 review - first automated-player increment

Status: INITIAL INCREMENT IMPLEMENTED AND VERIFIED. Batch 31 remains in progress; Batches 32-36 have not started. The user authorized Phase 3 after the real Windows restart recovery check passed, which closes Phase 2 acceptance. See verification/phase2-windows-restart.md.

## Delivered

- Per-team human/automated control with versioned objective, aggression and caution weights; nearest/weakest target preference; advance/hold movement; take/pass reactions. Stable lexical command ordering breaks equal scores. The policy is deterministic and does not learn.
- Candidate generation for legacy attacks/loadouts, authored actions, equipment use/reload/switch, movement/advanced movement, objectives, reserve entry, activation, reactions/interrupts, area continuation, terrain and recovery operations. Every selected command executes through executeBattleAction. Candidate validation uses a cloned runtime and stops before a dice draw; it never previews random outcomes. A post-check resolution failure retains the input battle and reports failure without selecting an alternative using knowledge of the roll.
- Bounded movement destinations include local directions, objective/enemy approaches, surface centres and access-link endpoints. Existing engine geometry validates movement segments, costs, bases, floors and terrain. This is not complete obstacle pathfinding.
- Persistent policies, counters, limits and the latest 50 decision explanations, including seed/check index and up to 20 rejected alternatives per decision. Existing battle events retain executed commands. Full durable run records belong to Batch 32.
- Pause, speed, human-choice waiting, explicit import-resume, and separate finished/capped/stalled/unsupported/failed statuses. One in-flight action may finish after Pause; no next action is scheduled. Closing controls pauses automation. Manual actions while waiting for a human allow the automated side to continue once it owns the next choice.
- Deterministic interrupt IDs derived from original action, rule, depth and path index, replacing random UUIDs that made equal command streams differ.

## Files and systems

New domain modules: src/simulation/automationTypes.ts and automatedPlayer.ts. Runtime integration: battleRuntimeTypes.ts, battleRuntime.ts and interrupts.ts. Store integration: src/state/combat.ts. Existing-panel UI: AutomatedPlayerControls.tsx, CombatPanel.tsx and scoped density.css rules. Regression coverage: automatedPlayer.test.ts and e2e/batch31.spec.ts. Progress/acceptance documents were updated; no unrelated UI redesign or dependency changes.

## Verification

Baseline: production build, 382 TypeScript tests and 16 Python tests passed after fetching origin and confirming Build already included origin/main.

Final: production build passed; 396 TypeScript tests across 52 files passed; 16 Python tests passed. The 14 new unit cases cover objective victory/manual-command parity across all four activation modes, no dice draws during candidate selection, input immutability, deterministic repetition and portable resume, human ownership, reaction ownership, resolver failure, caps, policy validation, unsupported morale and stable interrupt IDs.

Six browser cases passed together: the four existing Batch 28-30 persistence/objective/template cases and two new automation workflows at 1024 and 1440 desktop widths. After final control layout/close-pause changes, both new browser cases passed again. They exercise per-team control, waiting for a human, pause at a pending objective, save/reload paused policy state, real Python check resolution to victory, one AP charged and one check, explanations and page-error checks. Screenshots were inspected and copied to verification/batch31/. Full application/independent QA browser suites were not rerun in this increment. Colour-environment runner warnings are not product failures.

## Remaining Batch 31 work

- 31.1: initial policy contract implemented. Expand designer-authored action priorities rather than relying only on broad action categories.
- 31.2: candidate families implemented, but manual sequences, morale/rally and retreat lack executable numeric bindings. The UI discloses these limits, and automation stops explicitly if such a pending state is encountered. It does not invent success/failure. Add bindings and preflight capability checks before claiming general autonomous support for authored systems. Arbitrary resource-effect and manual sequence controls are not automatic player candidates.
- 31.3: replace local destination heuristics with bounded route search capable of useful detours through obstacles, interiors and vertical links; verify representative routes. Current search can miss narrow passages and caps at 2,000 candidates per decision.
- 31.4: initial selection/execution and recent explanations implemented; broaden scoring to meaningful effect/cost evaluation and designer-defined utility. Current risk weighting is proximity, not a visibility or expected-damage calculation.
- 31.5: initial controls verified; extend browser coverage to interrupted actions, mixed-control turn handoff and sustained play.
- 31.6: step/round/candidate caps and unavailable-choice handling implemented; add position/state repetition detection for earlier stalemate diagnosis. A cap is never reported as victory.
- 31.7: objective battles and focused unit coverage verified; complete three materially different systems, combat/movement/area/reserve/interrupt playthroughs and sustained performance checks before closing the full batch.

These limitations keep the parent jobs open. This commit starts Phase 3 with a working, reviewable automation loop; it does not claim the entire deterministic automated-player batch is complete.
