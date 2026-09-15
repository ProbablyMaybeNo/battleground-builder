# Batch 33 jobs - Repeatable simulation batches

Status: IMPLEMENTED; targeted acceptance verified in the continuous Batches 31-33 job. See [combined review](BATCH31-33-REVIEW.md), including the broader visual-release follow-up.

Depends on: Batch 32 implemented, verified and reviewed.

Source: [current execution queue](COMPLETION-BATCHES.md) and [Phase 3 delivery plan](PHASE3-BATCHES.md). Job IDs match the queue.

## Architecture and scope

Inspect these existing systems before editing: Batch 32 run service and persistence contracts; src/simulation/portableBattleStorage.ts as an existing transaction pattern; existing battle controls. New modules should follow their contracts and local patterns.

Use immutable manifests, stable run IDs and bounded workers. Persist each completed result before counting it. Retrying and resuming must not duplicate results; completion order must not alter aggregates.

Keep React controls, Zustand state, Three.js overlays and persistence within the existing application. No unrelated interface redesign. Preserve the Phase 1 board editor and frozen Phase 2 saves.

## Job listings

### Job 33.1

- [x] Author run count, seed sets, scenarios, policies and speed/concurrency with validation and immutable batch manifests.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 33.2

- [x] Schedule isolated workers with bounded resource use and deterministic run identities/order-independent aggregation.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 33.3

- [x] Expose progress, cancellation, partial results, failed/capped/unsupported diagnostics and restart/resume checkpoints.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 33.4

- [x] Persist completed results before cancellation/worker failure; prevent duplicate run accounting on resume/retry.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 33.5

- [x] Verify repeatable batches, crash recovery, mixed failures, cancellation and UI responsiveness under representative load; publish review and commit.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

## Browser acceptance workflow

Create a seeded batch, observe progress while editing a board, cancel it, reopen it after restart, and resume only unfinished runs. Compare results across worker counts.

Verify real interactions, console/network errors, keyboard conflicts and readable controls at the existing 1024 and 1440 desktop widths. Use an isolated server for the tested commit and preserve user data.

## Completion and review

Acceptance: a batch can finish or stop safely, retaining completed runs and reproducing them from its manifest.

Run `npm run build`, `npm test`, `py -3.13 -m unittest discover -s simulation -p "test_*.py"`, and the affected Playwright workflows. Record baseline failures separately from regressions. The release batch also runs all application and independent QA browser suites.

Create `BATCH33-REVIEW.md` with implemented job IDs, contract/architecture decisions, test commands and results, browser evidence, limitations and acceptance verdict. Commit verified work to `Build`. Obtain review before the next batch unless the user explicitly authorizes continuous execution.
