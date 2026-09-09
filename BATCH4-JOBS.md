# Batch 4 — First playable battle

Status: all four jobs implemented and verified; accepted by the user before starting Batch 5. See BATCH4-REVIEW.md for the walkthrough, verification and known dense-board performance limitation. Phase 3 remains out of scope.

1. Battle runtime: whole-team turns, seeded initiative, action budgets, legal movement, ranged/melee combat, armor/penetration, damage, elimination, terrain interaction, hacking and objective victory. Validate each action atomically and log its outcome.
2. Dice integration: execute saved mechanics/stat bindings through the existing engine, including ordered outcomes and explicitly logged manual rolls. Preserve deterministic checks and legacy compatibility.
3. Battle controls: configure rules on a deployed setup, control both sides, inspect action/roll explanations, pause, save/export/import and resume. Keep the approved terminal interface and original board scene.
4. Parent integration and acceptance: prevent deployment/spatial controls bypassing action costs; provide a playable example; complete a battle and save/reload/resume through the browser; run Phase 1 regressions.

Three bounded lower-cost agents own runtime, resolution and UI. Parent owns integration, independent acceptance, review and documentation. Phase 2 completion requires the approved 2.4 acceptance gate; implemented files alone do not satisfy it.
