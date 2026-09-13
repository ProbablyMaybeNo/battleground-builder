# Batch 25 — Objective pickup, drop and delivery

Status: **IMPLEMENTED AND VERIFIED; READY FOR REVIEW** (September 13, 2026). Batch 26 has not started. Phase 2 is not yet complete; Batches 26–30 remain. Phase 3 Batches 31–36 are planned and blocked on Phase 2 acceptance.

## Jobs completed

| Job | Result |
| --- | --- |
| 25.1 Operations/carriers | Capture/hold/contest retain their named operations. Pickup/carry/deliver definitions expose portable operations. Foreign carriers, pickup of carried items and repeated delivery are rejected. |
| 25.2 Reach/destination | Pickup uses source or dropped position; delivery uses the authored destination. Existing circular/rotated-rectangle base distance plus vertical separation and authored range determine reach. |
| 25.3 Drop/save | Drop stores the carrier's actual world position. It survives runtime save/import and permits pickup there; source board markers stay unchanged. Old saves without dropped-position state remain supported. |
| 25.4 Controls/legality | Battle controls show carrier, dropped location, destination, delivery status and reasons for unavailable actions. Runtime and UI share legality checks, including team/activation and pending decisions. |
| 25.5 Validation/events | Validate marker/team/tag references and saved carrier/position fields. Log location/destination and actual points. Drop does not score; delivery cannot score twice; destination-based portable objectives score at delivery. |
| 25.6 Regression/browser | Fourteen new TypeScript regressions; browser carrying workflow at 1440 and 1024; relevant existing authoring/combat/activation/initiative acceptance passed. |
| 25.7 Roadmap/review | Twelve batches with individual job lists added in `COMPLETION-BATCHES.md`; stale phase/completion documents qualified and linked to the active queue. |

## Implementation

- `src/simulation/objectiveInteractions.ts`: pure operation availability, geometry/ownership checks and objective state transitions; imported by the UI and re-exported from the existing Phase 2 API.
- `src/simulation/phase2Completion.ts`: optional dropped-position state, objective reference/runtime validation and delegation to the interaction implementation.
- `src/ui/Phase2BattleControls.tsx`: operation-specific controls and state/disabled explanations within the existing battle panel. No unrelated CSS or editor redesign.
- `src/simulation/objectiveInteractions.test.ts`: invalid/remote delivery, immutability, delivery once, movement/drop/resume/re-pickup, carrier identity, old saves, exact base/elevation/range boundaries, kinds, tags/teams, turn/pending/dead actor checks, explicit unsupported checks, scoring consistency and invalid import state.
- `e2e/batch25.spec.ts`: imports a configured carrying battle, picks up, moves, drops, saves/reloads, picks up again, moves to extraction, delivers and verifies the saved victory/score and unchanged board. Checks page/console/HTTP errors and objective-panel width.

The existing Zustand combat dispatch and persistence path remains authoritative; no parallel battle store or engine was added.

## Fresh verification

| Check | Result |
| --- | --- |
| Before changes: TypeScript tests | 44 files / 249 tests passed |
| Final TypeScript tests | **45 files / 263 tests passed** |
| Production TypeScript/Vite build | **Passed**; existing chunk warning remains (1,700.47 kB minified / 463.79 kB gzip) |
| Python contracts | **16 passed** |
| New browser workflow | **2 passed**, at 1440 and 1024 |
| Relevant browser regression | **16 passed** in 1 minute, including the two new cases |
| Diff whitespace check | Passed |

Regression command: `npx.cmd playwright test e2e/batch25.spec.ts e2e/phase2-acceptance.spec.ts e2e/batch4.spec.ts e2e/batch11-18-complete.spec.ts e2e/batch11-18.spec.ts e2e/batch5.spec.ts e2e/batch7.spec.ts --reporter=line --output=test-results/batch25-regression` with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:5213`.

The initial new workflow ran from this checkout; broader browser verification ran from a temporary archive overlaid with the exact changed/new source and tests, against the dedicated Vite server. This kept unrelated historical screenshots unchanged. Temporary evidence is under `C:/Users/Admin/AppData/Local/Temp/battleground-batch25-verification/` and `test-results/batch25/`.

Visual review: both `verification/batch25-objective-ready-1440.png` and `verification/batch25-objective-ready-1024.png` were inspected. The carrier, destination, disabled reason and drop/deliver controls are readable and reachable in the existing scrollable battle panel. This is targeted workflow review, not full application visual acceptance.

The audit's inherited full-suite result remains **63/69**, with two navigation failures and four screenshot mismatches. That entire suite was not rerun or repaired in this batch. The 16-case relevant regression is separate evidence, not a claim that all existing browser tests now pass. Batch 30 owns full baseline review and QA acceptance.

## Boundaries and next work

- Objective controls retain the prior cost-free interaction policy. Configured interaction checks now produce an explicit unavailable reason rather than being ignored. Authored checks, payment/status/morale integration and boundary scoring are Batch 28 work.
- Portable pickup with a destination no longer awards early victory points. Portable objectives without a destination can award their interaction points once. Drop/contest do not award interaction points; non-interaction scoring does not leak into the legacy score counter. Full stationary scoring/repeat-award and victory policies remain Batch 28.
- Source/destination markers remain ground-level targets; authored interaction range includes vertical separation. Dropped positions retain their actual height. Stationary contest remains the existing centre-in-zone policy.
- Automatic carrier casualty drops, broader forced-movement lifecycle rules and carried/dropped board overlays are Batch 28; the source marker is intentionally not moved by the carrying workflow.
- No reserve, environment, scenario-reset, portable bundle or release-acceptance gap is marked resolved by this batch. Those are Batches 26–30.

Next review/implementation batch: **26 — scenario initialization, reserves and reset**. Stop here for the batch review boundary; do not start Phase 3.
