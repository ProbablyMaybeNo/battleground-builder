# Batch 8 review — post-action reactions

Implemented on the existing Phase 1 board and manual battle system. Ready for review after verification below; do not begin the next batch without continuation approval.

## Behavior
- Optional ranged reactions after a completed attack (surviving target) or committed movement (eligible hostile units at destination).
- Every eligible responder receives one ordered return-fire/pass choice, sorted by team order then setup order. Normal actions and activation changes wait until resolution.
- Configurable allowance of 1–10 per unit per round, independent of AP. Failed reaction rolls consume allowance; passing does not. Allowances reset at round boundaries.
- Existing range, sight, weapon bands, ammunition, dice, armor and effects apply. The UI lists legal reaction weapons.
- Pending choices survive pause, save, reload and resume. Casualties and victory close or advance windows correctly.
- Back to board editor remains above the scrolling panel. Leaving a live battle pauses it and restores the editor board; Resume battle restores the session. Leaving does not automatically write a new saved battle: use Save for persistence across reloads.
- Live panel and board labels now distinguish battle controls from setup. Pending choices scroll into view.

## Scope boundaries
Reactions occur after resolution, never before an action. Movement is checked at its destination only. No reaction chains, arbitrary triggers, automated players or scenario expansion in this batch. Reactions default to off. The broader setup UX redesign remains outstanding.

## Verification
- 158 simulation/unit tests pass, including independent multi-responder, casualty, round-reset, AP, four-turn-mode and malformed-save acceptance tests.
- Production build passes; existing large bundle warning remains.
- Browser acceptance exercises authoring, ordinary-action locks, leaving/resuming, exact paused save/reload and reaction damage/AP preservation. Screenshot reviewed at verification/batch8-reaction.png.
- Broader browser regression result recorded after completion below. Existing visual baseline cases were excluded because board bloom changed after the approved screenshots; no visual snapshots were silently accepted.
- Broader browser regressions: 46/46 passed (including Batch 8).
