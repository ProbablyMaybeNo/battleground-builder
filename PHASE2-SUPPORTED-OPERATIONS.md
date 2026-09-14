# Phase 2 supported operations

Current qualification: Batches 25-29 and Batch 30 implementation/verification are delivered. See `BATCH28-30-REVIEW.md` for final evidence and limitations. Actual computer restart and Phase 2 user acceptance remain outstanding; Phase 3 has not started.

| System | Implemented behavior | Explicit boundary |
| --- | --- | --- |
| Terrain | Requirements, costs, bounded links, ownership, enable/disable, durability, doors, hazards and support loss | 64 propagation steps; repair needs an authored repair action or positive durability link |
| Environment | Enter/activation/round hazards, damage, status, movement cost, temporary sight/check/movement modifiers | Authored highest/additive overlap; unsupported triggers are rejected |
| Scenario | Frozen references, deployment validation, starting resources/statuses, timed/manual reserves, capacity, entry choices and reset | Two opposing teams; deterministic legal entry search is not tactical route finding |
| Objective lifecycle | Capture, hold, contest, pickup, carry, drop, delivery, casualty drop, carried/dropped board labels | Ground-level marker reach uses existing base geometry; eligible contact controls hold/contest |
| Objective checks | Frozen authored mechanic, manual or seeded dice, pending choice, AP/resource attempt/success payment | Drop is free; unresolved choice blocks unrelated commands |
| Scoring | Interaction, activation, team-turn, round and final boundaries with deduplicated ledger | Capture interaction at most once per team/objective/round; portable scoring once per objective |
| Victory | Flat any/all threshold, elimination, survival, extraction, simultaneous draw, round/no-progress cap, manual finish | Survival requires a finite round cap to become true; reserves count as living; no nested expression tree |
| Persistence | Validated portable board/content/system/scenario/runtime, frozen random/pending state, explicit current/previous recovery | IndexedDB up to 50 MB per record, browser quota applies; quick saves retain the older localStorage format |
| Local launch | PowerShell dependency/build/start/stop, Python bridge, instance-owned process checks and logs | Windows scripts; actual OS restart must be checked separately |
| References | Summed roll-over/team, success-pool/alternating-unit, opposed plus roll-under/initiative | Curated examples demonstrate supported contracts, not game balance |

Imports validate manifests and runtime/configuration correspondence before replacing the open battle. Scores must reconcile with scoring history. A malformed current portable record does not overwrite the previous valid backup during the next save. Storage failures retain the open battle and expose an export/recovery path.

Capture with the legacy button is routed to the configured scenario objective; an unmatched legacy objective is rejected. Health cannot be used as an objective resource cost. No-progress tracks position, health, objective state and scores, rather than every logged action. A zero scenario round limit means unlimited rounds.

The original board editor, Three.js geometry, Zustand stores and shared manual battle engine remain authoritative. Automated players, headless batches, replay and experiment analysis remain Phase 3 work. User acceptance is required before starting Phase 3.
