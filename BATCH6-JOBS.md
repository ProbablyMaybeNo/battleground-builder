# Batch 6 — Action economy

Authorized after Batch 5 and the compact panel review. This bounded part of Phase 3.0 adds per-unit allowances and configurable action costs to the existing manual battle pipeline.

- Fixed allowance or named live unit stat plus equipment bonuses, rounded down and clamped to 0–1000 AP. Refresh on the owning team turn or explicit activation; current grants remain frozen when stats change. Zero-AP models may activate and end normally.
- Separate integer costs (1–1000 AP) for movement, ranged/melee attacks, hacking, terrain interaction, objective capture and terrain damage. Missing settings preserve one-AP legacy actions.
- Refuse unaffordable actions before dice resolution. Legal failed checks still spend their cost. Illegal actions spend nothing. Preserve exact mid-activation save/resume and validate malformed settings/saves.
- A separate action-economy editing window and compact overview, visible cost badges, current granted allowance and affordability feedback. Reuse the existing board and movement validation.
- Lower-cost agents own engine implementation and independent acceptance tests. Parent owns UI, spatial integration, browser checks and final review.

Review checkpoint after this batch. Initiative-stat ordering, reactions, arbitrary additional resource currencies, scenarios, automation and analytics are later batches.
