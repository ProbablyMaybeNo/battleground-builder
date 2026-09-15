# Batch 31 review - Deterministic automated player

Status: implemented and targeted acceptance verified in the user-authorized combined Batches 31-33 job. See [combined review and evidence](BATCH31-33-REVIEW.md). This supersedes the initial partial review at commit 39557d9.

## Job outcomes

- 31.1: versioned objective/aggression/caution, target, movement and reaction preferences plus designer action priorities, check bindings, lexical tie-breaking and bounded fallbacks.
- 31.2: candidates for loadout attacks, authored actions, equipment, objectives, reserves, terrain, recovery, advanced/forced movement, reactions, interrupts, area continuation and explicitly bound sequences/morale/rally/retreat. Missing bindings and incompatible configured sequences stop preflight; administrative manual overrides are not player actions.
- 31.3: deterministic bounded A* detours, local destinations and surface/link anchors. Shared geometry validates swept bases, walls, floors, costs and links. Detour and elevated-link regressions pass.
- 31.4: shared manual command execution, no speculative dice, immutable inputs, decision/rejection explanations with policy version and seed/check index. Failed resolution preserves the prior state rather than selecting a new move after seeing a roll.
- 31.5: human/human, mixed control and automated/automated teams; explicit pending-choice ownership, pause/speed, settings and recent explanations. Imports restore paused. Browser workflows exercise a real Python check, human waiting, a saved pending action and resumed victory.
- 31.6: no-legal-action/stalemate detection plus step, round and candidate bounds; separate stalled/capped/unsupported/failed statuses. Required area/interrupt choices are exempt from optional free-action repetition filtering and retain global loop caps.
- 31.7: four turn modes, three materially different reference systems, morale/sequence, combat/movement/reserves, area and mandatory interrupt cases; complete interactive/headless parity and browser evidence are listed in the combined review.

## Boundaries

The policy is heuristic and routes are bounded, not globally optimal. Sequence bindings use binary numerical outcomes; critical/tie adjudication is not guessed. Only bound sequences are chosen automatically. The latest 50 explanations remain in interactive saves; headless runs retain the entire journal in IndexedDB. Full replay, analysis, broad performance certification and two legacy inspector screenshot differences remain for later release work, as explicitly recorded in the combined review.
