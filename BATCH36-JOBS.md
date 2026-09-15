# Batch 36 jobs - Phase 3 release acceptance

Status: IMPLEMENTED AND VERIFIED. See BATCH36-REVIEW.md. Presented for final user acceptance; approval remains pending.

Depends on: Batches 31-35 implemented, verified and reviewed.

Source: [current execution queue](COMPLETION-BATCHES.md) and [Phase 3 delivery plan](PHASE3-BATCHES.md). Job IDs match the queue.

## Architecture and scope

Inspect these existing systems before editing: src/simulation/referenceBattles.ts; e2e/phase2-reference-integration.spec.ts; e2e performance coverage; testing/playwright.config.ts; PHASE2-QUICKSTART.md. New modules should follow their contracts and local patterns.

Use fixed release fixtures and record the tested commit, environment, commands and evidence. Establish numerical throughput, memory, replay and input budgets before performance testing. Separate automated evidence from actual machine-restart checks and explicit user acceptance.

Keep React controls, Zustand state, Three.js overlays and persistence within the existing application. No unrelated interface redesign. Preserve the Phase 1 board editor and frozen Phase 2 saves.

## Job listings

### Job 36.1

- [x] Run the three distinct reference systems through complete manual and automated battles, covering interiors/elevation/bridges/woods/destruction/reactions/objective victory.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 36.2

- [x] Prove interactive/headless/replay equivalence, batch cancellation/restart, corrupted/interrupted saves, old board migration and frozen version handling.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 36.3

- [x] Run complete engine/Python/browser/QA regressions and real designer workflows; verify original editor functionality, console/network failures, keyboard conflicts and readable interfaces.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 36.4

- [x] Measure sustained worker throughput, memory, large replay/experiment data, ordinary/stress rendering and input latency against recorded targets; fix bottlenecks.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 36.5

- [x] Deliver examples, supported policy/rule operations, limitations, local setup, recovery and troubleshooting documentation; archive reproducible fixtures and a release snapshot.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 36.6

- [x] Audit the complete Phase 3 checklist against evidence, report remaining accepted limitations and present final user acceptance.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

## Browser acceptance workflow

Complete the full designer workflow in three materially different systems: author, deploy, play manually, automate, batch, replay, compare, export and resume after restart. Preserve original board editing and saves.

Verify real interactions, console/network errors, keyboard conflicts and readable controls at the existing 1024 and 1440 desktop widths. Use an isolated server for the tested commit and preserve user data.

## Completion and review

Acceptance: the full Phase 3 checklist passes with recorded evidence, not just the presence of the new interfaces.

Run `npm run build`, `npm test`, `py -3.13 -m unittest discover -s simulation -p "test_*.py"`, and the affected Playwright workflows. Record baseline failures separately from regressions. The release batch also runs all application and independent QA browser suites.

Create `BATCH36-REVIEW.md` with implemented job IDs, contract/architecture decisions, test commands and results, browser evidence, limitations and acceptance verdict. Commit verified work to `Build`. Obtain review before the next batch unless the user explicitly authorizes continuous execution.
