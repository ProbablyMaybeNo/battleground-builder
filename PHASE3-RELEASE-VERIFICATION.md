# Phase 3 release verification plan

Starting commit: fec66d9, Build. User authorized Batches 34-36 continuously, followed by a complete browser user-experience pass. Do not mark acceptance complete until evidence is recorded.

## Architecture decisions

Replay records versioned structural state patches and all numeric check responses at each committed action. State patches, command journal and latest checkpoint share one transaction. Playback applies recorded patches, never calls the rules engine/resolver, and verifies a hash chain. A bounded cache supports deterministic seeks. Old archives remain preserved; missing replay data is an explicit error, never reconstructed by guessing dice.

Replay reuses the original board meshes, unit tokens and spatial wall geometry in an isolated read-only modal. Heatmaps use a top-down SVG of the saved board footprints and markers, with elevation filtering and source-run links. Neither writes to the board/combat stores. Experiments freeze one source scenario/policy and a declared rule, unit-stat or weapon variation, using identical seed sets. Only paired completed runs enter comparisons; draws remain included. Exclusions and denominators are always visible.

## Performance budgets established before measurement

- Ordinary editor input response p95 <= 150 ms; stress board input p95 <= 250 ms on this workstation.
- Six small seeded runs complete within 120 seconds; sustained combined throughput >= 0.5 committed actions/second with at most four workers.
- Load and validate a 1,000-action replay within 5 seconds; warm seek p95 <= 200 ms.
- Analysis of 100 small completed observations within 2 seconds.
- Additional browser JS heap for 1,000 small replay frames <= 128 MB; no unbounded per-seek cache growth.
- Bound batch creation/import/export to 50 MB and individual saved checkpoints to 50 MB. Browser quota failures must preserve the previous committed record.

## Verification order

Baseline build, TypeScript and Python suites; focused domain/storage/interaction coverage during implementation; production build and all application/independent QA suites with sources frozen; performance campaign; complete hands-on browser designer journey after Batch 36 implementation. Record actual coverage separately from automated tests. Reuse Phase 2's existing physical Windows restart evidence without claiming a new physical reboot.
