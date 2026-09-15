# Approved roadmap — Phase 2 playable battles and Phase 3 simulation

> Current release status (September 14, 2026): Phase 2 is accepted; Batches 31-36 complete the Phase 3 build and verification scope. Final Phase 3 user acceptance is pending. See [release checklist audit](BATCH36-REVIEW.md) and [current progress](PHASE3-PROGRESS.md). Historical milestone wording below is retained as the approved source scope.


> Current execution queue (September 13, 2026): [COMPLETION-BATCHES.md](COMPLETION-BATCHES.md). The approved [completion proposal](PHASE2-COMPLETION-PROPOSAL.md) superseded the original boundary below: manual tactical/scenario mechanics belong to Phase 2; Phase 3 begins with automation, batches, replay and analysis. The Phase 2 gate is reopened following the build audit. The remaining original Phase 3 requirements are retained below as source scope.

Status: APPROVED by the user, with Phase 2 ending at milestone 2.4. Phase 3 starts only after Phase 2 is completed and verified. Implementation is underway. See PHASE2-PROGRESS.md for verified milestones.
Prepared September 7, 2026.

## Source and intended outcome

The original README explicitly defines Phase 1 and lists the long-term capabilities under “FUTURE SIMULATION SYSTEM.” It does not specify a separate Phase 2 delivery sequence. This proposal turns that list, together with the user's request for the full simulator, into an implementation plan. The roadmap incorporates the user’s approval and phase-boundary correction. Its implementation details are design decisions, not requirements quoted from the README.

Phase 2 is complete after milestone 2.4: a designer can define reusable mechanics, create and save units and teams, deploy them on an existing 3D board, play a complete rules-enforced battle, and save/resume it. Phase 3 then expands tactical mechanics and scenarios, adds automated battles, replay and experiment analysis, and completes full-platform release verification.

The user explicitly confirmed that simulations must use the existing Phase 1 board, structures and editing system. No replacement board builder or parallel terrain editor is permitted. Simulations consume the existing board data and render battle entities within its existing 3D scene.

Continue the current application and approved terminal aesthetic. Keep the board dominant and reveal controls in context.

## Clarified product model — user direction

This is a general-purpose simulator for developers to enter and test their own games. No Settlements stat names, dice conventions, roster restrictions, costs or victory rules are platform defaults. Reuse its engineering only where it supports this model.

The main authoring flow is: **create units and teams → define reusable checks → attach conditions and outcomes → define available actions → configure scenarios and unit behavior**. Make these approachable forms with examples and previews, rather than exposing a large rules-programming interface immediately.

### Units and saved teams

Users create named stats with their own values, units and meanings; save reusable unit profiles; equip them; and save teams containing selected profiles and loadouts. A unit's live battle state is separate from its saved profile. Stat references use stable identifiers so renaming a stat does not break a mechanic. Validate missing references before running a battle.

### Reusable check builder

Each saved mechanic specifies:
- Dice type/faces, number of dice and aggregation: single result, sum, selected dice or counted successes.
- Positive/negative fixed modifiers and named references, such as actor Accuracy, target Defense, weapon Penetration or a terrain modifier. A stat can contribute to the roll, dice count, target or outcome as configured.
- Goal: equal to, less than, less than or equal to, greater than, greater than or equal to a target; or a head-to-head comparison with an independently defined opposing check and explicit tie handling.
- Conditions/effects: rerolls, exploding dice, criticals, armor piercing and other supported modifiers, with configurable triggers and parameters.
- Outcomes for success, failure, ties and critical results, including changes to state and optional follow-up checks.

Separate face effects (reroll/explode), result classification (success/critical), numeric effects (armor/penetration), and lasting statuses (suppressed/disabled). Present them as a browsable list, but give each an explicit timing and effect. Define whether a critical uses a natural face, total or margin; which dice reroll and how many times; whether explosions chain; what armor piercing actually changes; and how simultaneous effects combine. Do not silently impose one game's interpretation.

A check sandbox should show the formula and each contributing stat/modifier, individual dice and effects, the comparison, and the resulting outcome. The same check can be reused in combat and non-combat actions.

### Actions connect checks to the board

A dice check determines an outcome; an action also defines when it is legal, its target, costs and consequences. Users create actions with:
- Preconditions, eligible target types, range, visibility and contact requirements.
- Action/resource costs and timing.
- No roll, one reusable check, or a sequence of checks.
- Success/failure effects on the unit, target, terrain, objective or scenario.

Example templates, not fixed rules:
- Attack: legal enemy target → chosen attack check → optional defense/injury check → configured damage/status.
- Hack: eligible terminal in interaction range → chosen stat/check → open a linked door, disable equipment or change ownership.
- Grab objective: eligible unit in contact → optional check/cost → carry or capture the objective.
- Hold objective: evaluate configured presence/contest conditions at a defined scoring time → award points. A die roll is optional.

### Unit behavior chooses actions

Keep behavior separate from rules legality and dice resolution. Offer configurable priorities and conditions such as pursue an objective, hold an area, engage a target, operate a terminal, support an ally or retreat. A behavior chooses from legal actions; it cannot bypass movement, visibility, action budgets or eligibility.

Use the same actions for manual commands and automation. Explain decisions in the battle log, including why a preferred action was unavailable. Define target selection, tie-breaking, risk preferences and fallback behavior. When no action is possible, pass/wait or report a stalled configuration instead of looping.

### Scenarios provide the purpose

Users choose a board and teams, deployment, starting state, turn/activation structure, objective conditions, scoring times, round limits and victory rules. Interactive terrain exposes configurable states, links and available actions. All are saved together as a repeatable battle setup.

### Adjusted delivery emphasis

Use milestones 2.0–2.4 for Phase 2 and 3.0–3.3 for Phase 3, with a completion gate between them, but prioritize a small usable authoring loop before broad content catalogs. After the foundation/reuse proof, demonstrate saved teams plus a check editor with stat bindings and conditions. Then demonstrate three configurable actions—attack, hack and objective interaction—using that same system. Add behavior priorities and automated play only after these actions work through manual commands.

Specialist mechanics in the broader roadmap are optional templates/extensions built from these primitives where possible, not mandatory subsystems that every game must use. The challenging work is spatial legality, timing/state transitions and action selection; dice configuration alone does not resolve those concerns.

## Phase 1 baseline and transition

Current sign-off check, September 7: production build and 25 unit tests pass. After restarting the stopped development server, all 20 browser tests pass, including the complete board workflow, interior editing, camera orbit, clipboard, clear board, persistence and desktop layout. This supplements the earlier interactive visual reviews. Phase 1 can be accepted for the board-builder scope; no Phase 2 code was written.

The existing application contains the board editor, structures and interior elements, markers, persistence, history, clipboard, terrain visuals, platforms and camera controls. Its domain data and rendering are already separated. Units, combat rules, dice resolution, battle state, pathfinding, line of sight and automated decision-making still need to be implemented.

Important distinctions for the next phase:
- Decorative tree and ripple geometry must not become collision or visibility geometry.
- Exterior doors/windows are currently elements attached to building geometry; their gameplay apertures must be represented explicitly for movement and visibility.
- Building floor count and platform elevation are useful foundations, but do not yet define traversable floors, stairs, climb links or a 3D navigation system.
- Marker size and location do not yet define scoring, capture, interaction or victory behavior.
- Opacity, bloom and cutaway views are display preferences, not visibility rules.

Before changing the data model, preserve a recoverable Phase 1 source snapshot and representative saved boards, and record the current verification results. Existing board files must remain loadable.

## Product structure

Use four clear workspaces within the same app:
1. Board: the existing terrain editor.
2. Game system: units, stats, dice, weapons, equipment and rules.
3. Battle: forces, deployment, turn controls and contextual actions on the 3D board.
4. Analysis: saved runs, comparisons and replay.

A selected unit opens a compact inspector with its condition and available actions. Movement paths, firing lines and affected areas appear only while choosing an action. Invalid actions explain their blocking rule. The combat log explains each roll and modifier. Keep Flexi IBM VGA True for interface headings/buttons and JetBrains Mono for readable values and text.

## Settlements reuse revision

The existing Settlements simulation pipeline has now been reviewed. See [SETTLEMENTS-SIMULATION-REVIEW.md](SETTLEMENTS-SIMULATION-REVIEW.md) for concrete files, verified capabilities and integration gaps. Its current 48-test suite passes. Milestone 2.0 now begins with a reuse/integration proof rather than assuming a new simulation core. The preferred proposal is the existing Python sim_core behind a local simulation service, with React/Three.js remaining the editor and viewer. Runtime packaging is an explicit approval/design decision; a browser-only TypeScript engine is an alternative requiring porting and parity tests.

## Architecture and data

Retain React, TypeScript, Three.js/R3F and the current editor. Reuse the Python generic resolution/experiment/scene/event modules where validated, and isolate legacy Settlements rules in an adapter. Add separate modules for content definitions, rule evaluation, spatial queries, battle execution, automated players and analysis.

Recommended entities:
- GameSystem and immutable GameSystemVersion: stat schema, dice definitions, turn sequence, actions, rule modules and defaults.
- UnitProfile, WeaponProfile, ArmorProfile, EquipmentProfile, Ability and StatusDefinition: reusable content with stable IDs, tags and validated references.
- Force/Roster: profile selections, quantities, loadouts, factions and optional point budgets.
- Scenario: board snapshot, forces, deployment constraints, objectives, terrain behavior, victory rules and environment settings.
- BattleState: unit instances, 3D positions, health/injuries, ammunition, resources, conditions, active side, phase, round and mutable terrain state.
- BattleCommand and BattleEvent: attempted actions and their ordered, explained results.
- Run/Experiment: initial state, rule/content versions, seed, automated-player settings, event history and result metrics.

Use a simulation engine independent of the renderer. Refactor legacy global state and temporary patching behind explicit dependencies; preserve process isolation until that work is complete. Manual play, replay and automation must share its legality checks and resolution. Keep deterministic seeded randomness and stable event ordering. Rendering and animation follow resolved events; frame timing must not alter outcomes.

Keep board X/Y in inches, with explicit elevation and surface/floor references for battle entities. Isolate the conversion to Three.js coordinates. Use tolerances consistently for range, contact and boundaries.

Store game libraries and larger battle records locally in IndexedDB, with portable versioned JSON exports and validated migrations. A battle captures the exact board, rules and content it uses: later library edits cannot silently change a saved battle. Keep editor Undo separate from battle history; rewinding a battle creates a clearly identified alternate continuation.

## Phase 2 — Playable battle system

### 2.0 — Rules contract and simulator foundation

First perform the integration proof described in SETTLEMENTS-SIMULATION-REVIEW.md: freeze source fixtures, verify the scene coordinate/shape adapter, consume an existing replay, connect generic check experiments, and decide Python service packaging versus a deliberate port. Existing scene validation alone does not prove custom-board battle ingestion. Agree the first playable example system and its expected outcomes. Define schemas, versioning, commands/events, seeded dice source, units of measurement and error handling. Introduce explicit extension points for actions, targeting, modifiers and terrain.

Deliver a small rules test harness before a large rules interface. Authoring errors should be caught before a battle starts.

Acceptance: a saved initial state, rule version, action sequence and seed reproduce the same results; old Phase 1 boards still import unchanged.

### 2.1 — Game content and force builder

Create editable stat definitions, unit profiles, factions/tags, weapons, armor, equipment, skills, abilities and statuses. Support different stat names and ranges instead of hard-coding one game's attributes.

Weapons include configured attack resolution, range bands, damage, penetration, ammunition, tags and targeting shapes. Loadouts support slots, quantities, compatibility and optional costs. Add roster validation and reusable content duplication/import/export.

Represent deployed models using readable 3D tokens with configurable base shape/size, silhouette height, facing and faction color. Support individual models and linked squads, with optional coherency rules. Unit definitions remain separate from live instances.

Acceptance: create two distinct forces, save/reload their complete profiles and loadouts, place instances, and confirm changing one live unit does not change its template or another unit.

### 2.2 — Custom dice and rule authoring

Support configurable die sizes and faces, multiple dice, pools, summed results, counted successes, roll-over, roll-under and opposed checks. Add target numbers, modifiers, rerolls, exploding dice, criticals, cancellations and keep/drop operations.

Use a structured rule editor: trigger → conditions → target selection → costs/rolls → effects. Provide reusable templates and a readable explanation preview. Define stacking, priority, duration, expiry and reaction timing explicitly.

Custom rules are combinations of supported operations. Do not promise that arbitrary prose is automatically executable. If an operation is unsupported, identify it rather than silently skipping it. Bound recursive triggers and exploding/reroll chains, with an explicit diagnostic if a run hits a limit.

Include a dice sandbox with individual roll breakdowns and distribution checks. Establish three reference examples: a summed roll-over check, a success-counting pool, and a roll-under/opposed system.

Acceptance: reference cases match hand-calculated outcomes or known distributions; fixed seeds replay; invalid definitions fail with useful explanations.

### 2.3 — 3D movement, visibility and interactive terrain

Create gameplay geometry independent of presentation meshes. Represent walkable board, platform, roof and floor surfaces; walls and apertures; terrain volumes; and vertical transitions such as stairs, ladders and access links.

Movement accounts for the entire model base, available distance/actions, difficult and dangerous terrain, unit collisions, doors and elevation. Support grid-based and measured-inch movement, with configurable diagonal/distance policies. Preview the actual legal path and its cost before committing.

Implement 3D range and line-of-sight queries using configurable base/silhouette conventions. Include cover, partial obstruction, woods density, walls, windows, floors and elevation. Show which geometry and rule determine the result.

Terrain profiles define traversability, movement costs, visibility, cover, interaction actions and durability. Doors can open/close/lock; terminals and access points can be used; water/roads/woods have configured behavior. Add destructible terrain states that update movement and visibility. Resolve overlapping terrain effects using explicit priority/stacking rules.

Keep overlapping wood circles usable as one wooded region so overlap does not unintentionally multiply penalties. Model a bridge's traversable surface explicitly; a road drawn across water is currently only a visual crossing.

Acceptance: a unit navigates through a doorway, between floors and onto a platform; cannot pass through a solid wall; gains/loses cover correctly; opening or destroying terrain updates legal paths and firing lines.

### 2.4 — First complete playable battle

Deliver a playable end-to-end example before expanding every rule option. Implement deployment, initiative, activations/turns, available actions, movement, ranged and melee attacks, armor/defense, damage, elimination and a victory condition.

Make each action follow one pipeline: validate → reserve/pay costs at the defined timing → resolve choices and dice → apply effects → record events. Support manual dice entry as an explicitly logged option for tabletop testing.

The initial demonstration uses two small forces on an existing board, one objective, a configured dice system and a complete battle loop. Allow pause, step, save, reload and continue.

Acceptance: a designer plays both sides to a legitimate victory through the UI, can explain every outcome from the log, and resumes the saved battle with identical state.

## Phase 2 completion gate — after 2.4

Phase 2 requires:
- Saved custom unit profiles, stats, equipment and teams.
- Reusable dice mechanics, stat-bound modifiers, comparison goals and the supported conditions/effects from 2.2.
- Legal deployment, movement, range, visibility and basic interactive terrain on authored boards.
- A complete manually controlled battle from deployment through configured turns, combat and objective victory.
- Reusable action demonstrations for combat, hacking and objective interaction.
- An explained action/roll log and saved battle state that resumes correctly.
- Verified old-board compatibility, deterministic resolution, browser workflows and Phase 1 regressions.

Finish and record these checks before starting any Phase 3 milestone. Testing, persistence and basic documentation needed for Phase 2 are part of Phase 2; the later full-platform verification does not postpone them. Advanced reactions, expanded tactical/scenario systems, automated decision-making, batch simulation and analysis remain Phase 3 work. Existing Settlements batch/replay fixtures may be inspected for the 2.0 integration proof, but productizing those capabilities waits for Phase 3.

## Phase 3 — Expanded mechanics, automation and analysis

Start only after the Phase 2 completion gate passes.

### 3.0 — Full tactical rules and scenarios

Extend the proven pipeline to configurable turn structures: whole-side turns, alternating model/squad activations and initiative-based sequences. Add action/resource budgets, reactions/interrupts and their priority/choice windows.

Complete injuries, morale/routing, suppression, statuses, skills, abilities, equipment use, healing and ongoing effects. Add area/cone/line targeting, blasts, ammunition/reloading and other reusable combat effects supported by the authored rules. Provide configurable movement modes such as climb, jump and flight where their collision and cost rules are defined.

Build scenario authoring for deployment, objectives, capture/contest/scoring, loot, terminals, reserves, round limits, elimination, ties and custom victory conditions. Add optional environment/time/weather effects using the same rule system.

Acceptance: different authored systems run without code edits for their supported mechanics; reaction chains terminate correctly; objective scoring, morale and victory survive save/reload and replay.

### 3.1 — Automated players and batch simulation

Add automated players that enumerate legal actions through the same engine and choose using explicit policies: objective priority, aggression, risk tolerance, target selection and movement preferences. Start with inspectable policies rather than an opaque claim of intelligent play.

Support human/human local testing, human/automated and automated/automated battles. Every supported decision, including reactions, loadout actions and optional choices, needs an automated policy or an explicit unsupported-configuration message.

Reuse isolated Python worker processes for the proposed service architecture so the editor stays responsive; retain browser workers as an alternative only if a browser-native engine is selected. Provide run count, seed set, speed, progress, cancellation, resumable checkpoints and failure diagnostics. Detect stalled games and cap turns/action loops; record capped or failed runs separately.

Acceptance: the same seed and policy reproduce a run; interactive and headless executions agree; a batch completes without freezing the board; cancellation preserves completed results.

### 3.2 — Replay, experiments and analysis

Create replay with event stepping, round navigation, movement/attack overlays and a readable explanation of rolls, modifiers, cover and effects. Display playback from stored events, without rerolling dice.

Compare rule/unit/weapon versions with shared scenarios and seed sets. Report win/draw rates, casualties, damage, objective scores, game length, resource use and action effectiveness. Include distributions, uncertainty intervals, sample counts and exclusions.

Offer board heatmaps for movement, casualties and contested objectives, plus JSON/CSV exports. Store policy versions and scenario metadata alongside every experiment. Distinguish evidence about the tested setup from claims about overall game balance.

Acceptance: an experiment can be reopened and reproduced; summaries reconcile with the underlying battle logs; a rule change can be compared while other test conditions remain fixed.

### 3.3 — Release verification and documentation

Test at least three materially different authored systems through complete battles, then automated runs. Include interior combat, vertical movement, bridges, woods overlap, terrain destruction, reactions and objective victory.

Verify historical board migration, content/battle persistence, replay determinism, interrupted saves, invalid references and restart/resume. Exercise mouse/keyboard conflicts and the full designer workflow in a real browser.

Establish measured desktop performance targets using representative battles and larger stress cases. Document supported rule operations, limitations, examples and troubleshooting. Preserve a release snapshot and run the Phase 1 editor suite as a regression gate.

Acceptance: the full Phase 3 completion checklist below passes with recorded evidence.

## Phase 3 completion checklist

- Create, validate, version, save and export a custom game system.
- Create custom stats, units, weapons, armor, equipment, skills, abilities and statuses.
- Configure and inspect all supported dice-resolution families.
- Assemble forces and deploy correctly sized models on a saved 3D board.
- Resolve movement, elevation, range, visibility, cover and terrain interactions.
- Play complete battles with configured turns, initiative, actions, reactions, combat, injuries and morale.
- Resolve objectives, scenarios and victory conditions.
- Save/reload ongoing battles and replay their explained outcomes.
- Run deterministic automated battles and repeatable batches.
- Compare versions with traceable metrics and explicit uncertainty.
- Keep the Phase 1 board editor functional and the approved interface readable.

## Approved scope decisions

1. Begin by validating reuse of Settlements sim_core and its scene/event contracts; provisionally prefer a Python simulation service and preserve the generic platform boundary. Use a system-neutral structured rules editor with templates; begin with one small demonstration game, then prove flexibility with two additional dice/turn systems.
2. Deliver manual rules-enforced play before automated players. Automation then reuses a verified engine.
3. Support measured-inch 3D movement and optional grid policies; use configurable gameplay silhouettes and base sizes.
4. Keep local-first persistence and local testing as the initial delivery. Online multiplayer, accounts/cloud collaboration, photorealistic miniature pipelines, campaign management and unrestricted scripting are separate follow-on proposals.
5. Phase 2 consists of 2.0–2.4. Former milestones 2.5–2.8 become Phase 3 milestones 3.0–3.3, and cannot begin until Phase 2 is complete.

These are proposed defaults. The user may supply an actual game as the first reference system; otherwise we will prepare a small clearly labeled example for validation rather than hard-code a particular published game.

## Approval and execution order

The user has approved the plan with this phase split. Begin with 2.0 and build/verify through 2.4. Record Phase 2 completion before beginning 3.0, then proceed through 3.3. Keep the app usable between milestones, report concrete results, and bring material scope changes back for approval.

No Phase 2 implementation changes were made while preparing this plan. Implementation began after approval.
