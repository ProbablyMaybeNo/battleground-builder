# Phase 2 supported operations

Current qualification (September 13, 2026): Phase 2 acceptance is reopened. See [COMPLETION-BATCHES.md](COMPLETION-BATCHES.md) and [BATCH25-REVIEW.md](BATCH25-REVIEW.md). The original matrix below is an implementation target and historical claim, not certification of all listed operations. Unconnected environment/scenario settings, reserves, scoring/victory and portable bundle recovery remain assigned to Batches 26–29; Batch 30 verifies the complete supported matrix.

## Batch 25 objective interaction contract

- Capture, hold and contest each dispatch their named operation. Portable pickup/carry/deliver kinds expose pickup and drop, plus delivery when a destination marker is authored.
- Pickup measures base-to-marker reach at the source, or base-to-point reach at the saved drop position. Delivery measures reach at the destination, including vertical separation from ground-level markers. `interactionRange` is in inches; zero means contact. Existing circle/rotated-rectangle geometry is reused.
- Only the carrier can drop or deliver. Drop stores its current world position without moving the source board marker; old saves without that optional position retain source-marker behavior. Carrier position while moving remains the unit's position.
- A delivered objective cannot be delivered/picked up again. Portable objectives with a destination score on delivery, not pickup; those without a destination award their interaction score at most once. Drop/contest do not award interaction points. Non-interaction scoring is deferred to Batch 28 and does not falsely add points to the legacy score total.
- Battle/turn/activation and pending-choice guards apply. Configured objective checks are explicitly unavailable until Batch 28, rather than silently bypassed. These controls retain the prior cost-free interaction policy; authored payment/status/morale and boundary-scoring integration belongs to Batch 28.
- The existing stationary centre-in-zone contest policy remains. Carrier casualty/forced-movement lifecycle policies, board overlays for carried/dropped objectives and full scoring/victory combinations remain Batch 28 work.

## Original matrix — subject to the qualifications above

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
