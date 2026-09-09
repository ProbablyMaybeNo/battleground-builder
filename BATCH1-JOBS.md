# Batch 1 jobs — Content and force builder

Status: completed, verified and approved by the user. Batch 2 was authorized in the subsequent review.

## Shared contracts

Keep the existing Phase 1 board, scene and saved boards. Extend version-1 content through optional fields so old libraries/setups still load. Saved battle content is immutable relative to library edits. No automatic combat or movement is introduced in this batch.

## Jobs

1. **Content contracts and validation** — factions, roster budgets/squads, model shape/facing, weapon definitions with captured reusable checks, compatibility validation and focused tests.
2. **Content authoring interface** — complete forms for those definitions, readable references, duplication/import/export retention and clear validation.
3. **Deployment geometry and tokens** — true circular/rectangular footprints, rotation-aware placement/collision/platform support, visible facing and preserved live snapshots.
4. **Integration and acceptance** — battle-side facing and squad/coherency readouts, roster budgets/readiness, two distinct saved forces, browser authoring/deployment/save-resume, old-board regression and visual review.

## Review gate

Demonstrate two independently configured forces with weapons/loadouts, faction colors, model bases/facing and linked squads on the existing board. Confirm profile/live isolation, portable save/reload, invalid roster/placement diagnostics and stable old-board workflows. Record implemented behavior, limitations, test results and a short manual walkthrough. Pause for the user's approval before Batch 2 conditions/rule execution work.

Weapon range/damage/penetration/ammunition/target-shape definitions are authored here; their combat execution belongs to later approved batches. Coherency is a deployment readiness diagnostic, not an obstacle to placing the first member of a squad.
