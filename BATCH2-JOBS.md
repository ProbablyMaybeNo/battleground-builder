# Batch 2 — Dice and rule authoring jobs

Status: all four jobs implemented, verified and approved by the user. Batch 3 authorized. See BATCH2-REVIEW.md for acceptance evidence and boundaries.

1. Resolution engine: configurable numeric faces, bounded rerolls/explosions, keep/drop, pool cancellation, critical classification, deterministic audit and backward-compatible legacy checks.
2. Rule sandbox: ordered triggers/conditions, actor/target state effects, costs, stacking and duration/expiry, with explicit limits and explained outcomes. Sandbox changes must not mutate live deployments or the board.
3. Authoring UI: progressive editing controls, saved examples, formula/effect explanations and reference distribution checks.
4. Integration/verification: weapon-captured rule preservation, saved-run repeat, legacy compatibility, hand-calculated reference cases, browser workflows and board regressions.

Rules use supported structured operations, not executable prose. Timing is explicit: dice effects, comparison/classification, then ordered outcome rules. No reactive recursion is supported in this batch. Explosions/rerolls have hard limits that fail with a diagnostic rather than silently truncate. Distribution checks are the dice sandbox, not Phase 3 automated battles.

Batch 3 movement/visibility and Batch 4 battle execution remain separate. This batch produces verified reusable checks and sandbox outcomes, not a playable combat loop.
