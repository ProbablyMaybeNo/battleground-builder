# Batch 32 jobs - Headless execution and durable run records

Status: IMPLEMENTED; targeted acceptance verified in the continuous Batches 31-33 job. See [combined review](BATCH31-33-REVIEW.md), including the broader visual-release follow-up.

Depends on: Batch 31 implemented, verified and reviewed.

Source: [current execution queue](COMPLETION-BATCHES.md) and [Phase 3 delivery plan](PHASE3-BATCHES.md). Job IDs match the queue.

## Architecture and scope

Inspect these existing systems before editing: src/simulation/battleRuntime.ts; src/simulation/phase2Completion.ts; src/simulation/portableBattleStorage.ts; simulation/bridge.py; src/state/combat.ts. New modules should follow their contracts and local patterns.

Record the worker architecture decision before implementation: the current battle engine is TypeScript and the numeric resolver is Python. Isolate execution while retaining one rules implementation; document how the proposed Python service architecture hosts or calls that engine. Define checkpoint atomicity and version compatibility before wiring controls.

Keep React controls, Zustand state, Three.js overlays and persistence within the existing application. No unrelated interface redesign. Preserve the Phase 1 board editor and frozen Phase 2 saves.

## Job listings

### Job 32.1

- [x] Establish a shared battle-run contract and choose the worker/service boundary using the existing TypeScript battle engine and Python numeric resolver; do not create a divergent rules implementation.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 32.2

- [x] Run complete battles without rendering while retaining legal actions, decisions, events and final state; isolate work from the editor.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 32.3

- [x] Persist initial snapshots, commands/decisions, engine/system/scenario/policy versions, seeds and outcome diagnostics with stable run IDs.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 32.4

- [x] Implement run cancellation, failures, time/turn/action caps and resumable checkpoints with explicit status records.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 32.5

- [x] Verify interactive/headless equivalence, deterministic resume, unavailable Python/service handling and editor responsiveness; publish review and commit.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

## Browser acceptance workflow

Run the same frozen scenario interactively and headlessly, compare commands and final state, interrupt a run, restart the runner, and resume its checkpoint exactly once.

Verify real interactions, console/network errors, keyboard conflicts and readable controls at the existing 1024 and 1440 desktop widths. Use an isolated server for the tested commit and preserve user data.

## Completion and review

Acceptance: a headless run and its interactive counterpart agree, and interrupted execution resumes without duplicate work.

Run `npm run build`, `npm test`, `py -3.13 -m unittest discover -s simulation -p "test_*.py"`, and the affected Playwright workflows. Record baseline failures separately from regressions. The release batch also runs all application and independent QA browser suites.

Create `BATCH32-REVIEW.md` with implemented job IDs, contract/architecture decisions, test commands and results, browser evidence, limitations and acceptance verdict. Commit verified work to `Build`. Obtain review before the next batch unless the user explicitly authorizes continuous execution.
