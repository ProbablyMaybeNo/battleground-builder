# Batch 26 — Scenario initialization, reserves and reset

Status: **IMPLEMENTED AND VERIFIED; READY FOR REVIEW** (September 13, 2026). Built on `Build` from `c740452`. The user authorized continuation after Batch 25. Phase 2 remains open: **Batches 27–30 remain**. Batch 27 and Phase 3 implementation have not started.

## Jobs completed

| Job | Result |
| --- | --- |
| 26.1 Setup validation | Require one deployment rule per selected team, unique deployment order, existing zones, legal deployment counts and full-base placement. Validate reserve membership, ownership, permissions and references. Reject preplaced reserves, missing starting-status units and unsupported alliance/setup-choice fields before starting. Invalid requests leave source state unchanged. |
| 26.2 Starting state | Set authored unit/shared resource balances through the resource engine within its bounds; apply starting statuses through the status engine using frozen definitions. A persisted scenario-start key prevents repeat application. Unit resources and live stats agree. |
| 26.3 Arrival timing | Execute battle-start, round-start and team-turn-start attempts; round 1 receives its start boundary. Scheduled reserves cannot be manually deployed early. Manual reserves remain off board until the owner deploys them. Boundary keys survive import/reload. |
| 26.4 Legal entry | Share turn/availability and placement errors between controls and runtime. Check permitted zones, capacity, the entire circular/rotated rectangular base, board geometry, supporting surfaces, elevation and collisions through existing geometry code. Select another zone, enter XYZ coordinates or click the existing board for a ghost preview, then confirm. |
| 26.5 Blocked policies | Remain-reserve can retry on a later matching boundary; choose-entry becomes a manual decision; eliminate removes the reserve from availability and updates health, AP, eliminated IDs and injury state. An alternate automatic entry is tried before eliminating. |
| 26.6 Complete reset | Capture the original setup, rules and seed before passive equipment and scenario effects. Reset rebuilds the battle through the normal start path, restoring dice progress, turns, grants, resources, statuses, equipment, reserves, objectives, terrain and logs and clearing pending choices. Works while paused or finished and does not require a living actor. |
| 26.7 Verification | Forty-one new runtime regressions, three new browser cases, relevant existing browser regression, TypeScript/Vite build and Python contract suite. Review evidence and execution queue updated. |

## Systems and files

- `src/simulation/scenarioRuntime.ts`: scenario validation/readiness, starting resources/statuses, reserve eligibility and placement, automatic boundary attempts, blocked policies and reset orchestration.
- `src/simulation/phase2Completion.ts`: additive reset snapshot and reserve-availability persistence, reference/state validation and scenario helper delegation. Default scenarios use unrestricted board deployment instead of assuming the first marker is every team's deployment zone.
- `src/simulation/battleRuntime.ts`, `battleRuntimeTypes.ts`, `battleRuntimeValidation.ts`: initialization and turn-boundary integration, optional reserve position/actor-free reset actions, current AP grants, and reserve-aware activation/initiative validation. Off-board reserves no longer stall rounds; reserve-only teams receive an entry turn. Mid-round initiative arrivals join the end of the frozen queue without reordering completed units. A completed squad must wait until the next round to deploy its reserve.
- `src/state/combat.ts`, `src/scene/DeploymentLayer.tsx`: transient preview state in the existing Zustand combat store and ray/ghost integration on the existing Three.js board.
- `src/ui/ReserveControls.tsx`, `Phase2BattleControls.tsx`, `CombatPanel.tsx`: reserve/zone selection, shared legality explanations, preview/confirm and automatic entry, reset eligibility, and actor-free access to scenario controls. No unrelated CSS or visual redesign.
- `src/simulation/scenarioRuntime.test.ts`, `phase2Completion.test.ts`, `e2e/batch26.spec.ts`: regression coverage. The old reserve test now advances to the owning team's turn rather than deploying an opponent's reserve.

## Verification

| Check | Result |
| --- | --- |
| Before changes | `Build`, clean working tree; **263 TypeScript tests passed** |
| Final TypeScript suite | **304 passed in 46 files**, including 41 new scenario tests |
| Production build | **Passed** (`tsc --noEmit && vite build`); existing bundle-size warning remains, 1,715.19 kB minified / 467.91 kB gzip |
| Python contracts | **16 passed** (`python -m unittest discover -s simulation -p 'test_*.py'`) |
| Live browser startup | Meaningful board and controls rendered; no Vite overlay, browser errors or console errors. Existing `THREE.Clock` deprecation warning remains. |
| New browser cases | **3 passed**: full reserve/alternate-zone/board-pick/save/reload/paused-reset workflow at 1440 and 1024; blocked elimination and reset of a finished battle |
| Relevant browser regression | **19 passed**, including new cases, Batch 25 objectives, advanced authoring/play, team/squad/initiative turns and Phase 2 reference/performance acceptance |
| Diff check | Passed |

After the final legacy-save compatibility adjustment, the three Batch 26 browser cases were rerun and passed. The first targeted browser run passed 4/5 cases; its compact-width canvas click landed beneath the battle panel and timed out. The test now clicks the exposed canvas without bypassing hit-testing; both widths pass. No application errors were reported by the completed reserve workflows.

Browser command: `npx.cmd playwright test e2e/batch26.spec.ts e2e/batch25.spec.ts e2e/phase2-acceptance.spec.ts e2e/batch4.spec.ts e2e/batch11-18-complete.spec.ts e2e/batch11-18.spec.ts e2e/batch5.spec.ts e2e/batch7.spec.ts --reporter=line --output=test-results/batch26-final`, with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:5214`. The final run used a temporary HEAD archive overlaid with this batch's changes, with a dedicated server. Existing screenshots were not accepted as new baselines.

Visual evidence: `verification/batch26-reserve-preview-1440.png` and `verification/batch26-reserve-preview-1024.png`. Both were inspected for readable controls, visible entry preview and usable panel scrolling. This is targeted workflow verification, not full application visual acceptance. The audit's inherited full-suite 63/69 result (two navigation failures and four screenshot mismatches) remains a separate Batch 30 issue; this batch does not claim to repair that baseline.

## Supported contract and limitations

- Teams remain opposing teams. Deployment order must be unique, but does not override the selected combat initiative mode. Alliances and arbitrary scenario setup-choice fields have no executable contract in the existing runtime and are explicitly rejected; this batch does not introduce an alliance engine or a setup wizard.
- Starting resource keys are shared pool IDs or `unitId:statId`. Values are absolute initial balances, not bonuses. Health is managed by the injury system and is not accepted as a resource key. Starting statuses use the existing stacking/immunity policies.
- Automatic entry deterministically tries the zone center followed by at most 4,096 one-inch grid positions per zone. The blocked policy means **no automatic slot found**, not mathematical proof that no arbitrary fractional position exists. Exact manual XYZ/board preview remains available; the UI explains the automatic-policy consequence before an attempt. Capacity counts living unit centers in the zone. Spatial surface/under-platform legality follows the existing movement engine.
- Arrivals are free scenario operations between activations; they do not consume another model's AP. Team mode grants the arriving unit its current AP budget; activation modes wait for a legal activation. A squad that has already activated cannot gain a second activation via a reserve arrival.
- Existing saves without explicit availability flags retain their legacy manual reserve entry so a past battle-start boundary cannot strand them. New battles persist true/false eligibility and enforce their authored schedule. Existing saves without a complete reset snapshot still load and play; reset is disabled with an explanation. They must be restarted from the original setup to gain complete reset support. Reset creates a new capture timestamp for the equivalent frozen game-system snapshot; gameplay state, definitions, seed and package identity remain equivalent.
- Batches 27–30 still own executable environment/linked-terrain policies, complete scoring/victory and casualty-objective integration, portable bundle UI, and full Phase 2 acceptance. Phase 3 remains gated on that acceptance.

Next review/implementation batch: **27 — executable linked terrain, hazards and environment**. Stop at this batch review boundary.
