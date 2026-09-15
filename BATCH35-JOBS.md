# Batch 35 jobs - Controlled experiments, metrics and heatmaps

Status: IMPLEMENTED AND VERIFIED. See BATCH35-REVIEW.md. Presented for final user acceptance; approval remains pending.

Depends on: Batches 33 and 34 implemented, verified and reviewed.

Source: [current execution queue](COMPLETION-BATCHES.md) and [Phase 3 delivery plan](PHASE3-BATCHES.md). Job IDs match the queue.

## Architecture and scope

Inspect these existing systems before editing: Batch 33 manifests/results; Batch 34 playback; src/scene/DeploymentLayer.tsx and existing scene overlay patterns. New modules should follow their contracts and local patterns.

Pair comparisons by scenario, policy and seed. Define metric denominators, uncertainty method and exclusions before presenting results. Include valid draws and distinguish capped, failed and unsupported runs. Export raw observations and provenance so every summary can be independently reconciled.

Keep React controls, Zustand state, Three.js overlays and persistence within the existing application. No unrelated interface redesign. Preserve the Phase 1 board editor and frozen Phase 2 saves.

## Job listings

### Job 35.1

- [x] Define version comparisons using shared scenarios, seed sets and policy versions; vary only selected rules/units/weapons and store experiment metadata.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 35.2

- [x] Aggregate win/draw rates, casualties, damage, objective scores, game length, resource use and action effectiveness from underlying run records.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 35.3

- [x] Present distributions, sample counts, uncertainty intervals and explicit failed/capped/unsupported exclusions; explain limits of conclusions about balance.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 35.4

- [x] Add board heatmaps for movement, casualties and contested objectives with interpretable scales and traceability to runs.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 35.5

- [x] Provide reproducible reopen and JSON/CSV exports for manifests, raw results and summaries; reconcile exported totals to logs.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 35.6

- [x] Verify controlled comparisons, determinism, statistical edge cases, filtering/exclusions, exports and browser exploration; publish review and commit.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

## Browser acceptance workflow

Compare two frozen rule or unit versions against shared seeds and scenarios, inspect distributions and heatmaps, drill into an underlying replay, then export and reopen the experiment.

Verify real interactions, console/network errors, keyboard conflicts and readable controls at the existing 1024 and 1440 desktop widths. Use an isolated server for the tested commit and preserve user data.

## Completion and review

Acceptance: an experiment can be reopened/reproduced and each comparison reconciles to its underlying runs.

Run `npm run build`, `npm test`, `py -3.13 -m unittest discover -s simulation -p "test_*.py"`, and the affected Playwright workflows. Record baseline failures separately from regressions. The release batch also runs all application and independent QA browser suites.

Create `BATCH35-REVIEW.md` with implemented job IDs, contract/architecture decisions, test commands and results, browser evidence, limitations and acceptance verdict. Commit verified work to `Build`. Obtain review before the next batch unless the user explicitly authorizes continuous execution.
