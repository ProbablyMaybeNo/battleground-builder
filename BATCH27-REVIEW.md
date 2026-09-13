# Batch 27 — Executable terrain, hazards and environment

Status: **IMPLEMENTED AND VERIFIED; READY FOR REVIEW** (September 13, 2026). Built on `Build` from `5d2c605`, following the user's continuation request. Phase 2 remains open: **Batches 28–30 remain**. Batch 28 and Phase 3 implementation have not started.

## Completed jobs

| Job | Implemented behavior |
| --- | --- |
| 27.1 Links | Validate references, supported effects, actor tags, success conditions, use limits and extra AP costs. Process links in authored order with each link visited once per propagation; cap packages at 64 links and links at 64 effects. Missing references and unsupported fields fail before execution. Unmet conditional links are logged and skipped without their extra cost. |
| 27.2 Terrain state | Apply ownership, enabled state, durability/destruction, doors and hazard activation to shared spatial/runtime state. Disabled geometry disappears from both collision and rendering. Opposing ownership blocks legacy and tagged authored interactions. Only an actual destroyed/disabled transition emits support loss; cycles terminate. Reject linked changes that would invalidate a previously legal model position atomically. |
| 27.3 Hazards | Integrate movement surcharge along the actual normal/grid path, including thin zones between nodes. Apply damage and frozen status definitions on entry, end activation or round start. Advanced movement waits for interrupts to resolve; forced movement affects the displaced model. Deduplicate effects across persisted action and boundary keys. Synchronize injuries, health, AP and elimination; clear reactions whose triggering model dies. |
| 27.4 Environment | Activate modifiers at battle, round or team-turn starts, retain the full authored interval, and expire at later boundaries. Apply movement surcharge, sight range and check modifiers through shared execution/preview paths while retaining base stats and mechanics. Persist active duration state and validate the derived spatial projection on import. |
| 27.5 Controls | Existing authoring validation reports unsupported configurations. Existing battle panel shows active environment contributions, durations, hazard policies and link AP/use requirements with expandable details. The event log records effects and skipped conditions. |
| 27.6 Verification | Added 39 TypeScript regression cases and two browser cases; ran build, engine/Python suites and surrounding Phase 2 browser regressions. Reviewed both viewport screenshots. |

## Files and systems

- `src/simulation/scenarioTerrain.ts`: validation, authoritative state/effects, bounded link execution, hazards and environment/action boundaries.
- `src/simulation/scenarioSpatial.ts`: center-path zone intersection, overlap selection and cost integration.
- `src/simulation/battleRuntime.ts`, `phase2Completion.ts`: shared dispatch/check integration, initialization/turn boundaries, persisted state and validation. Replaces incomplete standalone effect helpers.
- `src/simulation/spatialGeometry.ts`, `movement.ts`, `advancedMovement.ts`, `visibility.ts`: enabled geometry and shared movement/range contributions.
- `src/scene/BoardScene.tsx`: rendering follows disabled/destroyed runtime state.
- `src/ui/TerrainEnvironmentControls.tsx`, `Phase2BattleControls.tsx`, `MilestoneAuthoring.tsx`: compact effect readouts and authoring guidance; no CSS redesign.
- `src/simulation/scenarioTerrain.test.ts`, `e2e/batch27.spec.ts`: new regression coverage. `COMPLETION-BATCHES.md`: updated review checkpoint.

## Verification and evidence

- Baseline: **304 TypeScript tests / 46 files passed**, production build passed before changes.
- Final: **343 TypeScript tests / 47 files passed**, **16 Python tests passed**, TypeScript/Vite production build passed.
- Browser regression: **19 existing cases passed**, covering advanced authoring/action persistence, objectives, reserves/reset, team/unit/squad/initiative turns, three reference systems and performance fixtures. The **two new cases passed** at 1440×900 and 1024×900. Six affected browser cases were rerun against the final ownership guard change.
- New browser workflow: import storm/fire/link scenario, hack terminal through the resolver, verify extra AP and door state, preview/commit movement through fire, save/reload, inspect expanded effect summaries, advance the round and verify expiry without repeated damage/use consumption. Browser tests capture page/console errors and HTTP failures; no errors were reported.
- Agent-browser independently verified the server home page, interactive controls and rendered board. Both new workflow screenshots were inspected: panel content remains readable without horizontal overflow. At 1024 width the existing panel occupies much of the board, and the existing bottom hint overlaps the camera toolbar; no unrelated layout changes were made.
- Tests ran against an archived Build snapshot plus the current changes, in `C:/Users/Admin/AppData/Local/Temp/battleground-batch27-0236bcb8d4964579a0698a4e2866aedc` on port 5215. New screenshots are under `test-results/batch27-retest` and final affected-test evidence under `test-results/batch27-final-source` there. These are local temporary artifacts; browser tests reproduce them.
- Test development failures were corrected: boundary-grazing hazards, typed fixture fields, retrying a consumed terminal, and browser selectors/expanded sections. Final retests passed; initial failed/aborted browser attempts are not counted as successful verification.
- Non-blocking warnings: existing Three.js Clock deprecation, Node color-environment warning and Vite large-chunk warning. Final JS bundle: **1,730.35 kB / 472.56 kB gzip** (baseline 1,715.19 / 467.91). The inherited broader audit's two navigation and four historical screenshot mismatches remain Batch 30 acceptance work; this run does not claim the entire browser audit passes.

## Supported contract and limitations

1. Link `cost` means additional actor **AP**, not an arbitrary named resource pool. Actor profile tags satisfy `requiredTags`. Boundary links cannot require actor tags or AP. A successful base action can consume a terminal even if its conditional link is skipped. Effects and links execute in authored order; later state writes win, and support-loss events already queued are processed once.
2. Custom terrain actions use the existing `hack`, `interact`, `damage` or `repair` semantic tags (or a supported template); checks and interrupts still run through the normal action engine. This does not execute arbitrary scripts.
3. Hazards use the model center strictly inside the marker's rectangular interior at ground height (±0.01 inch); touching an edge alone is not entry. One highest-priority hazard plus all additive hazards apply, with ID tie-breaks. Damage/status selection is independent per trigger. Each hazard triggers at most once per path; leaving and entering again on a later action can trigger again. Costs integrate distance inside zones, with all configured movement-cost hazards considered.
4. Environment movement cost is a non-negative surcharge per inch; sight multipliers multiply and check modifiers add. Duration counts complete matching intervals; finite battle-start effects tick on subsequent round starts. Duration zero is inactive, null is unlimited. Forced movement retains its authored displacement rather than spending a voluntary movement budget. Advanced paths retain the existing straight-segment model; no new ballistic arc simulation is introduced.
5. Destruction/disable chains execute, but a collapse or door closure that strands a model is rejected with an instruction to clear the support/door first. Automatic falling/crushing resolution is not invented. A boundary link that violates this rule blocks that transition until positions are corrected.
6. New runtime saves retain durations, link uses, hazards and interrupted effects exactly. Older saves without the terrain execution marker remain readable and acquire the projection on their next action; previously unexecuted environment effects are not retroactively reconstructed. Reset from a valid original scenario snapshot starts the new behavior cleanly. Comprehensive old-save migration/recovery remains Batch 29.
7. Phase 2 still needs Batch 28 objective/check/scoring/victory integration, Batch 29 portable persistence/recovery/local launch, and Batch 30 acceptance. This batch is ready for review, not a claim that all Phase 2 requirements are complete.
