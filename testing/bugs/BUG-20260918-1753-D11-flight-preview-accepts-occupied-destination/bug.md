# BUG-20260918-1753 — D11: The Flight preview accepts a destination occupied by another model

| | |
| --- | --- |
| **Defect** | **D11** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M19-02 (Running and cancelling a batch). The mission PASSED; D11 is scored separately** |
| **Severity** | medium |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-11 on 2026-09-19 |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 17:53 PDT (2026-09-19 00:53 UTC) |
| **Affected subsystem** | Advanced movement preview — `src/simulation/advancedMovement.ts:18` (`clearanceErrors`), `:20` (`previewAdvancedMovement`), vs `src/simulation/movement.ts:232` (`positionErrors`) |

## OBSERVED FAILURE

QA Batch 2, seed 13, ended **failed** with:

> Action could not resolve: Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry.. Battle state retained; retry explicitly.

The run's decision log shows what happened:

- The automated player chose **Flight** for Cyan Scout #2 to **9, 9**, exactly where Amber
  Scout #3 stood.
- Overwatch interrupted the move.
- The resumed move failed validation.

## EXPECTED BEHAVIOUR

The preview and the commit should agree. A destination that the preview reports as legal
("landing valid") should be committable.

## POSSIBLE CAUSE

**Confirmed with the app's own functions on the run's checkpoint, via `repro.ts`.**

- `previewAdvancedMovement` reports Flight to 9,9 and to 7.75,9 as **legal**, with no errors.
- `positionErrors` at the same points says "The model base overlaps blocked geometry."
- `clearanceErrors` checks geometry only, not other models.

Output of `repro.ts`, run on 2026-09-19 against the current checkout:

```
flight to {"x":9,"y":9,"z":0} -> legal true errors [] | positionErrors at dest ["The model base overlaps blocked geometry."]
flight to {"x":7.75,"y":9,"z":0} -> legal true errors [] | positionErrors at dest ["The model base overlaps blocked geometry."]
flight to {"x":5,"y":5,"z":0} -> legal true errors [] | positionErrors at dest []
```

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `D11-seed13-run.json` | The failed run record: checkpoint, decisions and message |
| `M19-02-0004-state.yml` | Accessibility snapshot after M19-02 interaction 4 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `repro.ts` | Scripted reproduction against the current checkout (see steps.md) |
| `screenshots/M19-02-0004-after.png` | M19-02 interaction 4, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Impact:** a user can be offered "landing valid" onto another model, then get an
  internal-path error on commit. Automation trusts the preview, so batch runs fail.
- **Scope:** Jump goes through the same preview. Only Flight was reproduced.
- **Related:** D5 is the same family, a preview/placement check that disagrees with
  `positionErrors`.
- **Suggested direction:** run the model-overlap check inside the Flight/Jump previews.
- `D11-seed13-run.json` is the failed run record, with its checkpoint and decision log.

## Retest (QA, on the fixing commit)

- **Script:** run `repro.ts`. 9,9 and 7.75,9 must be **illegal**, with a reason. 5,5 must
  stay legal.
- **Batch:** re-run an automated batch on the Summed roll-over reference battle. No run may
  fail with this overlap error.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-11 — PASSED. D11 is fixed.**

- **Scripted repro** (run exactly as documented): flight to 9,9 and to 7.75,9 are now **illegal** —
  "Destination overlaps another model (amber:unit:1:amber-scout)." / "(amber:unit:2:amber-scout)." — while 5,5 stays legal.
- **In the UI:** Flight to 16,4 (Amber Scout #4's base) previews "Destination overlaps another model…" with
  **Commit Flight disabled**; Flight to free ground at 13,6 previews "landing valid" with Commit enabled.
- **In automation:** batch "QA Retest D11" (seeds 11–14) finished the queue with **seed 13 finished (146 actions)** and no
  run failing with the overlap error. At `7abdfb7` seed 13 ended "failed" with
  "Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry."
- Fix: `clearanceErrors` now runs `footprintOverlaps` against other models at the same elevation (`advancedMovement.ts:19`).
- **Unchanged, product decision:** the reason names raw unit ids.

**Closed by QA.**
