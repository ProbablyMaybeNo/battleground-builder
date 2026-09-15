# Batch 34 jobs - Explained replay

Status: IMPLEMENTED AND VERIFIED. See BATCH34-REVIEW.md. Presented for final user acceptance; approval remains pending.

Depends on: Batch 32 run records; execute after Batch 33 review.

Source: [current execution queue](COMPLETION-BATCHES.md) and [Phase 3 delivery plan](PHASE3-BATCHES.md). Job IDs match the queue.

## Architecture and scope

Inspect these existing systems before editing: src/simulation/battleRuntimeTypes.ts; src/scene/DeploymentLayer.tsx; src/state/combat.ts; Batch 32 run records. New modules should follow their contracts and local patterns.

Replay recorded outcomes without calling the resolver or generating random values. Define reconstruction/checkpoint contracts and reject incomplete or incompatible logs visibly. Keep playback state independent from live combat and editor stores.

Keep React controls, Zustand state, Three.js overlays and persistence within the existing application. No unrelated interface redesign. Preserve the Phase 1 board editor and frozen Phase 2 saves.

## Job listings

### Job 34.1

- [x] Reconstruct playback from stored snapshots/events without new dice draws; validate event order/version compatibility and missing/corrupt records.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 34.2

- [x] Implement event stepping, round navigation, play/pause/speed and seek with deterministic intermediate states.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 34.3

- [x] Render movement/attack/objective/casualty overlays on the original board and readable roll/modifier/cover/effect/decision explanations.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 34.4

- [x] Keep replay state separate from editable boards and live battles; support reopen/export of run records without mutating sources.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 34.5

- [x] Verify replay final/intermediate state against recorded runs, interrupted actions, seek order, large logs and browser controls; publish review and commit.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

## Browser acceptance workflow

Open a stored run, step actions and rounds, seek backwards and forwards, inspect roll and policy explanations, close and reopen replay, and confirm the editable board and live battle are unchanged.

Verify real interactions, console/network errors, keyboard conflicts and readable controls at the existing 1024 and 1440 desktop widths. Use an isolated server for the tested commit and preserve user data.

## Completion and review

Acceptance: users can inspect why a result happened and reproduce its state without rerunning the battle.

Run `npm run build`, `npm test`, `py -3.13 -m unittest discover -s simulation -p "test_*.py"`, and the affected Playwright workflows. Record baseline failures separately from regressions. The release batch also runs all application and independent QA browser suites.

Create `BATCH34-REVIEW.md` with implemented job IDs, contract/architecture decisions, test commands and results, browser evidence, limitations and acceptance verdict. Commit verified work to `Build`. Obtain review before the next batch unless the user explicitly authorizes continuous execution.
