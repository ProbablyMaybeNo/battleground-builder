# Batch 5 — Configurable activations (Phase 3.0, first section)

Authorized by the user's request to continue after the Phase 2 review. Phase 2 functional delivery is accepted; existing dense-board performance remains a documented follow-up. This batch does not claim the whole of Phase 3.0 complete.

1. Engine: retain whole-team turns; add alternating unit and squad activations. Choose an eligible model explicitly, lock the active group, spend its action budgets, end the activation, and alternate eligible teams. Exhausted teams are skipped. A round ends only after every surviving model has activated. Unassigned models activate individually in squad mode.
2. Persistence and legality: capture active and completed model IDs in saves, validate them, support elimination mid-activation, preserve deterministic ordering, and keep old whole-team saves working. Status duration advances once after a team completes its full set of activations in a round. Objective capture remains limited to once per activation in the new modes.
3. UI: configure turn mode, show who may activate and who has finished, provide Activate and End activation controls, and expose each mode in the existing demonstration. Keep the existing board and authoring-window design.
4. Parent integration and acceptance: enforce the same activation rule for board movement previews and commands; test unequal forces, squads, status expiry, save/resume, legacy behavior, real-browser controls and Phase 1 regressions.

Three lower-cost agents contributed engine, UI and independent acceptance tests. Parent owns state integration, final corrections, review and evidence. Review this batch before starting reactions, initiative-stat sequences, expanded scenarios, automation or analytics.
