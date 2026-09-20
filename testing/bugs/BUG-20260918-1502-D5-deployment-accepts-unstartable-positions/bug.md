# BUG-20260918-1502 — D5: Deployment accepts positions that Start battle then rejects (water, wall clearance)

| | |
| --- | --- |
| **Defect** | **D5** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M14-05 (Rules and play configuration), check 3; widened in M15-08A** |
| **Severity** | medium |
| **Status** | ✅ **RESOLVED** — fixed in `2a7714a`, verified by QA retest M23-02 on 2026-09-19 |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 15:02 PDT (2026-09-18 22:02 UTC) |
| **Affected subsystem** | Deployment vs battle validation — `src/simulation/deployment.ts:286,298` (`previewPlacement`, `placeUnit`), `src/simulation/battleRuntime.ts:289`, `src/simulation/spatialGeometry.ts:94`, `src/simulation/movement.ts:232` (`positionErrors`) |

## OBSERVED FAILURE

**Water.** Units can be deployed **in the river**. The ghost reads "CLICK TO DEPLOY" and
readiness reports **Ready**. With every unit Ready, **Start battle** refused with:

> Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry.

`units[1]` is Alpha Trooper at 15.5, 5.5, in the water. After both river units were moved to
open ground, the same setup **started LIVE BATTLE** (interaction 7).

**Wall clearance (M15-08A).** A 1.4-inch base placed 0.707 in from a building corner is
accepted by deployment, then refused at Start.

**The message:** it names an internal JSON path instead of the unit, and it reports only the
first offender.

## EXPECTED BEHAVIOUR

Deployment and Start battle should agree. A position that deployment accepts as Ready should
either start, or be refused at placement with a readable reason. **Which rule is correct is
a product decision.** QA isn't prescribing whether units may deploy in water.

## POSSIBLE CAUSE

**Traced in source; not fix-tested.**

- **Deployment:** `previewPlacement` and `placeUnit` refuse only off-board positions, solid
  structures, unsupported platform edges and overlaps.
- **Start battle:** it attaches the default spatial config (`battleRuntime.ts:289`). Its water
  profile is `traversable: false` (`spatialGeometry.ts:94`), so `validateBattleSetup` →
  `positionErrors` refuses the setup.
- **Walls:** `positionErrors` adds base radius + 0.06 in of clearance to walls, and deployment
  doesn't.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M14-05-0006-state.yml` | Accessibility snapshot after M14-05 interaction 6 |
| `M14-05-0007-state.yml` | Accessibility snapshot after M14-05 interaction 7 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M14-05-0006-after.png` | M14-05 interaction 6, after the step |
| `screenshots/M14-05-0007-after.png` | M14-05 interaction 7, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Related:** D11 is the same family, a preview/placement check that disagrees with
  `positionErrors`. One shared validator may fix both.
- **Suggested direction:** either validate deployment with the same spatial rules, refusing at
  placement with a readable, unit-named message, or accept such positions at start. Either way,
  the Start refusal should name the unit(s), not `$.units[n]`.
- M14-03/M14-03A's own check expected water deployment to succeed. If water becomes
  non-deployable, QA will update those checks from the new behaviour. It will not score the
  change as a regression.

## Retest (QA, on the fixing commit)

Deploy one unit in water and one within base radius + 0.06 in of a wall corner. Each must
either be refused at placement with a unit-named reason, or the battle must start. No setup
reported Ready may be refused at Start.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-05A — checks 1 and 2 FAILED, check 3 PASSED. D5 is partially fixed.**

- **Still accepted at placement:** a unit hovered over water (31.5, 23.5) shows "CLICK TO DEPLOY" and the click places it
  ("Unit placed."); the same holds for a 1.3 in base at 28.5, 17.5 — 0.707 in from the Operations corner, inside the
  base + 0.06 in clearance. So neither position is refused at placement, and neither battle starts with the unit there.
- **What did improve:** Deployment readiness now reports **"2 to check"** and names the units —
  "Alpha Leader: The model base overlaps blocked geometry.", "Alpha Scout: …" — and Start battle refuses with the same
  unit-named text instead of `$.units[1].position` (screenshot `retest-2026-09-19/screenshots/M22-05A-0014-after.png`).
  Control: moving both units to open ground turns readiness to **Ready** and Start opens LIVE BATTLE. **No setup reported
  as Ready is refused at Start any more**, which was the core contradiction.
- **Source:** `placeUnit` (`deployment.ts:306`) only refuses `positionErrors` matching `/inside|surface/`, so
  "overlaps blocked geometry" passes placement; `deploymentReadiness` adds the per-unit issue instead.
- **Decision needed from Ross:** if readiness-time flagging is accepted instead of placement-time refusal, D5 can be
  closed as a product decision. As written, the retest criterion ("refused at placement with a unit-named reason, or the
  battle starts") is not met.

---

## Retest round 2 — 2026-09-19, against `2a7714a`

Retested on `2a7714a` ("fix: close D3 D5 D8 and status regression") in the frozen worktree `Battleground-builder-retest-2a7714a`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-2a7714a.md`. Evidence: `retest2-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest2/report.json`.

**Mission M23-02 — PASSED. D5 is fixed.**

- **Water is refused at placement.** Hovering Alpha Leader over the 2 × 2 water feature at 31.5, 23.5 showed the ghost
  **"Alpha Leader · The model base overlaps blocked geometry."** instead of "CLICK TO DEPLOY"; the click placed nothing
  (roster stayed "Alpha Leader · Reserve", Deploy · 0/8) and the status bar carried the same reason
  (`retest2-2026-09-19/screenshots/M23-02-0005-after.png`).
- **Wall clearance behaves the same.** Alpha Scout with a 1.4 in base (radius 0.7 + 0.06 > the 0.707 in corner distance —
  the original D5 geometry) was refused at 28.5, 17.5 beside the Operations corner, again with the unit named on the ghost.
- **A legal setup still starts:** all 8 units on open ground gave "Deployment readiness · Ready" with no items, and Start
  battle opened LIVE BATTLE with no refusal.
- Fix: `previewPlacementChecked` now runs `positionErrors` and returns the error (`deployment.ts:282`).
- **Campaign record:** M14-03/M14-03A expected water deployment to succeed. That expectation is superseded by this fix,
  not a regression; QA will update those checks if they are re-run.

**Closed by QA.**
