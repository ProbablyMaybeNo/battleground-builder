# Batch 32 review - Headless execution and durable run records

Status: implemented as part of the user-authorized continuous Batches 31-33 job. Final verification is recorded in [the combined review](BATCH31-33-REVIEW.md).

## Architecture decision (32.1)

The TypeScript battle engine remains the single rules implementation. A browser module worker executes `stepAutomatedPlayer` and `executeBattleAction`; its numeric checks call the existing local Python bridge. React, Zustand editor state and Three.js are not imported into the worker. The proposed Python service boundary is retained for numeric resolution; the battle rules are not ported into a second Python implementation.

Workers are headless with respect to rendering, not operating-system daemons: the browser must remain open to execute. Closing it releases the coordination lock and stops workers. Saved runs resume explicitly after reopening the same origin and build.

## Implemented jobs

- 32.2: isolated complete battles, using the same commands, rule validation, events and final states as interactive play.
- 32.3: stable run IDs, immutable initial snapshots, complete command/decision journals, frozen system/scenario/policy versions, seed/check indices and engine source fingerprint. The fingerprint includes simulation, domain, bridge, Python sources and the dependency lockfile. Original system capture timestamps are preserved across batches.
- 32.4: action/round/candidate and processing-time budgets, explicit cancellation/failure/capped/stalled/unsupported states, action-boundary resume, and a stalled-worker watchdog. No failed or capped run is counted as a victory.
- 32.5: interactive-command parity, cross-worker repeatability, real Python failure/retry, interrupted writes, abrupt page restart and editor interaction verified by the combined tests.

## Storage contract

IndexedDB stores manifests, run records and decision journals in separate stores. Every record is checksummed. A checkpoint and its new decision commit in one transaction. A compare-and-swap revision check, immutable-initial comparison and step validation reject stale writers; duplicate journal IDs abort the entire write. Progress is emitted only after commit. A navigator lock permits one batch scheduler per origin across tabs. Batches use at most four workers; a stopped or failed action retains its last committed checkpoint. Retrying repeats the same seed/check index, so a check returned before a crash is not double-applied.

A run record is limited to 50 MB. Browser quota or storage failures retain the last successful write. Older engine builds and corrupt records are not silently resumed. Raw checksummed batch archives can be exported, including records whose engine version is incompatible. Archive import/migration and replay navigation are not implemented here.

Files: `simulationRuns.ts`, `runStorage.ts`, `runWorker.ts`, `runScheduler.ts`, `SimulationRunsPanel.tsx`, `Panels.tsx`, `vite.config.ts` and regression tests. No dependencies were added.
