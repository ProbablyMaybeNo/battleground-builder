# Batch 34 review — Explained replay

Jobs 34.1–34.5 implemented and verified. User authorized continuous execution through Batch 36. Final user release acceptance remains pending.

Replay now records each committed action's structural state changes, all numeric check responses and policy explanation. Checkpoint, decision journal and replay frame are committed atomically. SHA-256 envelopes and chained state/metadata hashes detect missing, reordered or corrupted records. Pause/resume control state is excluded from gameplay hashes; JSON-optional fields survive export/import.

The isolated replay dialog provides stepping, round selection, seek, play/pause/speed, the original Three.js board and unit geometry, interior floor selection, movement/target/casualty overlays and objective ownership. Costs, cover, modifiers, effects and recorded checks remain inspectable without a resolver call or mutation of live stores. Eight cached states bound reconstruction memory. Compatible recorded versions remain readable when their engine is too old to execute.

Affected systems: src/simulation/runReplay.ts, simulationRuns.ts, runStorage.ts, runWorker.ts; src/ui/ReplayDialog.tsx and SimulationRunsPanel.tsx; replay unit tests and e2e/batch34-36.spec.ts. Existing checkpoint tests now provide the atomic replay frame.

Validation: state equivalence, backwards/random seek, unsafe patches, missing/reordered/corrupt frames, final-state mismatch, cancellation, JSON round trip; complete real-Python reference command/replay parity; browser navigation and source isolation at 1024/1440. A 1,000-event synthetic replay validated in 985 ms; seek p95 85 ms; measured extra heap about 63.3 MiB. See BATCH36-REVIEW.md for commands and complete release results.

Limits: historical runs without recorded frames cannot be reconstructed; they remain exportable. Large-log measurements use a disclosed synthetic workload. This is recorded playback, not a new simulation of old engine code.
