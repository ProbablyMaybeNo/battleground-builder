# Batch 6 — Action economy review

Implemented and verified; accepted for continuation when the user requested Batch 7. This completes another bounded section of Phase 3.0, not the whole phase.

## Try it

Open Battle and prepare or import a deployed setup on the existing board. Choose Configure action economy before Start battle. The wide editor lets you choose a fixed allowance or a named unit stat and set separate AP costs for movement, ranged attacks, melee attacks, hacking, terrain interaction, objective capture and terrain damage. Save action economy returns to the compact overview.

Each unit receives its allowance at the beginning of its own team turn or explicit activation. Stat-based allowances include equipment bonuses, round down, and are clamped to 0–1000 AP. A unit with zero AP can still activate and end. Fixed allowances and costs range from 1–1000 AP. Unused points expire when that turn/activation ends.

Costs appear beside actions and in the expandable cost table. Unaffordable actions are disabled; the engine independently rejects them before rolling. Legal attempts spend their cost even if the check fails. Illegal attempts spend nothing. Movement AP cost and movement distance are separate settings.

The current grant is stored in the battle save. A later live-stat change does not rewrite that grant; it affects the next allowance. Existing fixed-budget saves remain loadable. This batch uses AP only; arbitrary additional resource currencies and reactions are later work.

For a disposable example, import verification/batch6-example-setup.json using Import battle setup. Choosing Health as the allowance source demonstrates grants changing after damage; it is an example, not a required game rule. Real systems can define a dedicated action-point stat in Library.

## Verification

- 141 unit tests passed. Economy tests include all three turn modes, unequal grants, equipment bonuses, flooring/clamping, zero-AP progress, legacy saves without grant fields, failed checks, unaffordable actions, frozen current grants, next-grant recalculation and malformed saves.
- All 47 browser tests passed, including Phase 1 board regressions, Library/Dice authoring, earlier battle batches and new cost/save/resume workflows.
- Two focused Batch 6 browser checks passed again after the final summary refinement.
- Manual browser review opened the wide editor, changed ranged attack cost, saved, started a battle, selected actor/target and confirmed the 2-AP attack exhausted the fixed allowance. Screenshots: verification/batch6-editor.png and verification/batch6-manual-battle.png.
- Production build passed; existing bundle-size warning remains. Dense-board performance still has its earlier documented variability; this batch does not claim to resolve it.

Review checkpoint: stop before initiative-stat ordering, reactions, additional resources or later simulation batches.
