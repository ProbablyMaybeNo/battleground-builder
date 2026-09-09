# Batch 7 — Initiative sequence review

Implemented and verified; ready for user review. This completes the initiative-unit section of Phase 3.0, not the entire phase.

## Try it

1. Open Battle and prepare or import a deployed setup on the existing board.
2. Choose **Initiative units** under Turn structure, then **Configure initiative**.
3. In the wide editor choose a unit stat and Highest first or Lowest first. Save initiative, then Start battle.
4. The initiative queue displays unit/team, frozen score, and Next/Active/Done/Eliminated state. Select the Next row and Activate unit. End activation advances the queue and forfeits unused AP.

A disposable example is available at verification/batch7-example-setup.json. Import it using Import battle setup and choose Move as the initiative stat: its live values are 9, 3, 6, 3. Move is only an example; designers can define a dedicated Initiative stat in Library.

## Behavior

- All teams share one sequence of individual unit activations. Highest/lowest is configurable; equipment stat bonuses are included.
- Scores and order are frozen at each round start. Stat changes affect the next round, and eliminated units are skipped. Seeded ties are deterministic per round and do not consume combat dice.
- Only the next eligible unit may activate. Existing action allowances and costs apply, including zero-AP units. The current team's displayed turn follows the queued unit.
- Team status durations tick when that team exhausts its activations for the round, including its last eligible unit being eliminated. Existing capture-per-activation behavior is retained.
- Save/resume preserves the order, scores, current activation and AP exactly. Validation rejects missing/duplicate/reordered queues and forged completed-unit gaps.
- Existing whole-team, alternating-unit and alternating-squad modes remain unchanged. Initiative squad ordering, reactions, arbitrary resource currencies, scenarios and automation are not included.

## Verification

- 150 simulation tests passed. Nine independent initiative tests cover ordering, equipment, deterministic ties, stat refresh, zero AP, real attack elimination/status timing, tied survivors after round transition, save/resume, corrupt imports and old modes.
- All 49 browser cases passed across the full regression run and targeted reruns. One stale display-test assertion expected the former fonts; updated to the approved ToshibaSat/Liberation Mono fonts and reran successfully. Four visual snapshot cases were refreshed for the user-approved styling.
- Two new browser workflows cover highest/lowest ordering at 1440/1024 widths, modal setup, blocked out-of-order activation, pause/save/reload, full-round progression and unchanged board data.
- Direct browser review imported the example, authored initiative, activated and ended the first unit, then saved and checked that the queue moved from Cyan score 9 to Amber score 6. Screenshot: verification/batch7-manual.png. Editor/queue screenshots are verification/batch7-editor-highest.png and verification/batch7-queue-lowest.png.
- Production build passed. Existing bundle-size warning remains. Dense-board regression measured median 16.7ms/p95 16.8ms in this run; this single observation does not replace the earlier performance caveat.

The approved white UI styling is saved at design/palettes/approved-white-ui-baseline.css. No board builder reconstruction was performed.

## Review checkpoint

Stop here for approval before the next tactical batch. Reactions and interrupt choice windows are the next proposed section.
