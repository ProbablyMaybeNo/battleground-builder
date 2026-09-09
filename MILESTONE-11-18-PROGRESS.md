# Batches 11-18 milestone progress

Status: **FINAL CORRECTION AND REVERIFICATION IN PROGRESS** on September 9, 2026. The user authorized Batches 11-18 as one continuous milestone in `MILESTONE-11-18-AUTHORIZATION.md`; the former per-batch review stops are waived for this milestone. Batch 19 has not been implemented.

## Scope and preserved baseline

The implementation extends the existing board, library, mechanics, deployment, battle runtime, save formats, camera and visual theme. It does not replace the Phase 1 editor or create a second battle surface. Existing attacks, hacking, interaction, capture and movement remain accessible through their original controls and are checked through the shared action contract when a game-system snapshot is present.

The milestone is a finite structured authoring/runtime system. It does not execute arbitrary prose. Phase 3 automation, Batch 19 linked terrain propagation, resurrection, scatter and auras remain outside this milestone.

## Agent assignments

| Assignment | Model | Ownership |
| --- | --- | --- |
| Batch 11/12 engine contracts | gpt-5.6-sol | Action packages and executable statuses |
| Batch 13/15 engine contracts | gpt-5.6-sol | Resolution sequences, injury/morale and equipment runtime |
| Authoring integration | gpt-5.6-luna | `MilestoneAuthoring.tsx` and its authoring workflow |
| Checklist audit | gpt-5.6-luna | Read-only proposal-to-implementation review |
| Runtime gap tests | gpt-5.6-luna | Independent cross-batch acceptance tests |
| Milestone owner | GPT-6 | Contracts, runtime integration, board overlays, legacy routing, regressions, persistence and final verification |

Files were assigned without simultaneous overlapping edit ownership. The repository has no Git metadata, so the final checkpoint is a local source archive and SHA-256 manifest under `verification/`.

## Completion by checklist item

### Batch 11 - Reusable actions and game-system packages

- [x] **11.1** Named versioned game-system packages contain selected stats, mechanics, content, turn settings, statuses, effects and actions. The authoring UI can revise, duplicate, export and import packages. References use stable `{collection,id,version}` identities and imports are preflighted before replacement.
- [x] **11.2** Reusable actions author name, description, tags and assignments to unit tags, equipment or the whole game system.
- [x] **11.3** Eligibility supports self, ally, enemy, terrain and objective targets; range, sight, contact, actor/target tags and statuses, and scoped use limits.
- [x] **11.4** Move, attack, hack, interact and capture templates use the same availability contract while retaining their existing execution paths. A deterministic candidate-enumeration API exposes legal and unavailable action/target pairs without choosing actions or adding automation.
- [x] **11.5** Actions bind AP, unit/shared resources, a saved check and configured effects. No-roll and single-check actions execute from Battle controls, and unavailable actions show concrete reasons.
- [x] **11.6** Preflight rejects missing references, duplicate identities and unsupported operations before battle start/import. Battles store a deep-frozen game-system/action snapshot and do not follow later library edits.

Acceptance evidence: browser tests author and execute Support (no roll) and Checked hack, save the battle, reload it, and confirm the frozen package revision and exact action state.

### Batch 12 - Executable statuses and ongoing effects

- [x] **12.1** Status definitions record their source, target unit, magnitude, tags, duration and explicit behavior.
- [x] **12.2** Temporary stat/check/action-cost modifiers and action/movement restrictions are calculated over preserved base values. Source-specific removal deletes only that source contribution.
- [x] **12.3** Replace, refresh, strongest and capped additive stacking are deterministic by authored priority and application sequence.
- [x] **12.4** Expiry runs once at after-action, end-activation, end-team-turn or end-round boundaries, guarded by processed boundary keys.
- [x] **12.5** Ongoing damage/resource changes, condition-based removal, immunities and cleanse selectors execute and log.
- [x] **12.6** Suppression, stun, burning and shield are authored examples whose definitions carry their behavior.

Acceptance evidence: unit tests and the browser workflow apply a shield/support status, confirm changed availability/effect state, advance boundaries exactly once, and preserve status sources/durations through save/resume.

### Batch 13 - Multi-step resolution, injury and morale

- [x] **13.1** Saved resolution sequences contain bounded success/failure/critical/tie branches, explicit bindings and intermediate values. Validation rejects missing targets, invalid bounds and reachable cycles beyond the step limit.
- [x] **13.2** Attack, defense/armor and injury steps support optional checks, fixed or rolled amounts and penetration bindings. Damage is applied by the injury step once.
- [x] **13.3** Measured cover binds explicitly to a modifier, success-pool delta or eligibility threshold. There is no universal implicit cover rule.
- [x] **13.4** Injury policies author wounded, incapacitated and eliminated thresholds plus healing limits. Healing cannot revive an eliminated unit.
- [x] **13.5** Morale can trigger from casualty, damage or status events; rally and routing restrictions execute; a routing retreat remains an explicit pending action until completed.
- [x] **13.6** The Battle UI shows the current step and values, accepts saved manual dice, and resumes pending sequences without rerolling completed steps. Outcome score and margin are available as bindings.

Acceptance evidence: browser tests start the attack/defense/injury sequence, persist the pending step and manual values, resume it, and exercise morale/rally/retreat controls. Unit tests cover branching, cover, penetration, injury, healing and no resurrection.

### Batch 14 - Shared resources and timing policies

- [x] **14.1** Named team and squad pools author initial balance, cap, spend permissions and recovery settings alongside unit resources.
- [x] **14.2** AP, unit and shared costs are quoted together and committed atomically; failed quotes mutate nothing.
- [x] **14.3** Grant, drain and transfer effects enforce pool bounds and ownership/permission checks.
- [x] **14.4** Battle, round, team-turn, activation and explicit rest/recover policies have cooldown/use keys and once-per-boundary guards.
- [x] **14.5** Initial capacities are captured in the battle snapshot. Equipment reconcile/switch does not re-create pools or grant currency.
- [x] **14.6** The Battle UI displays balances and insufficient-cost reasons; ledger events record spending, transfer, drain, grant and recovery. Legacy games with no new pool definitions keep their previous no-cost/no-recovery behavior.

Acceptance evidence: resource tests have two units spend a team pool, reject an overdraw without partial payment, reload the saved state, and recover only at the configured boundary.

### Batch 15 - Usable equipment and ammunition

- [x] **15.1** Equipment templates define active/passive effects and optional action bindings; live equipment actions use the shared legality/resource/status pipeline.
- [x] **15.2** Independent instances track charges, once-per-battle/round usage and cooldown boundaries.
- [x] **15.3** Weapons track magazine capacity, loaded rounds, reserve ammunition and ammunition per use. Reload actions pay configured costs and preserve legacy weapon ammunition state during migration.
- [x] **15.4** Equipped-weapon switching policies and availability checks reject disabled, empty, incompatible or unaffordable instances with readable reasons.
- [x] **15.5** Medkit, shield and tool examples are ordinary configurable templates whose effects are data, not name checks.
- [x] **15.6** Each battle item has an independent frozen template snapshot and mutable instance state. Reconcile and later template edits cannot refill or alter a live item.

Acceptance evidence: tests and Battle controls fire/use, exhaust, reload and switch equipment; charges, ammo, effects, costs, cooldowns and exact state survive save/resume.

### Batch 16 - Interrupts and reaction priority

- [x] **16.1** Interrupt rules support before-resolution and movement-path trigger points in addition to the existing post-action reaction system.
- [x] **16.2** Rules author responder team/tags, trigger tags, priority, optional/mandatory choice and cost/payment timing.
- [x] **16.3** The original action or path pauses with its reserved cost, the reaction resolves, and the runtime revalidates the original actor/target/equipment before continuing or canceling. The documented default is reserve-then-spend: canceled original actions refund their reserved amount; completed originals commit once.
- [x] **16.4** Revalidation handles eliminated actors/targets, displacement, disabled weapons and invalid equipment/targets.
- [x] **16.5** Interrupt depth and responder queues are bounded, the initiating unit cannot respond to itself, and processed order is logged. Default examples deliberately disable chaining.
- [x] **16.6** Pending responder index, choices, path position, reserved costs and supplied rolls are saved. Resuming does not repeat an earlier roll or payment.

Acceptance evidence: the movement-path browser case opens a legal overwatch choice, saves/reloads it and continues the flight path. Unit tests cover pass/react, cost spend/refund, revalidation cancellation, mandatory choices and no-chain bounds.

### Batch 17 - Area and multiple-target attacks

- [x] **17.1** Existing weapon `circle`, `cone` and `line` definitions execute from the original ranged-attack control; authored area actions use the same original 3D board geometry.
- [x] **17.2** Board overlays preview origin, aim/orientation, shape/range and highlighted affected bases before commitment.
- [x] **17.3** Target calculation supports exact circle/rotated-rectangle base intersection, floor/height tolerance, sight and blocking/ignore obstruction policies.
- [x] **17.4** Friendly fire, self inclusion, target caps and deterministic distance/id ordering are configurable.
- [x] **17.5** Shared or per-target checks and damage, distance falloff and one atomic attack cost are supported.
- [x] **17.6** Each target is hit at most once; casualty, status, morale and reaction integration run through the normal runtime. Authored per-target progress is saved in pending area state.

Acceptance evidence: geometry tests cover circle/cone/line, height, obstruction, shapes/order/falloff and duplicate protection. Browser tests compare the preview target list with resolution and execute a legacy circle weapon, confirming one AP/ammo charge and effects on every listed model.

### Batch 18 - Advanced movement and forced movement

- [x] **18.1** Climb, jump, flight and disengage are reusable authored actions evaluated against existing surface/board geometry.
- [x] **18.2** Rules author max distance/ascent/descent, per-inch cost, clearance, landing, hovering, off-board policy and an optional saved mechanic reference.
- [x] **18.3** Engagement/contact restrictions and movement-path interrupts execute. Collision queries use gameplay surfaces and structure solids, excluding decorative rendering meshes.
- [x] **18.4** Push, pull and retreat are bounded by distance, legal landing, collision/fall and stop/eliminate off-board policy.
- [x] **18.5** The Battle UI previews the path, cost and landing on the board. Interrupt state preserves path progress; failed checks either leave the unit in place or apply the authored fall outcome.
- [x] **18.6** Tests cover interiors/low ceilings, platforms/bridges, climb/jump/flight/disengage, circular bases and rotated rectangular contact/collision.

Acceptance evidence: browser tests preview an authored flight path on the existing board, pause it for an interrupt, resume it, and reject illegal movement. Geometry/runtime tests cover legal roof/bridge landings, ascent/descent/range, clearance, collision, engagement, off-board and fall outcomes.

## Integration decisions and migrations

- A battle captures the complete validated milestone configuration and frozen game-system snapshot at start. Authoring revisions affect future battles only.
- Invalid previews and canceled actions spend nothing. Authored actions reserve combined AP/unit/shared costs before an interrupt and either commit once on completion or refund on cancellation. Area attacks pay once per attack, never once per target.
- Optional milestone state on old saves migrates to deterministic defaults. A missing `forcedMovement` collection becomes an empty list. Existing legacy action/ammunition fields remain authoritative when no authored replacement is present.
- Existing template actions use authored eligibility, status and morale restrictions, while their established AP rules remain authoritative. This avoids quoting the template's AP twice.
- Legacy area weapons resolve atomically through the original attack control. Fully authored per-target area actions also expose a persisted pending target index for manual step-by-step resolution.
- Movement preview currently evaluates a straight point-to-point path with sampled collision/clearance checks. It does not promise route finding or arbitrary curved waypoints.

## Defects found and corrected during full regression

- End-turn milestone reconciliation originally overwrote legacy round recovery/AP grants. Reordering reconcile before boundary advancement preserves both legacy and authored recoveries.
- Template availability originally quoted the authored template AP in addition to the legacy action's configured AP. Template routes now use the legacy cost once while still enforcing authored legality/status/morale.
- Circle area range originally measured the template center to its own aim point. It now measures actor to aim.
- Legacy circle/cone/line weapon definitions initially previewed but were rejected by the old single-target attack branch. They now preview and resolve through the existing ranged-attack control with one shared roll/cost and deterministic target list.
- Movement check definitions now carry a stable mechanic reference; invalid references fail configuration preflight.
- The independent final checklist audit found four completion gaps after the first green regression: incomplete forced-movement enum validation, no explicit legal-action enumeration API, sequence damage/penetration still using global battle values, and no visible full resource ledger. Each gap was corrected and covered by new unit and browser acceptance before the final full run.

## Final verification

All commands were run against the final integrated files on September 9, 2026.

| Check | Result |
| --- | --- |
| TypeScript/Vitest | **43 files, 245 tests passed** |
| Python contracts | **16 tests passed** |
| Production type check/build | **Passed**; 2,479 modules transformed |
| Complete Playwright regression | **64/64 passed** in 3.3 minutes |
| Batch 11-18 browser acceptance | Included in the complete run: package duplicate/export/import, editing every advanced-rule tab, no-roll support and checked hacking, full resource ledger, equipment use/reload, pending-sequence resume, authored area, interrupted flight, and legacy area weapon |

The production build retains the known nonblocking bundle warning: the main minified JavaScript chunk is about 1.67 MB (454.91 kB gzip), above Vite's 1.2 MB warning threshold.

Real screenshots reviewed at 1440 and compact desktop widths:

- `verification/batch11-18-authoring.png`: full-width advanced-rule authoring, tab labels, fields and controls remain readable in the approved terminal theme.
- `verification/batch11-18-live.png`: sequence/morale controls and event details are readable without obscuring the board.
- `verification/batch11-18-compact.png`: the compact Battle panel remains scrollable and the board/camera controls remain accessible.
- `verification/batch11-18-resource-ledger.png`: the complete pool ledger is readable in the live Battle panel alongside balances and legal actions.
- `verification/batch11-18-area-board.png`: the circle template and all listed affected bases align on the original isometric board.
- `verification/batch11-18-movement-board.png`: the advanced movement controls and landing preview remain legible alongside the board.
- `verification/batch11-18-legacy-area-board.png`: the original ranged-attack control displays the weapon template and highlighted targets.

The two historical polish snapshots showed only a small deterministic GPU bloom/intensity delta around structures; layout, content, geometry and theme matched on direct comparison. The stored reference images were not rewritten. `e2e/polish.spec.ts` uses a 2.5% pixel-difference ceiling to tolerate that renderer variance; both 1024 and 1440 cases pass.

## Supported boundary and readiness for Batch 19

Batches 11-18 are complete within the approved finite structured-operation scope. The system supports manual authoring and execution for the operations listed above and preserves complete pending state. It does not yet propagate linked terrain/environment state, create scenario/reserve workflows, or add the later objective/scoring, broad UX, packaging/performance and final Phase 2 acceptance work in Batches 19-24.

The runtime is ready for Batch 19 to consume stable action/effect/status/resource/interrupt contracts. Batch 19 should begin only under its separate authorization and must add terrain linkage/state propagation rather than representing those links as prose.

## Resume instructions

1. Read `PHASE2-COMPLETION-PROPOSAL.md`, this record and the Batch 10 review before changing the battle pipeline.
2. Restore `verification/milestone-11-18-checkpoint.zip` only if the live milestone files are lost; verify hashes against `verification/milestone-11-18-checkpoint-manifest.txt` first.
3. Re-run `npm.cmd test -- --run`, `python -m unittest discover -s simulation -p "test_*.py" -v`, `npm.cmd run build`, and `npm.cmd run test:e2e` after any integration change.
4. Preserve the existing board/editor and the frozen battle-package rule. Start Batch 19 from the stable effect/action contracts; do not fold it retroactively into this completed milestone.





