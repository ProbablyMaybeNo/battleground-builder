# Settlements simulation reuse review

Status: Review complete. The roadmap is approved with Phase 2 ending at 2.4 and Phase 3 deferred until Phase 2 completion.
Reviewed September 7, 2026.

## Recommendation

Build on the existing simulation investment. Prefer the game-independent Python core, its data contracts and validation fixtures as the foundation. Keep the current React/Three.js application as the editor and battle presentation layer. Evaluate a Python simulation service during milestone 2.0 before deciding whether any code needs porting to TypeScript.

The Settlements battle engine is a valuable reference adapter and regression oracle. Its fixed game assumptions should not become the generic platform's defaults.

## Current evidence and coverage

Reviewed the Settlements project guidance, simulation foundation/improvement documentation, dice-lab and engine2d READMEs; inspected the generic resolution, experiment, scene and event modules, adapter entry points, telemetry, server job management, output validator, and targeted engine movement/LOS functions.

Ran the current dice-lab unittest suite: **48 tests passed**, including small battle runs and generic integration checks. This is a focused code-and-test review, not a fresh full browser audit or a rerun of the historical 540-battle validation batches.

Source root: D:/AI-Workstation/Antigravity/apps/Settlements/test-bench/

Some documentation is historical. The foundation document reports 42 tests and describes exploding dice as requiring extensions; current code and tests include reroll-ones, single-generation maximum-face explosions and armor/AP effects. Use current code plus fixtures to define the compatibility baseline.

## Reuse decisions

| Component | Existing behavior | Proposed use |
|---|---|---|
| sim_core/resolution.py | Seeded standard/weighted numeric dice, sums, highest/lowest, success pools, comparisons, opposed checks, natural overrides, rerolls and limited effects; auditable results | Reuse directly through Python initially. Extend with versioned semantics and tests. |
| sim_core/experiments.py | Registered resolvers/adapters, up to eight success-gated checks, seeded trials, histograms and Wilson sampling intervals | Foundation for the dice designer and check experiments. A sequential check pipeline is not yet a complete trigger/action rules system. |
| sim_core/scene.py | Validated wargame.scene v1, stable IDs, center positions, extents, terrain/units/zones/objectives | Adopt as the interoperability starting point; extend explicitly for actual footprint shapes, interiors, apertures, surfaces and links. |
| sim_core/events.py and settlements.py | Sequenced JSONL journals, cursor reads, activation/attack/movement events and snapshots | Reuse journal semantics; add complete command/result, dice/choice details, exact paths and sufficient state for resume/replay. |
| dice_server.py | Local HTTP service, isolated subprocess jobs, progress/cancellation, result validation | Adapt into a service behind the existing interface. Current job memory survives browser refresh, not necessarily server restart; durable checkpoints remain work. |
| dice_lab.py and dice_validation.py | Seed schedules, swapped-side comparisons, outputs, source hashes, independent integrity checks | Reuse experimental design and validation fixtures; generalize fields and game-specific counters. |
| engine2d board/engine/policies | Whole battles, elevation-aware LOS/cover, activation, objectives, combat and selectable policies | Reference algorithms and a Settlements adapter. Refactor coupling before treating it as the generic engine. |
| Dice workbench/dashboard | Content inputs, experiments, charts and snapshot replay | Reuse behavior and result formats; integrate controls into the approved terminal UI. |

## Important integration gaps

1. **Board import:** Current scene validation/export does not make the Settlements engine accept arbitrary editor boards. Add a real importer and capability checks.
2. **Coordinate conversion:** The scene format is right-handed Z-up with center positions; our editor uses footprint origins and the renderer uses Y-up. Define an explicit axis/sign mapping that preserves orientation, sizes and elevation. Verify roundtrips with an asymmetric board; do not rely on a naive axis swap.
3. **Gameplay geometry:** Bounding boxes cannot represent circular woods, concave joined buildings, door/window openings or traversable interior floors faithfully. Keep broad-phase bounds but add exact gameplay shape and surface definitions.
4. **Movement:** The inspected engine move_to assigns a position using toward directly. It is not a full model-base collision/pathfinding solution for the new editor.
5. **Visibility:** The old LOS routine skips pieces containing either endpoint, which suits its rooftop abstraction but cannot distinguish all inside-building and aperture cases.
6. **Replay fidelity:** Movement telemetry explicitly declares endpoints_only. Only selected sample games stream. Do not animate guessed straight paths as verified routes or assume journals already support every battle decision and restart checkpoint.
7. **Rules flexibility:** Generic dice are already available; arbitrary action economy, reactions, statuses, custom units and victory logic still require a configurable engine layer. Settlements ranks, stats, weapons and limits belong in its adapter.
8. **Isolation:** Legacy experiments temporarily patch module globals and use global random state. Preserve subprocess isolation until these dependencies are replaced by injected rules and per-battle randomness.
9. **Rule provenance:** The experimental d20 laboratory and its d10 control are not automatically exact implementations of the live Settlements rulebook. Preserve declared assumptions and version labels.
10. **Statistics:** Keep paired seed/side comparisons and independent validation. Game-level paired intervals and check-level Wilson intervals estimate different things. Activity counts and passed integrity checks do not establish balance.

## Approved first milestone: integration proof

- Preserve source versions/hashes and representative configuration, scene, event and result fixtures.
- Document a capability matrix: generic, Settlements-specific, unsupported.
- Connect an isolated prototype client to generic check experiments and render an existing scene/event recording in the 3D app.
- Validate an exported editor board against the scene contract. Treat this as serialization validation until engine ingestion is actually implemented.
- Roundtrip a board with asymmetric coordinates, a platform, circular woods, joined building parts and interior elements; reject unsupported geometry explicitly.
- Compare resolution outputs and event ordering against saved fixtures. If a TypeScript port is explored, use a common explicit roll stream or agreed RNG algorithm; identical integer seeds alone do not guarantee matching Python/JavaScript rolls.
- Decide the runtime packaging: Python service is the preferred reuse route; a browser-only build would require a deliberate port or another runtime strategy.
- Then implement real board ingestion and geometry before claiming playable battles on authored boards.

Phase 2 covers custom content, rules, geometry and one complete manually controlled battle through milestone 2.4, including its verification gate. Expanded mechanics, automated play, batch infrastructure, replay/analysis and full-platform release verification are Phase 3 milestones 3.0–3.3. They begin only after Phase 2 is complete. Existing batch/replay fixtures remain useful for the 2.0 reuse assessment, without implementing those Phase 3 product features early.

## Boundary

No source code or live Settlements rules were changed during this review. Only planning documents in Battleground builder were updated. No Phase 2 implementation has begun.
