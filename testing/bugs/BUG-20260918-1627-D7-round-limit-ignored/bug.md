# BUG-20260918-1627 — D7: Round limit never ends a battle started from the UI

| | |
| --- | --- |
| **Defect** | **D7** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M15-11A (Round limit and points to win), check 1; S2 confirmed** |
| **Severity** | medium |
| **Status** | 🔴 **OPEN** — confirmed by QA, awaiting a fix |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 16:27 PDT (2026-09-18 23:27 UTC) |
| **Affected subsystem** | Battle end conditions — `src/simulation/phase2Completion.ts:258`, `src/simulation/battleRuntime.ts:105-112` (`finish`) |

## OBSERVED FAILURE

With **Round limit 2** (Rules & play read "Round limit: 2" at Start), End turn took the
battle through "ROUND 3 / playing" and on to **"ROUND 8 / QA Squad Team / playing"**. There
was no outcome, and the scores stayed 0 / 0. The earlier run, M15-11, showed the same trail.

## EXPECTED BEHAVIOUR

The Rules & play field is labelled **Round limit**. The runtime's own non-scenario branch
ends the battle once `round > roundLimit` (`battleRuntime.ts:112`).

## POSSIBLE CAUSE

**Traced in source; not fix-tested.**

- Every UI-started battle carries a Phase 2 package, the "Standard manual scenario". It is
  built with **`roundLimit: 0`** (`phase2Completion.ts:258`) instead of the rules' Round limit.
- `finish()` defers to `phase2Victory` whenever `runtime.phase2` exists. Only the
  non-scenario branch reads `rules.roundLimit`.
- So the Round limit field, including its default of 6, has no effect.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M15-11A-0002-state.yml` | Accessibility snapshot after M15-11A interaction 2 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M15-11A-0002-after.png` | M15-11A interaction 2, after the step |
| `screenshots/M15-11A-0002-before.png` | M15-11A interaction 2, before the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- Points to win **does** end the battle: check 2 passed ("Winner: QA Squad Team").
- **Suggested direction:** pass the rules' Round limit into the standard scenario, or check
  it in both branches. Name the ending team in the outcome.
- **Also seen:** with "No objective selected", the Scenario panel's "capture objective" still
  scores, and Points to win still ends the battle. That was recorded as behaviour, not as
  part of D7.

## Retest (QA, on the fixing commit)

- **Round limit:** with Round limit 2 in a whole-team battle, End turn through round 2. The
  battle must finish at the limit with an outcome.
- **Points to win:** it must still end the battle.
