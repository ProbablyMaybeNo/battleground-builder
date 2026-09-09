# Batch 9 — custom resource costs

Authorized continuation after Batch 8. Implement optional costs paid from existing live unit stats alongside AP, using the original board.

- Per-action costs for movement, ranged/melee, hacking, terrain interaction, capture, demolish and reactions.
- Multiple stat currencies; nonnegative integer costs up to 1000, unique stat per action; health cannot be a currency.
- Only actual live values are spendable, respecting zero and declared stat minimum. Equipment bonuses do not add currency. No automatic refill.
- Legal attempts spend even on failed dice; invalid attempts do not mutate. Reaction costs separate from ranged and AP; pass costs none.
- Wide authoring dialog and live resource readouts, clear affordability and exact save/resume.
- Engine agent plus independent acceptance agent; parent integrates UI and verifies browser behavior.

Checkpoint after this batch. Regeneration, team pools and broader UX refinement remain future work.
