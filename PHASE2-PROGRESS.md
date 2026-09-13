# Phase 2 progress

## Current status — September 13, 2026

Phase 2 acceptance is **reopened**, following [the build audit](BUILD-ROADMAP-AUDIT-2026-09-13.md). The current job list is [COMPLETION-BATCHES.md](COMPLETION-BATCHES.md): Batches 25–30 close manual-platform defects, incomplete integration, persistence and acceptance coverage. Batch 25 implements objective carrying/delivery; see [BATCH25-REVIEW.md](BATCH25-REVIEW.md) for verification and remaining work. Phase 3 is blocked pending Phase 2 acceptance.

## Historical progress under the earlier phase split

The entries below describe prior checkpoints. They are not the current Phase 2 acceptance verdict.

Phase 2's approved functional milestones **2.0–2.4 are implemented and verified**, accepted for the Phase 2 functional scope. Phase 3 Batch 5 is now underway. Dense-board performance remains a documented follow-up; see BATCH4-REVIEW.md.

## Current milestone position

| Milestone | Current position |
| --- | --- |
| 2.0 Foundation | Integration proof implemented and verified; local Python runtime required. |
| 2.1 Content and forces | Batch 1 implemented, verified and approved by the user: stats, profiles, factions, teams, weapon definitions, equipment/loadouts, model shapes/facing, squads, roster checks and deployment. |
| 2.2 Dice and rules | Batch 2 implemented and verified: advanced numeric dice, ordered conditions/costs/outcomes, sandbox statuses/expiry, saved repeats and dice distributions. Approved by the user; see BATCH2-REVIEW.md. |
| 2.3 Spatial gameplay | Batch 3 implemented, verified and approved by the user. See BATCH3-REVIEW.md. |
| 2.4 Playable battle | Batch 4 implemented, verified and accepted: turns/actions, combat, terrain, live rule effects, victory and exact battle resume. See BATCH4-REVIEW.md. |

## Existing-board requirement

The Phase 1 board editor, structures and scene are retained. New simulation code consumes its existing domain data. No replacement board builder is being developed.

## 2.0 integration foundation

Implemented and checked:
- Recoverable Phase 1 source archive and representative saved boards.
- Vendored, hash-recorded generic Python resolution, scene, event and experiment modules.
- Existing-board snapshot adapter preserving joined footprints, circular woods/objectives, platform elevation and attached interior openings.
- Local request bridge, versioned check command/result, deterministic seed and engine-hash compatibility check.
- Mechanics lab in the existing app, with saved mechanics and board-bound test records, repeat and export.
- Archived board loading, deterministic result/event/state reproduction, legacy event reading and success-gated check experiment tests.
- Real-browser mechanics save/reload/export and compact desktop review.

The connection proves data preservation and check execution. Full gameplay geometry, action legality and battle-state transitions are still future implementation, not implied by these checks. See SIMULATION-FOUNDATION.md for runtime instructions and boundaries.

## 2.1 content authoring

Implemented by two scoped gpt-5.6-luna agents, integrated and reviewed by the parent:
- Generic custom stats with stable references, unit profiles and saved team quantities.
- Independent instantiated unit values and profile snapshots.
- Library panel with Stats/Units/Teams tabs, validated import/export and local persistence.
- Safe blocking of referenced-profile/stat deletion and draft retention across immediate panel close.
- Browser verification of create/save/reload, stat rename retaining values, team quantities, invalid import preserving prior content, and unchanged editor board.

Final verification: production build passes (existing large-bundle warning remains); 40 TypeScript unit tests and 4 Python contract tests pass. All 23 tests in the full browser suite passed, followed by 2 targeted content tests after autosave refinement (24 distinct browser cases now). Interactive browser checks exercised dice repeat and stat/profile/team authoring. Screenshots at 1024 and 1440 desktop widths were reviewed.

Remaining 2.1 scope includes factions, base shapes/facing, squads and the full milestone acceptance workflow. Equipment/loadouts and unit tags were subsequently implemented below. The current deployment foundation does not complete all of 2.1.

## Next

Implement and verify Batch 5 configurable activations, the first section of Phase 3.0. See BATCH5-JOBS.md. The dated sections below preserve earlier implementation snapshots; the milestone table above is the current status.


## Deployment integration — September 7

Two additional gpt-5.6-luna agents implemented the setup domain/store and panel; the parent connected the existing scene, reviewed and corrected integration issues, and performed browser verification.

Implemented:
- Battle panel selecting multiple saved teams and capturing the current board and exact content profiles.
- Unit bases/silhouettes rendered inside the original R3F canvas. No replacement board or terrain renderer.
- Placement preview with blocked-position feedback, circle-base bounds/collisions and automatic platform elevation. Click deployed units to select them.
- Live stat edits independent of profile snapshots and other instances; return a unit to reserve.
- Saved/exported/imported setup snapshots and explicit resume restoring the original editor board through its existing loader.
- Terrain editing controls and board-edit keyboard shortcuts are isolated during deployment; camera orbit/pan remain available. Return to board editing restores normal controls.
- Setup names retained across panel changes and saved resume.

Verification: 47 unit tests, production build and all 25 browser tests pass. The deployment test was rerun after offsetting the preview label to keep the model visible. Actual-browser checks covered blocked and valid previews, placing and saving a unit on the pre-existing sample board. Browser regression covers two teams, platforms, collision feedback, stat isolation, export, reload/resume and direct scene selection. Screenshots: verification/deployment-iso.png, deployment-top.png, deployment-manual-placed.png.

Current limits are explicit: setup placement on clear ground/platforms only; up to 500 models per setup and 5 MB per portable setup. Interior deployment, gameplay terrain policies, movement/LOS, facing/base shape variants, equipment and combat remain pending. Ground-layer woods/water/roads currently allow placement; this is not yet a game's traversal or visibility rule. Phase 3 remains unstarted.


## Equipment and stat-bound checks — September 7

Two scoped gpt-5.6-luna agents implemented the equipment model/editor and deployment snapshot validation; the parent integrated unit-stat checks and verified the combined workflow.

- Equipment catalog with kinds, point costs, slots, required tags, notes and signed stat bonuses.
- Unit tags, slot capacities and loadout quantities with total cost/bonus previews. Invalid references, tag requirements and capacity overflow are rejected; referenced item deletion is blocked.
- Optional version-1 fields preserve old libraries. Equipment stays separate from base stats and survives independent deployment snapshots; altered snapshot loadouts are rejected.
- Dice checks can bind acting/target unit stats to modifiers, dice count, target numbers or opposed modifiers. Sources include saved profiles and live deployment units. Unsupported combinations produce clear errors.
- Results show fixed modifiers and each stat/equipment contribution. Saved runs retain numeric commands and their source audit; repeating after equipment edits reproduces the original test.
- The Phase 1 board renderer and data remain unchanged.

Verification: 56 TypeScript unit tests and 4 Python contract tests pass; production build passes with the existing bundle-size warning. New browser cases cover equipment authoring, quantities, points, bonuses, save/reload, referenced deletion protection, stat-bound checks and repeat isolation. Compact screenshots were reviewed, and equipment creation/edit/save was exercised interactively. All 27 browser regression tests passed after restarting a stopped development server.

Scope boundary: item kinds and notes are catalog definitions, not automatically executed weapons, armor or status effects. Complete combat actions, conditions, movement, visibility and the remaining Phase 2 acceptance work are still pending. Phase 3 has not begun.


## Reusable variants — September 7

Continued milestone 2.1 with independent template copies and the related 2.2 mechanic variant workflow. Dice mechanic copies use fresh identities, keep stat bindings, and are explicitly saved as a separate rule. Browser testing verifies original and copied modifiers survive reload independently. The current milestone table above records remaining work instead of treating partial deployment or catalog definitions as completed gameplay.


Unit, equipment and team duplication is implemented with fresh IDs and independent nested editable values. Copies retain reusable equipment/profile references; duplicating a team does not also duplicate its unit definitions. Readable copy names are unique within the catalog. Validation: 56 unit tests, production build and 4 targeted browser tests pass. Browser checks cover clone edits, persistence and unchanged board data; verification/duplication-library.png was visually reviewed. The prior full 27-case regression is historical, not rerun for this bounded change.


## Batch 1 — Complete content/force section for review

User approved section-sized agent batches with a review/approval stop between batches. See BATCH1-JOBS.md and BATCH1-REVIEW.md. Three gpt-5.6-luna agents implemented the content contracts, authoring UI and deployment geometry; the parent integrated the battle controls and reviewed/fixed cross-section issues.

Implemented: named factions and skills, configurable circular/rectangular bases and facing, weapon check snapshots/range bands/damage/penetration/ammunition/target dimensions, zero-safe options, independent squad duplication, team budgets/faction diagnostics, exact circle and rotated rectangle placement/collision/platform coverage, visible facing arrows and squad coherency readiness. Old optional-field-free libraries/setups remain supported. Unit stats/facing remain independent from saved profiles and other models.

No replacement board was added. Weapon/skill/status execution, attacks, turns, movement, LOS and terrain actions remain later batch work. This is content authoring and deployment, not a playable combat loop. Batch 2 has not started.

Final evidence: build, 67 unit tests, 4 Python contract tests and all 32 browser tests passed. Interactive import/rotate/save and visual reviews completed. Batch 1 is paused for user approval; Batch 2 has not started. Dense-board stress performance is a documented follow-up: isolated median frame 83.3 ms (~12 FPS), slower than the historical baseline; cause not established. See BATCH1-REVIEW.md.

## Batch 3 — Spatial gameplay ready for review

Three scoped gpt-5.6-luna agents implemented geometry, movement and visibility. Parent integration added existing-board previews and cutaways, terrain controls, explicit floor/platform links, saved spatial state and independent acceptance tests. Door controls received a compact-layout correction after hands-on browser review.

Verification: production build, 105 TypeScript tests, 13 Python tests and the full 36-browser-test suite pass. The affected spatial browser workflow passed again after the final layout change, including 1024px bounds checks. Manual closed-door/open-door movement and normal/compact visual review completed. See BATCH3-REVIEW.md for the walkthrough and exact limitations.

Batch 3 awaits user review. Batch 4 has not started; it owns turn/action spending, combat, automatic damage and victory. Phase 3 remains unstarted.


## Authoring windows refinement — September 8

Library and dice sidebars now browse saved content; New/Edit opens a separate terminal-styled modal. Library records show compact horizontal summaries, and unit/loadout, team/roster, equipment, weapon and dice controls use wider grouped layouts. Library/Dice drawers are 460px and Battle is 480px, capped to the viewport. Successful saves close the editor; invalid saves keep the error inside it. Closed drafts can be reopened within the current panel session. Modal keyboard input is isolated from board commands, Tab stays within the window, and closing restores focus to the opener.

Validation: production build and 124 TypeScript tests pass. The full 40-case browser run passed 38 cases and detected two original-panel screenshot regressions from overbroad catalog styles. Those styles were scoped to the library, and all four original-panel screenshot cases then passed unchanged. Dice/advanced checks and the new modal workflow were rerun; final library/draft/equipment spot checks passed. Existing dense-board performance and bundle-size limitations remain documented in BATCH4-REVIEW.md. Phase 3 has not begun.
