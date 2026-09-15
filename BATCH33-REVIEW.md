# Batch 33 review - Repeatable simulation batches

Status: implemented as part of the user-authorized continuous Batches 31-33 job. Final verification is recorded in [the combined review](BATCH31-33-REVIEW.md).

## Implemented jobs

- 33.1: create a named batch from the current battle's frozen initial scenario, rules and configured team policies. Enter 1-100 distinct integer seeds, 1-4 workers, an action delay and a processing-time budget. The number of seeds is the run count. Step and round limits are inherited from automated-player settings. Validation completes before any batch is saved.
- 33.2: immutable manifests and stable per-seed run identities; bounded isolated workers and origin-wide coordination. Aggregates use only committed records and take the newest revision of a run regardless of arrival order.
- 33.3: progress, cancellation, partial results, per-run diagnostics, explicit restart/resume, open a saved result on the board, and export records/journals. Board editing continues when the battle panel is closed. Opening a result is an explicit action; running a batch never replaces the user's live battle or its saved copy.
- 33.4: completed runs are never scheduled again on resume. Cancelled, interrupted and failed runs continue from their last checkpoint. Capped, stalled and unsupported results remain terminal diagnostics; create a new batch after changing the scenario or policy. Storage failure cannot report a result as committed.
- 33.5: tested UI workflows at 1024 and 1440 pixels, seeded equality across one and three workers, saved-state equality with interactive engine commands, abrupt page restart, mixed service failure/capped/completed results, retry accounting and stale-writer/corruption handling.

## Current boundaries

One scenario and one set of per-team policies are frozen per batch. Create separate batches for different authored scenarios; controlled scenario/policy comparisons and metrics belong to Batch 35. Execution is local and requires the browser and Python bridge. Restarts require the same origin and matching engine build. Execution limits use time spent processing actions, including service waits; deliberate pacing delays are excluded. Cancellation waits for the current action, with a watchdog retaining the prior checkpoint if a worker becomes unresponsive.

This batch establishes repeatable execution and basic outcome counts. It does not implement replay controls, statistical significance, balance claims or heatmaps. Those remain Batches 34-35, followed by release acceptance in Batch 36.
