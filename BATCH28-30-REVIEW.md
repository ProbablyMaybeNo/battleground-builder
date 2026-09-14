# Batches 28-30 integration review

The user authorized merging the completed work into main, then continuing Batches 27-30 in one pass. Batch 27 was already committed at 176e128. Testing repairs and Build work were integrated into main at 00ff5c1, retaining the newer main UI baselines; Build was then fast-forwarded to that integration before implementation. No remote push was performed.

## Implemented

Batch 28 adds checked objective interactions, pending manual/seeded resolution, attempt/success AP and resource payment, hold/contest reconciliation, casualty drops and board labels. Scoring reconciles to an explicit deduplicated history across interaction/activation/team-turn/round/final boundaries. Victory supports flat all/any clauses, delivery/extraction, surviving reserves, simultaneous ties, round/no-progress limits and manual finish. Unmatched legacy capture and unsupported repair requests fail explicitly.

Batch 29 connects portable board/content/system/scenario/runtime bundles to import/export and current/previous IndexedDB storage. Manifests and frozen runtime references are preflighted before opening. One transaction protects replacement and backup; corrupt current records do not replace valid backups. Quick saves also retain a previous copy. Visible recovery, 50 MB record limits and production start/stop scripts are provided. Scenario-template export omits live state while preserving authored base rules, including turn mode and action allowances.

Batch 30 supplies three distinct reference battle fixtures and regression evidence. Their manual command stories cover reserves, terrain checks, advanced movement, hazards, interruptions, carriers and legitimate final scoring. Browser integration uses the actual Python resolver and round-trips after every command; the separate interface workflows cover check choice, save/reload/recovery and final outcomes. This is not a claim that every command in the reference stories was mouse-clicked.

The inherited browser tests needed navigation repairs for the merged category views, expert disclosures, editor actions and board settings. Assertions retain domain state, invalid-input, focus, keyboard, console and layout checks. Initiative summary layout and persistent live battle progress received focused fixes. Visual baselines are updated only after viewing the actual images.

## Systems and files

- `objectiveLifecycle.ts`, `objectiveInteractions.ts`, `battleRuntime.ts`, `scenarioRuntime.ts`, runtime types and `phase2Completion.ts`: rules and authoritative state.
- `portableBattleStorage.ts`, `state/combat.ts`, `PortableBattleControls.tsx`, `Phase2BattleControls.tsx`, `CombatPanel.tsx`, `DeploymentLayer.tsx`: durable storage and existing-board interface.
- `referenceBattles.ts`, unit tests and browser suites: regression/reference coverage.
- `InitiativeEditor.tsx`, `BattleProgress.tsx`, `density.css`: specific workflow blockers.
- `vite.config.ts`: separate React/Three/application chunks; this improves cache separation, not total-byte size.
- `Start-Battleground.ps1`, `Stop-Battleground.ps1`, quickstart and supported-operation guide: local operation and recovery.

## Verification record

The integrated baseline passed 346 TypeScript tests and a production build. The initial 106-case inherited browser run passed 58 and failed 48, predominantly stale navigation and old layout expectations. Those failures are not treated as final-product passes. Final verification passed: production build; 382 TypeScript tests across 51 files; 16 Python contract tests; all 111 application browser cases in one clean run; all 25 independent QA cases in one clean run; three production-preview objective/template workflows; and a production server stop/start test preserving and resolving a pending objective exactly once. Logs and screenshots are in `verification/phase2-release-evidence/`. The first-battle fixture is `verification/phase2-first-battle.json`.

Fresh performance measurements met the ordinary/stress targets: both scenes measured 16.7 ms median and 16.8 ms p95 over 120 frames. The 50-unit sustained manual movement check completed 20 moves and preserved exact saved state; the largest observed task was 182 ms against a 200 ms limit. These measurements describe this host/browser session, not a cross-device performance guarantee.

Production launch was also opened independently with agent-browser and visually reviewed. The restart harness initially held inherited child-process pipes open; rerunning with detached output handles completed successfully. This was a test-harness issue. NO_COLOR/FORCE_COLOR messages are runner warnings; final build/browser checks reported no product blockers.

## Boundaries and handoff

Handoff uses explicit drop followed by another eligible model's pickup. Victory expressions are flat all/any, not arbitrary scripts. Survival requires a positive round limit to become true; zero means unlimited. Objective resource costs cannot spend health. Portable data remains subject to disk/browser quota; external export is the backup against clearing site storage.

Server stop/start and page reload do not prove an operating-system restart. Actual machine-restart verification remains a user-side check. Phase 2 acceptance must be obtained before Phase 3 starts; no Phase 3 implementation was started in this pass. Reference scenarios demonstrate execution and reproducibility, not game balance.


## Original requirement reconciliation

| Original jobs | Implementation and evidence | Disposition |
| --- | --- | --- |
| 19.1-19.6 | Scenario terrain engine, authoring controls, support loss, Batch 27 review and terrain/browser regressions | Implemented and verified; unsupported implicit repair is rejected |
| 20.1-20.6 | Named structured scenarios, frozen rules, reserve/deployment validation, original snapshot reset; Batch 26 and template round-trips | Implemented and verified; existing two-opposing-team contract retained |
| 21.1-21.6 | Objective lifecycle, payment/checks, boundary ledger and authoritative victory; objective unit/browser tests and reference playthroughs | Implemented and verified |
| 22.1-22.6 | Merged setup/category views plus focused fixes; accessibility, focus, keyboard, display, motion, density, large-library and editor/browser suites | Implemented and verified |
| 22.7 | Included first-battle portable fixture and five-minute walkthrough; same pending-check fixture as browser acceptance | Delivered |
| 23.1-23.3 | Frozen base/advanced rules, template/runtime bundles, IndexedDB recovery, quota/abort/corruption tests, pending-choice round-trips | Implemented and verified |
| 23.4 | Production start/stop dependency checks, instance identity, real Python bridge | Verified on Windows |
| 23.5 | Recorded ordinary/stress frame samples and sustained 20-move input work; cache-separated build chunks | Measured targets met on this host |
| 23.6 | Import/export/recovery and production stop/start with a pending objective | Server restart verified; actual computer restart still requires user-side verification |
| 24.1-24.3 | This reconciliation; three distinct frozen reference contracts, real-Python manual command stories, supported authoring/import and existing combat/area/reaction/elevation UI matrix | Verified coverage is explicitly split between command integration and interface workflows |
| 24.4-24.6 | Final suites, supported operations, quickstart, fixtures, evidence and source archive/hash manifest | Release evidence provided |
| 24.7 | User acceptance before Phase 3 | Pending; Phase 3 remains unstarted |

## Release snapshot

Implementation commit: `440d38f`. The recoverable source archive is `verification/battleground-phase2-440d38f.zip`; its SHA-256, size, source revision and integrity result are recorded in `verification/phase2-release-manifest.json`. The manifest is outside the archive to avoid self-referential hashes. Extract to a new directory and use the included launch script to restore dependencies and build. No Phase 3 work or remote push is included.
