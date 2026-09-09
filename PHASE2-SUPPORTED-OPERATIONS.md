# Phase 2 supported operations

| Area | Supported behavior | Boundary |
| --- | --- | --- |
| Linked terrain | Terminal hack, door state, ownership, durability, enable/disable and bounded link propagation | 64 link propagation steps per event |
| Environment | Hazard zones, movement cost, damage, status references and time-bound modifiers | Hazard overlap uses authored highest or additive policy |
| Scenario | Versioned board/system reference, deployment limits, starting state, reserves, entry capacity and reset snapshot | Reserve route finding is not automatic; a legal entry zone is selected |
| Objectives | Capture, hold, contest, pickup, carry, drop and deliver state, carriers and one-time scoring keys | Delivery requires an authored delivery marker and carrier eligibility |
| Victory | Objective threshold, elimination, survival, ties and explanations | No-progress/manual end remains an explicit boundary policy |
| Persistence | Portable package/battle bundle, manifest, import preflight, backup restore and deterministic event state | Browser local storage remains subject to browser quota |
| Manual continuity | Manual dice, pending action state, event logs and exact resume | Phase 3 automation/replay/analysis is intentionally excluded |

The existing board editor, 3D geometry, deployment, mechanics and Batches 1–18 runtime remain the source of truth. Phase 2 attaches versioned state to those contracts instead of replacing them.
