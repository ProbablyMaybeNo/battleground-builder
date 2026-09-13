# Build and roadmap audit — September 13, 2026

Audited application revision: `bf01e45` on `Build`. The working tree was clean at the start. No branch switch, merge, push or application-code change was made for this audit.

## Assessment

The board editor and a substantial configurable manual battle platform are implemented. The current Phase 3 product deliverables—automated players, whole-battle batches, replay and experiment analysis—are not implemented. There is useful infrastructure for them, but no completed Phase 3 delivery stream under the revised scope.

Phase 2 also needs a targeted completion pass. The Batches 19–24 completion record overstates integration and acceptance: several scenario/environment operations are represented in data but not consumed by the runtime, portable bundle recovery is not connected to the app, and objective/reserve defects can be reproduced. Passing the existing tests does not establish all roadmap promises.

This was a roadmap and targeted implementation audit with fresh regression checks, not an exhaustive review of every rule combination or a complete accessibility/security audit.

## Which roadmap applies

- `PHASE2-PLAN.md` originally placed expanded tactical rules/scenarios in 3.0, followed by automation (3.1), replay/analysis (3.2), and release acceptance (3.3).
- The approved `PHASE2-COMPLETION-PROPOSAL.md`, under “Phase boundary,” explicitly moves the complete supported manual platform into Phase 2, through Batches 11–24. Phase 3 begins with automation, batches, replay and analysis.
- `MILESTONE-19-24-AUTHORIZATION.md` confirms that revised boundary.
- `PHASE3-PROGRESS.md` is stale: its Batch 10 checkpoint and pending tactical list predate implemented Batches 11–24. It cannot be used as the current completion ledger.
- `MILESTONE-19-24-PROGRESS.md` is newer but its “implementation complete” claim is not supported by all inspected code paths. Its claim that the repository has no Git metadata is also obsolete.

## Implemented product

| Area | Implementation found | Current qualification |
| --- | --- | --- |
| Original board editor | Board dimensions/grid, terrain and structures, interiors/openings, markers, camera, selection, transformations, clipboard, history, board save/import/export | Broad existing regression coverage; preserved as the battle board |
| Content and game systems | Custom stats, profiles, factions, teams/squads, bases/facing, weapons/equipment/loadouts, versioned game-system packages and frozen battle snapshots | Authoring, persistence and validation are integrated |
| Dice mechanics | Sum, success pools, opposed checks, stat bindings, rerolls, explosions, criticals, manual dice, seeded checks and distributions | Dice distributions/check experiments do not simulate whole battles |
| Deployment and spatial gameplay | Deployment/base legality, distance, visibility/cover, doors, floors/access links, advanced movement and area previews | Advanced movement uses sampled point-to-point paths; autonomous route planning is absent |
| Manual combat | Team/unit/squad/initiative activations, AP/resources/shared pools, recovery, reactions/interrupts, authored actions, statuses, injury/morale sequences, equipment/reload, area and forced movement | Significant engine and browser regression coverage; not an exhaustive guarantee for every authored combination |
| Manual continuity | Pause/save/resume, frozen rules, pending choices/sequences and event logs | An event log and resumable state are not a replay product |
| Linked terrain and scenarios | Terminal-to-door propagation, movement-entry hazard damage, scenario/objective/reserve state, manual controls and structured JSON authoring | Batches 19–24 have incomplete integration and correctness issues described below |
| UI and performance | Original board-centred interface, contextual authoring, library search/disclosure retention, display controls, desktop stress fixtures | No unrelated redesign required; detailed editor/error/focus and reduced-motion acceptance remain incomplete in the UX records |

Principal systems: `src/domain/`, the Zustand stores in `src/state/`, `src/scene/`, `src/ui/`, and `src/simulation/`. Numeric resolution uses the Python bridge; battle orchestration is TypeScript. The bridge exposes check/distribution/foundation experiment requests, not an automated battle service.

## Phase 2 gaps to close before relying on the handoff

1. **Objective delivery accepts the wrong location.** `updateObjectiveState` in `src/simulation/phase2Completion.ts:321` requires presence at the source objective and checks that a delivery marker exists, but never checks presence at that destination. An isolated executable reproduction picked up at `(8,8)` and successfully delivered without moving to the terminal at `(6,7)`.
2. **Reserve constraints are incomplete.** `deployReserve` at `src/simulation/phase2Completion.ts:317` accepts a marker outside the reserve's `entryZoneIds`; an isolated executable reproduction confirmed this helper behavior. Authored `arrivalBoundary` has no runtime consumer. The UI in `src/ui/Phase2BattleControls.tsx` uses the first entry zone rather than offering the documented alternative-zone choice. The full-zone `eliminate` branch throws an error instead of returning an eliminated reserve state.
3. **Some scenario/environment settings are stored without execution.** `startingResources` and `startingStatuses` have no runtime consumers. `applyEnvironmentBoundary` has no production caller; environment movement/sight/check modifiers are not applied to their respective computations. These conflict with Batches 19–20 requirements.
4. **Objective/scenario completion is broader than the implementation.** Authored objective interaction checks and non-interaction scoring boundaries are not connected to a boundary-resolution pipeline. UI objective controls map most kinds to capture and provide no drop operation. The battle finish path handles threshold/elimination plus legacy rules; the authored AND/OR, survival/extraction and no-progress policy surface is not fully executed.
5. **Portable bundle backup/recovery is disconnected.** `src/simulation/phase2Storage.ts` defines save/read/recover/import/export functions, but a source search found no callers elsewhere in the app or its tests. Existing board/setup/battle saves work through separate paths; this does not fulfil the portable bundle recovery workflow claimed for Batch 23.
6. **Final acceptance is too narrow.** `e2e/phase2-acceptance.spec.ts:55` imports three differently configured mechanics packages, then uses the same simple capture/save/victory sequence. It does not exercise distinct turn/resource/scenario systems and substantial combat for all three. The four tests in `phase2Completion.test.ts` are useful but do not cover the breadth claimed for Batches 19–24.

Items 1 and the entry-zone portion of item 2 were reproduced in an isolated copy. Other findings are based on inspected call paths, UI wiring and repository-wide symbol searches; they were not all exercised end-to-end. The isolated reproduction tests assert current defective behavior to demonstrate it, and are not passing correctness tests or fixes.

## Remaining Phase 3 work

| Delivery stream | Foundation available | Still required |
| --- | --- | --- |
| Automated players | Legal authored-action candidates, shared action execution, seeded checks, frozen system versions | Policies for targets/movement/objectives/risk and every pending choice/reaction; human/bot and bot/bot modes; route selection; stalemate/loop handling; reproducible decisions |
| Whole-battle batch execution | Generic Python check experiments; deterministic/manual battle building blocks | Headless battle runner using the same rules, responsive worker execution, seeds/run counts/speed, progress/cancel, checkpoint resume, explicit failed/capped runs and diagnostics |
| Replay | Ordered battle events, recorded checks and saved runtime | State reconstruction without rerolls, stepping, round navigation, movement/attack overlays and full explanations |
| Experiments and analysis | Versioned content and check-distribution results | Controlled scenario/seed comparisons, policy/version metadata, win/draw/casualty/damage/objective/resource/action metrics, distributions and uncertainty, heatmaps, JSON/CSV exports, reproducible reopen |
| Final release verification | Current editor/manual regression suites, examples and stress fixtures | Three substantially different systems in full manual and automated battles; interactive/headless agreement; replay determinism; cancellation/recovery; sustained stress; complete docs and release snapshot |

Phase 3 has **zero completed major delivery streams** under the revised roadmap. A percentage of engineering effort would be speculative: these streams are not equally sized. The practical status is a substantial manual-play foundation, an unfinished Phase 2 acceptance gate, and most Phase 3-specific development still ahead.

Recommended sequence: reconcile the roadmap; repair and verify Batches 19–24; complete the revised three-system acceptance gate; implement one deterministic automated battle through the existing engine; expand to robust batches and persisted run records; add replay and controlled analysis; then run full release acceptance. Keep the established review boundaries.

## Fresh verification

| Check | Fresh result |
| --- | --- |
| `npm.cmd run build` | Passed TypeScript and Vite production build |
| `npm.cmd test` | 44 files, 249 tests passed |
| `py -3.13 -m unittest discover -s simulation -p 'test_*.py'` | 16 tests passed |
| Unmodified inherited Playwright suite | 63 passed, 6 failed out of 69; 6.1 minutes |
| Navigation-only diagnostic retests | Display and spatial workflows each passed after opening their collapsed sections; changes made only in temporary test copies |
| Scenario defect reproductions | Two isolated checks reproduced wrong-location delivery and acceptance of an unconfigured reserve entry marker |
| 50-unit / 25-structure scene | 120 sampled frames; median 16.7 ms, p95 16.8 ms; configured thresholds passed |
| 100-unit / 100-structure scene | 120 sampled frames; median 16.7 ms, p95 16.8 ms; configured thresholds passed |

The six browser failures were:

- `e2e/batch3.spec.ts`: the test did not open “Advanced movement and terrain checks,” including after reload. Opening that section allowed the full doorway, visibility, elevated movement, save/resume and compact-width workflow to pass.
- `e2e/display.spec.ts`: the test did not open “DISPLAY AND GUIDES.” Opening that section allowed the display persistence workflow to pass.
- Four `e2e/polish.spec.ts` snapshot cases: board panels and element/marker panels at 1440 and 1024. Expected/actual/diff inspection shows changed panel content, guidance, inspector controls and rendering. These are real baseline mismatches requiring deliberate review; no baseline was regenerated or threshold loosened. Later checks in each failed test remain unverified by that test.

The inherited suite is therefore **not green on Build**, even though the two failing functional workflows passed navigation-corrected diagnostic retests. Those retests do not change the original 63/69 result. The separate `testing/missions` QA suite was not rerun for this audit, and results from the `Testing` branch were not imported.

The production bundle is 1,696.37 kB minified / 462.61 kB gzip and retains Vite's nonblocking 1,200 kB chunk warning. Performance measurements are short requestAnimationFrame samples on this machine, not sustained battle simulation or input-latency certification. Reviewed browser images included the advanced movement board, board-panel expected/actual pair and an inspector diff; this is not exhaustive visual acceptance.

Source checks also show that the three-reference browser matrix remains a short objective workflow despite its broad title. It passed in the fresh suite, but it does not satisfy the complete revised Batch 24 gameplay matrix by itself.

The browser suite runs from an isolated `git archive` of `bf01e45`, with a dedicated local Vite server on port 5213 serving the audited checkout. Generated screenshots/results and diagnostic test changes stay outside the repository. The checkout revision and application sources are rechecked at the end. No results from another branch are treated as verification of `Build`.

Local diagnostic evidence directory: `C:/Users/Admin/AppData/Local/Temp/battleground-audit-20260913-bf01e45/`. It contains the archived suite, generated browser evidence, `src/simulation/auditGaps.test.ts`, and navigation-corrected `e2e/audit-display.spec.ts` / `e2e/audit-spatial.spec.ts`. Temporary evidence can be removed by OS cleanup; the findings, commands, counts and inspected source locations are recorded here for durability.

This audit changes only this report. Fixes, test-navigation maintenance, visual baseline review and roadmap reconciliation remain follow-up implementation work.
