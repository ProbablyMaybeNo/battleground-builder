# Batch 3 — Spatial gameplay

Status: all four jobs implemented, verified and approved by the user. Batch 4 authorized. See BATCH3-REVIEW.md for evidence and boundaries.

1. Geometry and terrain: derive gameplay surfaces, walls, apertures and terrain volumes from the existing board. Validate optional saved spatial settings, terrain states and explicit access links.
2. Movement: legal full-base paths, distance policies, budgets, terrain costs, collisions, doorway clearance and explicit vertical transitions. Preview before commit, with bounded search diagnostics.
3. Visibility: 3D range, center/base and silhouette conventions, obstruction/cover, apertures, floors, woods and explainable sight rays.
4. Integration: existing-board controls and overlays, terrain interactions, durable spatial setup snapshots and browser acceptance.

The original Phase 1 scene and structures remain authoritative. No second board builder. A visual road crossing water becomes a bridge only through an explicit traversable-surface setting. Overlapping woods do not multiply default penalties.

Acceptance includes an open doorway path, closed/solid wall blocking, explicit floor/platform links, terrain and cover changes after opening/destruction, saved-state round trips and editor regressions.

Batch 4 owns turns, combat resolution, automatic damage and victory. Dangerous terrain is reported during movement here; complete action/damage execution follows in Batch 4. Phase 3 automated simulations have not started.
