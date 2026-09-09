# Batch 5 — Configurable activations

Implemented and verified September 8, 2026; ready for user review. This is the first section of Phase 3.0, not completion of Phase 3.

## Try it

Open http://127.0.0.1:5173/ and choose Battle. Set Demo turn structure to Alternating units or Alternating squads, then Run demo battle. Select a model and choose Activate unit or Activate squad. Only that group can spend actions. End activation forfeits unused actions and passes to the next eligible team. Unassigned models act individually in squad mode.

For authored battles, configure Turn structure before Start battle. Whole-team turns preserve the prior behavior. In alternating modes, teams without eligible models are skipped, and the round advances only after all surviving models complete their activations. The seeded team order restarts each round.

Pause and Save during an activation, reload, then Load saved battle and Resume to continue the exact state. Return to editor restores the original board. The existing Phase 1 board and battle pipeline remain in use.

Status durations decrease once when the owning team completes its activations for the round, including when a casualty removes its last unactivated model. Objective capture is limited to once per activation in alternating modes. These policies are also explained under Activation rules in the panel.

## Verification

- 133 unit tests passed, including unequal forces, squad membership, illegal saved states, eliminated active models, status expiry, legacy behavior and activation locks.
- Full 42-test browser regression passed, covering board editing, content authoring, battle actions and both new activation modes.
- After final panel refinements, all three Batch 5 browser tests passed, including an additional authored-setup turn selection test. The suite now contains 43 tests; the additional test was verified in this targeted run.
- Production build passed. Existing large-bundle warning remains.
- Manual browser review exercised squad activation and checked the readouts and browser errors. Readouts were spaced vertically and a duplicate setup control was removed. Screenshot: verification/batch5-manual-squad.png.
- Automated browser tests confirmed action locks, attack spending, exact paused save/resume, next-team and next-round transitions, unchanged board data and panel overflow at 1024px.

## Remaining scope

Reactions, initiative-stat ordering, configurable action budgets, expanded scenarios, automated players and replay/analysis remain for subsequent approved batches. Dense-board performance remains a follow-up; one passing timing sample does not resolve previously observed variability.

Stop at this review checkpoint before beginning the next batch.
