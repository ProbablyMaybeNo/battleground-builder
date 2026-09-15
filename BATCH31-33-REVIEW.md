# Batches 31-33 combined review

Date: September 14, 2026. Branch: Build. The user explicitly authorized the first three Phase 3 batches as one continuous job. Batches 31-33 are implemented and their targeted acceptance checks pass. Batches 34-36 remain planned. This is not full Phase 3 release acceptance.

## Delivered

**31.1-31.7: automated players.** Versioned per-team policies, designer action priorities, deterministic tie-breaking, legal action selection, explicit decision ownership and pause/speed controls. Added saved-check bindings for morale, rally and complete opt-in resolution sequences, measured retreats, bounded obstacle routing, and position/resource repetition detection. Pending shared-area targets are processed separately even when no new dice are drawn. Mandatory interrupts reject a requested pass and choose a legal reaction. Commands execute through the existing engine; candidate inspection never consumes dice or uses a future result to choose an alternative.

**32.1-32.5: headless durable runs.** Browser workers execute the same TypeScript engine and call the existing Python numeric service. They save immutable initial snapshots, full command/decision journals and atomic action checkpoints. Engine/source versions, system/scenario/policy versions, seeds and outcomes are retained. Cancellation, failures, time/action/round caps, corrupt records and incompatible versions have explicit behavior. See [Batch 32 architecture and storage contract](BATCH32-REVIEW.md).

**33.1-33.5: repeatable batches.** Named batches freeze a scenario and its policies for 1-100 distinct seeds. One to four workers run with configurable pacing. Committed results drive progress and win counts; the newest run revision wins regardless of completion order. Cancel, restart/resume, inspect a result on the board, and export all records. Runs preserve the live editor/battle and continue while its panel is closed. See [Batch 33 review](BATCH33-REVIEW.md).

## Files and systems

- Engine/automation: `automationTypes.ts`, `automatedPlayer.ts`, `automatedDecisions.ts`, `automatedRouting.ts`, `battleRuntime.ts`, `battleRuntimeTypes.ts`.
- Execution/persistence: `simulationRuns.ts`, `runStorage.ts`, `runWorker.ts`, `runScheduler.ts`; build identity in `vite.config.ts`.
- Existing UI integration: `AutomatedPlayerControls.tsx`, `SimulationRunsPanel.tsx`, `Panels.tsx`. The scheduler uses Zustand; the worker imports no React/Three.js editor code. No new dependencies or unrelated CSS redesign.
- Tests: `automatedPlayer.test.ts`, `simulationRuns.test.ts`, `e2e/batch31.spec.ts`, `e2e/batch32-33.spec.ts`. Queue and per-batch reviews are synchronized.

## Verification and honest coverage

Starting state: clean Build at 39557d9, with origin/main already included after fetch/prune and fast-forward check. The previous increment had 396 passing TypeScript tests. No branch switch, merge to main or push was performed during this job.

- Final production build: passed; worker bundle is approximately 293 kB and the main application bundle approximately 877 kB before gzip. Python resolver suite: 16 passed.
- Final TypeScript suite: **413 passed across 53 files**. Covers all four activation modes, input immutability/no speculative dice, manual-command parity, morale/retreat/rally, complete bound sequences, missing/partial binding rejection, legal detours and elevated links/costs, three authored reference systems, shared-area continuation, mandatory interrupts, priorities, caps/stalls and run validation/aggregation.
- Final targeted development browser run: **8 passed**. Production build: **4 passed**, at 1024 and 1440 pixels, with page and console error assertions. Production screenshots were inspected. See `verification/batch31-33-final-log.txt`, `verification/batch31-33-production-log.txt` and `verification/batch31-33/`.
- Browser storage tests verify stale writers, atomic journal/checkpoint rollback, checksum corruption, real Python service failure/retry, mixed failed/capped/finished results, abrupt page restart, unchanged live battle saves, editor input during worker execution, and identical full battle states across one and three workers and interactive commands.
- Broad application browser suite: **116/119 passed on the first run**. One new batch workflow was interrupted by a development hot reload during implementation; all eight targeted workflows then passed with sources held steady, and all four production workflows passed. The other two failures are the existing inspector image comparisons in `polish.spec.ts` (1024 and 1440): about 0.01 of the image differs, primarily visible SVG icons. They still differ on a focused retest. An untouched 39557d9 checkout passes these two comparisons. No golden images or inspector CSS were changed to hide the difference. This remains a documented visual-release follow-up, not a claim that the entire browser suite is green.
- The independent QA suite and final release performance campaign belong to Batch 36 and were not claimed as completed here. Color-environment runner warnings are not application errors.

## Deliberate limits and follow-up

- Automated policies are deterministic heuristics, not optimal players or proof of balance. Risk uses enemy proximity. Designer priorities can override broad utility choices.
- Sequence checks explicitly map numerical success/failure; rolled damage uses nonnegative score. Critical/tie-specific adjudication is not inferred. A sequence is opt-in and every step must be bound; fixed manual-dice steps require compatible plain checks. Standalone administrator resource adjustments and arbitrary human rulings are not bot choices.
- Routes search at most 256 nodes, with a one-inch lattice plus existing access links and local/goal candidates. Complex narrow geometry may stall; the engine still rejects illegal movement. Candidate count, action/round limits and a watchdog bound execution.
- Execution requires the browser and local Python bridge. Closing the browser stops work; resume explicitly on the same origin and matching build. Time limits measure action processing and service waits, excluding configured delay. A checkpoint is limited to 50 MB; browser quotas still apply.
- Archives export complete records but import/migration is not implemented. Older versions remain preserved/exportable; no silent migration. Cross-browser/OS restart equivalence beyond the tested browser origin is not asserted.
- Batch 34: explained replay. Batch 35: controlled comparisons, uncertainty, metrics and heatmaps. Batch 36: inspector visual-reference follow-up, wider performance/QA campaign and release acceptance. Three of six Phase 3 batches (17 of 34 planned jobs) are delivered; this does not imply half the remaining calendar effort.
