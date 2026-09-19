# BUG-20260918-1827 — D13: Heatmap trace buttons open the replay at action 0

| | |
| --- | --- |
| **Defect** | **D13** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M19-07 (Experiment runs and results), check 3; S6 confirmed** |
| **Severity** | low |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-13A on 2026-09-19 |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 18:27 PDT (2026-09-19 01:27 UTC) |
| **Affected subsystem** | Experiment heatmap trace — `src/ui/ExperimentPanel.tsx:24` |

## OBSERVED FAILURE

The trace button **"Run 30ee1e4b-…:1 · action 2 · height 0"** opened the replay at
**"Action 0 / 84"**. The user has to scrub to the listed action by hand.

## EXPECTED BEHAVIOUR

`PHASE3-QUICKSTART.md:37` says: "Expand a cell's trace to open its source run and seek to
the listed action."

## POSSIBLE CAUSE

**Traced in source; not fix-tested.** The trace button calls `onReplay(p.runId)` without the
step, so `ReplayDialog` opens at action 0.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M19-07-0003-state.yml` | Accessibility snapshot after M19-07 interaction 3 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M19-07-0003-after.png` | M19-07 interaction 3, after the step |
| `screenshots/M19-07-0003-before.png` | M19-07 interaction 3, before the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Suggested direction:** pass the step into `ReplayDialog` as its initial action.
- **Observation (product-decision list):** the trace buttons label runs by raw run id.

## Retest (QA, on the fixing commit)

A trace button labelled "action N" must open the replay at "Action N / total".

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-13A — PASSED. D13 is fixed.**

- On experiment "QA Retest D13" (damage 1 → 2, seeds 1–12, both sides run, 3 completed pairs), the heatmap trace button
  **"Run 98338e9d-…:1 · action 75 · height 0"** opened the replay at **"Action 75 / 84"** — slider value 75, max 84
  (screenshot `retest-2026-09-19/screenshots/M22-13A-0006-after.png`). At `7abdfb7` it opened at "Action 0 / 84".
- Fix: the heatmap passes the step through `onReplay(runId, step)` and `ReplayDialog` accepts `initialStep`.
- **Unchanged, product decision:** trace buttons label runs by raw id.

**Closed by QA.**
