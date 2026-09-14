# Batch 31 jobs - Deterministic automated player

Status: IN PROGRESS. The first automated-player increment is verified; see [BATCH31-REVIEW.md](BATCH31-REVIEW.md). The full batch is not complete. Phase 2 acceptance and Windows restart recovery are complete.

Depends on: Phase 2 acceptance, including recorded computer-restart recovery verification.

Source: [current execution queue](COMPLETION-BATCHES.md) and [Phase 3 delivery plan](PHASE3-BATCHES.md). Job IDs match the queue.

## Architecture and scope

Inspect these existing systems before editing: src/simulation/battleRuntime.ts; battleRuntimeTypes.ts; objectiveLifecycle.ts; src/state/combat.ts; src/ui/Phase2BattleControls.tsx. New modules should follow their contracts and local patterns.

Separate policy scoring from legal candidate generation. Route chosen commands through the existing manual engine. Persist policy versions and random state; never use wall-clock time or unseeded randomness as decision inputs.

Keep React controls, Zustand state, Three.js overlays and persistence within the existing application. No unrelated interface redesign. Preserve the Phase 1 board editor and frozen Phase 2 saves.

## Job listings

### Job 31.1

- [ ] Define versioned policy contracts for objective priorities, aggression/risk, targets, movement preferences, tie-breaks and fallbacks.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 31.2

- [ ] Enumerate legal candidates for every supported action and pending decision: equipment/loadouts, checks, morale, objectives, reserves, reactions and interrupts. Reject unsupported configurations before execution.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 31.3

- [ ] Implement deterministic route/destination selection respecting the existing measured-inch geometry, bases, floors, links, costs and authored movement policies.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 31.4

- [ ] Select and execute through the same manual engine; record candidate rejection and decision explanations, policy version and deterministic random inputs.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 31.5

- [ ] Expose human/human, human/automated and automated/automated control, speed/pause and explicit pending-choice ownership on the existing board.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 31.6

- [ ] Detect no legal action/stalemate and bound action/reaction/turn loops; distinguish stalled/capped/unsupported from valid victory.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

### Job 31.7

- [ ] Verify identical seed/policy outcomes and manual-command parity with representative mechanics and browser workflows; publish review and commit.

Required handoff: working implementation and relevant controls/storage, meaningful regression evidence for success and failure paths, and the affected files plus remaining limitations recorded in the batch review. Check this job and its queue entry only when that evidence exists.

## Browser acceptance workflow

A user selects human or automated control per team, starts a reference battle, pauses it, inspects a decision explanation, and resumes to a valid result. Exercise reactions and pending choices as well as ordinary actions.

Verify real interactions, console/network errors, keyboard conflicts and readable controls at the existing 1024 and 1440 desktop widths. Use an isolated server for the tested commit and preserve user data.

## Completion and review

Acceptance: one complete inspectable bot battle, with deterministic decisions and no bypass of legality.

Run `npm run build`, `npm test`, `py -3.13 -m unittest discover -s simulation -p "test_*.py"`, and the affected Playwright workflows. Record baseline failures separately from regressions. The release batch also runs all application and independent QA browser suites.

Create `BATCH31-REVIEW.md` with implemented job IDs, contract/architecture decisions, test commands and results, browser evidence, limitations and acceptance verdict. Commit verified work to `Build`. Obtain review before the next batch unless the user explicitly authorizes continuous execution.
