# Live acceptance readiness audit — September 14, 2026

**Ready to schedule the visible acceptance campaign; not an application acceptance result. Wait for the user's instruction to begin.**

## Repository reconciliation

Initial checkout: Testing at 9c73944, clean. Build contained three unpublished descendant commits, ending at 63371e5. Fresh remote inspection found no additional branches or divergent remote commits. Main was fast-forwarded to Build; Testing and UI/UX were advanced to the same history, and all four branches were pushed atomically. The clean detached UI review worktree was also advanced to that version.

One old Testing stash was reviewed. Its UI source and test work had already landed in 53f6fbb and subsequently been improved; its other changes were historical generated evidence. The entire original stash, including its untracked-files parent, was preserved under local tag `archive/testing-workspace-2026-09-12` before removing the stash entry. It was not reapplied over newer code and no backup objects were deleted. This archive tag is local; the four development branches are the synchronized remote targets.

Readiness tooling and this audit are a subsequent test-only commit propagated to the same four branches. No application implementation changes are introduced by this audit.

## Current test system

| Layer | Verified during this audit | Suitability for the requested run |
| --- | --- | --- |
| Production build | TypeScript and Vite build pass on integrated 63371e5 | Suitable baseline for the local production preview |
| Domain/unit tests | 425 passed in 55 files | Useful regression signal; not manual UX coverage |
| Python simulation tests | 16 passed | Resolver/contracts signal; not browser acceptance |
| Application Playwright | 133 tests listed in 58 files; not executed in this preparation turn | Broad editor, runtime, Phase 3 and regression coverage |
| Independent QA | 25 registered missions across 13 feature groups | Explicit missions and outcome reporting, but narrower than the finished app |
| Historical release evidence | Phase 3 reports and performance/restart evidence inspected | Prior evidence only; not a substitute for this requested campaign |

The existing mission framework correctly records provenance and missing results. It supports smoke/core/full tiers, error capture, persistent reports and retest history. It remains useful for fast regression runs.

## Gaps found

1. Both Playwright configurations default to headless Chrome. The exploratory driver is explicitly headless too. Headed mode alone does not make rapid scripts easy to follow.
2. Standard QA captures final/failure screenshots and retains traces on failure. It does not guarantee before/after evidence for every interaction or diagnostic review on every passed mission.
3. The 25-mission registry concentrates on the editor, basic deployment and battle persistence. It does not provide equivalent mission-led coverage for the full library, advanced package authoring, automation, simulation batches, replay or controlled experiments.
4. Standard Markdown reporting gives detailed failure evidence but limited successful-interaction observations. Requested statuses are PASSED/FAILED/BLOCKED rather than the legacy PASS/FAIL/SKIPPED vocabulary.
5. The old `testing/TEST_PLAN.md` still says DRAFT/no missions implemented despite the existing executable suite. It is historical, not the authority for this campaign.
6. A reused server and shared checkout can invalidate provenance. A dedicated server/profile and checks for source changes are necessary. Existing application E2E tests also write generated files into tracked verification paths.
7. Existing suite success cannot establish every visible control has been exercised. A per-panel inventory and a live discovery/retest queue are needed.

## Preparation completed

- Added `testing/live/missions.json`: 82 initial missions in 17 feature batches, each with prerequisites and three explicit checks (246 total). Covers navigation, board/files, terrain, interiors, objects/history, library, mechanics, deployment, combat, spatial rules, game packages, objectives/reserves, automated players, batches, replay/experiments, reference journeys and responsive/accessibility/recovery sweeps.
- Added `testing/live/session.mjs`: visible Chrome, isolated persistent profile, paced operation, browser cursor indicator, per-interaction screenshots and accessible states, diagnostics, downloads, retained trace/video, incremental batched Markdown/JSON reports and append-only events. New discoveries can be added without renumbering existing missions.
- Added guardrails against false passes: checklist and screenshot requirements, per-interaction observations, diagnostic review, immutable completed attempts, and blocking when source changes.
- Added harness-only tests and an operator protocol in `testing/live/README.md`. This does not alter or replace the existing regression suites.

Verification of the preparation: all nine harness tests passed. A real headed-Chrome calibration on an explicitly labelled synthetic page passed navigation, pointer/click and text-entry checks, captured six before/after PNGs, and finalized video and trace. The clicked-state screenshot was visually reviewed and showed the yellow test cursor and interaction caption. No Battleground Builder page was opened by that calibration. Its local evidence is `test-results/live/2026-09-15T05-22-47-403Z/` (UTC timestamp; September 14 local time).

## Execution boundaries

The full visible application run is intentionally not started. No new application mission is marked PASSED. Start only after the user says begin, using the final synchronized commit and dedicated production preview on port 5231. Announce missions, capture every meaningful interaction, inspect rendered screenshots, record observations and statuses, and reconcile discovered controls at each batch boundary.

No essential product choice is missing. The default is Chrome with a visible test cursor, one mission at a time, at a followable pace. The user may request slower pacing. The campaign is extensive and may span sessions; no fixed duration is promised. Fault injection, physical reboot and browser-crash recovery have explicit limitations and cannot be silently substituted by reload or simulated source inspection. Unexpected failures should remain FAILED/BLOCKED with evidence; application repair is separate from this acceptance pass.
