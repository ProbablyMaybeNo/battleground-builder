# Batch 9 review — custom resource costs

Ready for review. The existing board and battle engine now support action costs paid from live unit stats alongside AP.

## Implemented
- Configure resource costs in a separate authoring window: select an action, then enter one or more stat costs. Zero removes a cost in the editor. Up to 16 currencies per action, integer amounts up to 1000.
- Movement, ranged/melee attacks, hacking, interaction, capture, terrain damage and reaction attacks each have independent resource costs.
- Units must afford the full amount above zero or the stat minimum, whichever is higher. No partial payments. Health cannot be selected as a currency.
- Spend actual live stats, without equipment bonuses or automatic refill. Failed dice attempts pay; invalid actions preserve the original runtime.
- Reactions pay their own resource costs, not ordinary ranged costs or AP. Unaffordable responders are not offered a reaction. Passing is free.
- Live resource balances, action cost table and affordability controls; event log records spending. Exact save/load and pause/resume retained; legacy rules have no resource costs.

## Verified
- 165 unit/simulation tests pass, including independent multi-resource, full-cost minimum boundary, failed dice, immutable failures, reaction payment, malformed configuration and no-refill acceptance checks. Zero-cost negative-stat regression also passes.
- 10 browser cases pass covering Batch 6–9 AP, initiative, reaction/resume, floating exits, and resource authoring/spending/save/reload at 1440 and 1024 widths.
- Production build passes with the existing large-bundle warning.
- Screenshots reviewed in verification/batch9-editor-1440.png and verification/batch9-live-1024.png. Cost input now updates live so its displayed value matches the overview.

## Remaining
Team resource pools, regeneration/recovery policies, pre-action interrupts, extended effects, area targeting, movement modes and scenarios remain future batches. Broader UI/UX refinement remains after the mechanics work. This is a completed resource-cost section, not completion of all Phase 3 mechanics.
