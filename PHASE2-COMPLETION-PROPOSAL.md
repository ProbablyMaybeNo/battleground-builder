# Proposed Phase 2 completion plan

> September 13, 2026: this approved scope remains the requirements source. [COMPLETION-BATCHES.md](COMPLETION-BATCHES.md) is the active job queue for remaining Phase 2 and Phase 3 delivery. The authorization/checklist state below records the original Batches 11–24 planning checkpoint; current Phase 2 acceptance is reopened.

Status: APPROVED. Batches 11–18 are authorized as one continuous implementation milestone; see MILESTONE-11-18-AUTHORIZATION.md. Intermediate approval gates for these eight batches are waived by the user. Stop before Batch 19.

## Phase boundary

This proposal revises the previously approved split. Previously Phase 2 ended after Batch 4 and Batches 5–10 belonged to Phase 3.0. Under this proposal, Phase 2 includes the complete supported manual mechanics/scenario platform plus usability and reliability acceptance. Phase 3 starts with automated players, batch simulations, replay and analysis. Historical batch reviews remain historical records; approval of this proposal will update the active roadmap without rewriting them.

Preserve Batches 1–10 and the original Phase 1 board/editor. Extend existing implementations; do not rebuild the board, dice engine, library or battle pipeline. Existing features are verification obligations, not new implementation jobs.

There are 14 remaining review batches, numbered 11–24. Batches 11–21 finish mechanics/scenarios; 22–24 finish usability, delivery reliability and final acceptance. This replaces the earlier rough 6–8 mechanics batch estimate with a more explicit scope. Counts are planning units, not equal durations. Complex batches can use multiple internal agent jobs without quietly adding or removing scope.

Complete means configurable through the app, executed by the battle engine, explained in the log, persisted correctly, and verified. A catalog field or named status alone does not count as executable support. This is a finite set of structured operations, not a promise to simulate every possible game or execute arbitrary prose.

## Existing baseline to preserve

- Original board editing, interiors, terrain visuals, platforms, selection, clipboard/history, camera and saves.
- Custom stats, factions, units, teams/squads, weapons/equipment, loadouts, model shapes/facing and deployment.
- Numeric dice/check families, stat bindings, rerolls, explosions, critical classification, outcome rules and sandbox distributions.
- Existing movement, sight/range, cover measurement, floors/access links and terrain states.
- Manual attacks, hacking, interaction, capture, damage/elimination, basic victory, action logs and exact resume.
- Team/unit/squad/initiative activations, configurable AP, bounded post-action reactions, resource costs and round recovery.

## Rules for every batch

- Check the current implementation against the jobs before editing; reuse passing behavior.
- Agree engine/UI data contracts and dependencies before parallel edits.
- Include authoring, execution, validation, persistence/migrations, readable errors and event records for every new operation.
- Test legal, illegal, boundary, deterministic/manual-dice and interrupted-save cases appropriate to that operation. Verify the actual browser workflow on the existing board.
- Preserve old boards, libraries, mechanics and battle fixtures; library edits cannot rewrite a running battle.
- Invalid actions and canceled previews spend nothing; define payment/refund timing for interrupted committed actions.
- Record job-level results and unresolved defects. All jobs must pass or receive an explicit approved scope change before a batch is complete.
- Use cheaper scoped agents for independent engine, authoring and acceptance jobs. Parent integrates, reviews and verifies. Agents must not own overlapping files simultaneously.
- Stop after each completed batch for review/continuation approval. No automation implementation before the Phase 2 gate.

## Batch 11 — Reusable actions and game-system packages

- [ ] 11.1 Package selected stats, mechanics, content, turn settings and actions into a named, versioned game system; duplicate/export/import it with stable references.
- [ ] 11.2 Add reusable action definitions with name, description, tags and assignment to units, equipment or the game system.
- [ ] 11.3 Define actor/target eligibility: self, ally, enemy, terrain, objective; range, sight, contact, required tags/statuses and use limits.
- [ ] 11.4 Route existing attack/hack/interact/capture/move templates through a shared legality/availability contract, preserving their behavior. Expose legal actions to future automation without implementing automated choices.
- [ ] 11.5 Bind existing AP/resource/check/effect definitions to actions; support no-roll and one-check actions first. Show why an action is unavailable.
- [ ] 11.6 Validate missing references and unsupported operations before starting; freeze system/action versions in battles.

Acceptance: create a custom no-roll support action and a checked hacking action through the UI, assign them, execute them, and reopen the exact saved battle.

## Batch 12 — Executable statuses and ongoing effects

- [ ] 12.1 Add reusable status/ability definitions with source, affected unit, magnitude and explicit behavior.
- [ ] 12.2 Implement temporary stat/check/action-cost modifiers and action/movement restrictions; preserve base values and remove only the relevant source.
- [ ] 12.3 Define stacking policies: replace, refresh, strongest and bounded additive stacks; deterministic priority for conflicts.
- [ ] 12.4 Support expiry at explicit action, activation, team-turn and round boundaries with no double ticking.
- [ ] 12.5 Implement ongoing damage/resource changes, condition-based removal, immunities and cleanse effects.
- [ ] 12.6 Provide configurable examples such as suppression, stun and burning; names alone never supply behavior.

Acceptance: a status visibly changes action legality or resolution, stacks as configured, ticks once and expires correctly across save/resume.

## Batch 13 — Multi-step resolution, injury and morale

- [ ] 13.1 Chain saved checks with bounded conditional success/failure/critical/tie branches and explicit intermediate values.
- [ ] 13.2 Configure attack → defense/armor → injury sequences, optional checks, fixed/rolled damage and penetration policies without double-applying damage.
- [ ] 13.3 Bind measured cover to authored modifiers or eligibility conditions, including success-pool conventions rather than an implicit universal cover rule.
- [ ] 13.4 Define wounded/incapacitated/eliminated transitions; healing and recovery limits; no implicit resurrection.
- [ ] 13.5 Add morale/rally checks triggered by supported casualties, damage or statuses; routing restrictions and manually resolved retreat requirements.
- [ ] 13.6 Show each step, accept sufficient manual dice, preserve pending sequences, and bound cycles. Add outcome stat/margin bindings needed by these sequences.

Acceptance: author and play an attack/defense/injury sequence and morale/rally example without code edits; resume a pending choice without rerolling resolved steps.

## Batch 14 — Shared resources and timing policies

- [ ] 14.1 Add named team/squad resource pools alongside existing per-unit resources, with initial amounts and caps.
- [ ] 14.2 Configure who may spend each pool; atomically pay combined AP, unit and shared costs.
- [ ] 14.3 Add grants, drains and transfers as explicit effects with bounds and ownership checks.
- [ ] 14.4 Extend recovery to activation/team-turn and explicit rest/recover actions, with cooldown/use limits and once-per-boundary guarantees.
- [ ] 14.5 Define start-of-battle versus recurring grants and snapshot capacities; prevent equipment swaps or repeated activation from generating free currency.
- [ ] 14.6 Display balances, insufficient-cost explanations and full spending/recovery records; retain current no-cost/no-recovery legacy behavior.

Acceptance: two units spend one shared pool, cannot overdraw it, and recover only at the configured timing after reload.

## Batch 15 — Usable equipment and ammunition

- [ ] 15.1 Turn assigned skills/items into active or passive actions/effects using Batches 11–14.
- [ ] 15.2 Add consumable charges, once-per-battle/round limits and cooldowns.
- [ ] 15.3 Define magazine capacity, reserve ammunition, ammunition per use and reload actions/costs; preserve existing weapon ammunition semantics through migration.
- [ ] 15.4 Support equipped-weapon selection/switching policies and validate disabled, empty or incompatible equipment.
- [ ] 15.5 Implement reusable medkit, shield and tool templates; configure effects rather than hard-code item names.
- [ ] 15.6 Persist independent instance equipment state and prevent template edits from refilling or changing a live item.

Acceptance: fire, exhaust, reload and use a charged item; verify costs, effect, limits and exact resume.

## Batch 16 — Interrupts and reaction priority

- [ ] 16.1 Extend existing post-action reactions with explicit before-resolution and movement-path trigger points.
- [ ] 16.2 Configure eligible responders, trigger conditions, priority, optional/mandatory choices and costs.
- [ ] 16.3 Pause the original action, resolve the reaction, then revalidate, continue or cancel it under a documented payment/refund policy.
- [ ] 16.4 Handle death, displacement, disabled weapons and invalid targets during an interruption.
- [ ] 16.5 Bound nested triggers, prevent self-trigger loops, and log the entire order; provide deliberate no-chaining settings.
- [ ] 16.6 Save/resume every pending choice, path progress, reserved cost and resolved roll without repetition.

Acceptance: an overwatch-style reaction interrupts movement at a legal trigger, then correctly resumes or cancels the remaining movement.

## Batch 17 — Area and multiple-target attacks

- [ ] 17.1 Execute existing blast/circle, cone and line weapon definitions on the original 3D board.
- [ ] 17.2 Preview origin, orientation, range, template and affected models before commitment.
- [ ] 17.3 Define base intersection, height/floor restrictions, line of sight and obstruction rules for each shape.
- [ ] 17.4 Configure friendly fire, self inclusion, target limits and deterministic target order.
- [ ] 17.5 Support shared versus per-target checks/damage and configurable distance falloff; charge an attack's costs only once.
- [ ] 17.6 Integrate casualties, statuses and reactions without duplicate hits; persist pending multi-target resolution.

Acceptance: the preview matches resolved targets across floors and obstructions, with correct per-attack costs and per-target outcomes.

## Batch 18 — Advanced movement and forced movement

- [ ] 18.1 Add configurable climb, jump, flight and disengage actions using existing surfaces/geometry.
- [ ] 18.2 Define permitted transitions, distance/cost, clearance, maximum ascent/descent, landing and optional checks.
- [ ] 18.3 Add explicit engagement/contact restrictions and reactions during movement; avoid treating decorative geometry as collision.
- [ ] 18.4 Add bounded push/pull/retreat effects and fall outcomes with legal destinations and off-board rules.
- [ ] 18.5 Preview paths, costs and landing; define interruption and failed-movement outcomes.
- [ ] 18.6 Verify interiors, low ceilings, platforms, bridges, circular bases and rotated rectangular bases for each mode.

Acceptance: a unit climbs/jumps/flies using authored rules and cannot cross forbidden geometry or finish at an invalid position.

## Batch 19 — Linked terrain and environment effects

- [ ] 19.1 Give existing doors, terminals, access points and terrain explicit selectable interaction targets and state readouts.
- [ ] 19.2 Link interactions: hacking a terminal can open/unlock a specified door, change ownership or enable/disable a specified object.
- [ ] 19.3 Author checks, tags, costs, limited uses and effects for terrain actions.
- [ ] 19.4 Finish destruction/repair/support-loss policy using existing geometry; resolve occupied surfaces explicitly and validate linked references.
- [ ] 19.5 Add hazard zones and scenario environment/time/weather modifiers through the same effects system, with overlap priority/stacking.
- [ ] 19.6 Preserve doors, links, ownership, durability and temporary terrain effects across save/resume; add bounded event propagation.

Acceptance: hack a terminal, change linked terrain, and observe the correct movement/sight consequences without editing the board design.

## Batch 20 — Scenario setup, deployment and reserves

- [ ] 20.1 Create/save/duplicate/import/export named scenario definitions referencing the game-system version and existing board.
- [ ] 20.2 Configure teams/alliances, deployment zones/order, starting resources/statuses and permitted model counts.
- [ ] 20.3 Validate roster requirements, deployment positions, relationships and mandatory setup choices before start.
- [ ] 20.4 Implement reserves and reinforcements with arrival timing, entry zones, capacity and blocked-arrival choices.
- [ ] 20.5 Distinguish reserve, undeployed, incapacitated and eliminated states; do not treat every off-board unit as dead.
- [ ] 20.6 Reset a scenario to its original snapshot for manual retesting without overwriting the source board/library.

Acceptance: start a saved custom scenario, bring in reserves legally and restart from the same initial state.

## Batch 21 — Objectives, scoring and victory

- [ ] 21.1 Support multiple objectives with ownership, eligibility, reach and optional interaction checks.
- [ ] 21.2 Implement capture, hold, contest, pick up, carry, drop and deliver objectives/loot with carrier restrictions.
- [ ] 21.3 Define scoring on interaction, activation/team-turn/round boundaries and battle end; prevent duplicate awards.
- [ ] 21.4 Add configurable elimination, threshold, survival, extraction and objective combinations using bounded AND/OR conditions.
- [ ] 21.5 Define simultaneous victory, ties, round limits, reserve-aware elimination and no-progress/manual end behavior.
- [ ] 21.6 Show score explanations and preserve ownership, carriers, scoring history and final results exactly.

Acceptance: play capture/hold and delivery scenarios to legitimate wins/draws; save immediately before scoring and confirm no duplicate points on resume.

## Batch 22 — Complete manual-play UI/UX

Mechanics precede this broader pass, as requested. Earlier batches still include enough UI to configure and verify their features.

- [ ] 22.1 Provide a clear setup sequence: game system → board → teams → deployment → scenario/rules → readiness → start.
- [ ] 22.2 Keep library/mechanic overviews compact and editors spacious; consistent create/edit/save/cancel, naming, search and reference navigation.
- [ ] 22.3 Show selected unit, legal actions, costs, targets, pending choices and next step; explain disabled actions in plain language.
- [ ] 22.4 Unify board selection and previews for units, objectives and interactives; preserve camera controls and the visible red exit.
- [ ] 22.5 Distinguish setup, playing, paused and finished states; make save/resume/restart behavior obvious.
- [ ] 22.6 Review all panels at 1024/1440 and larger widths, keyboard/focus behavior, contrast, text overflow and reduced-motion/clean-display settings; preserve accepted fonts/colors and controlled board bloom.
- [ ] 22.7 Supply a guided example with clear steps for completing a first manually controlled battle.

Acceptance: the user can create/start/play/save/leave/resume a battle without needing chat instructions to find the next control.

## Batch 23 — Persistence, packaging and performance

- [ ] 23.1 Complete versioned portable game-system/scenario/battle bundles, dependency capture and old-format migrations with recoverable backups.
- [ ] 23.2 Verify interrupted writes, storage limits, invalid/corrupt imports and missing references cannot silently replace valid data; implement the planned larger-record local storage path where needed.
- [ ] 23.3 Preserve pending actions/interrupts and random-state/version records; ensure resume does not reroll or reapply costs/effects.
- [ ] 23.4 Provide a reliable supported local launch/stop workflow, Python/service dependency detection and actionable connection errors outside Codex chat.
- [ ] 23.5 Measure ordinary and dense-board battle performance, profile slow paths and address regressions. Proposed acceptance on this development machine: typical 50-unit/25-structure scene median frame <=33ms; 100-unit/100-structure stress scene median <=50ms, p95 <=100ms; no input-blocking synchronous task >200ms. Record actual hardware and workloads; changes to targets require review.
- [ ] 23.6 Validate restart, save recovery, export/import and sustained manual play; document supported platforms and limits.

Acceptance: restart the computer, launch outside chat, reopen a battle and continue with unchanged state; performance targets and data recovery checks pass.

## Batch 24 — Final Phase 2 acceptance

- [ ] 24.1 Audit every job above against implemented UI, engine behavior, persistence and evidence; close defects and remove stale placeholder claims.
- [ ] 24.2 Build three materially different reference systems entirely through supported authoring: summed roll-over, success pool, and opposed/roll-under, using different turn/resource/scenario rules.
- [ ] 24.3 Play all three to legitimate results, including pending-choice save/resume, interior/elevated combat, reactive movement, area effects and objective scoring across the acceptance matrix.
- [ ] 24.4 Re-run engine/Python contracts, deterministic/manual dice checks and full existing-board/browser regressions; confirm no silent unsupported operations.
- [ ] 24.5 Deliver a supported-operations matrix, quickstart, reference examples, limitations and troubleshooting instructions.
- [ ] 24.6 Preserve a release snapshot, fixtures, version records and evidence; list any nonblocking defects explicitly.
- [ ] 24.7 Obtain user acceptance before starting automated players or Phase 3 product work.

Acceptance: every mandatory job passes; no unresolved data-loss, illegal-resolution, blocked core workflow or reproducibility defect; any proposed deferral requires explicit approval rather than silent completion.

## Phase 3 and exclusions

Phase 3: automated action selection/policies, human-vs-AI and AI-vs-AI, headless repeated simulations, progress/cancellation/checkpoints, event replay UI, comparative experiments, statistics/uncertainty and heatmaps. Phase 2 preserves suitable command/event contracts but does not implement these products.

Outside this finite plan: online multiplayer/accounts/cloud collaboration, campaign management, photorealistic model pipelines, arbitrary executable prose/scripts, and exhaustive compatibility with every tabletop game. Healing eliminated models/resurrection, scatter templates, auras and other unlisted specialist operations require an explicit scope addition if desired; do not silently claim support or silently expand the batch list.

Approval decision: approve this revised Phase 2/3 boundary and Batches 11–24, or retain the original boundary and label the same work Phase 3.0 completion. No source code changed while preparing this plan.
