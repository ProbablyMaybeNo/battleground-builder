# BUG-20260917-1114 — D1: Step-0.1 number fields store and show floating-point noise

| | |
| --- | --- |
| **Defect** | **D1** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M12-01 (Unit profiles), check 2** |
| **Severity** | low |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-01A on 2026-09-19 |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-17 11:14 PDT (2026-09-17 18:14 UTC) |
| **Affected subsystem** | Shared `NumberField` control — `src/ui/Controls.tsx:5` (`commit`) |

## OBSERVED FAILURE

Typing **1.4** into the step-0.1 **Base diameter** field of Edit Unit ("QA Ranger") and
pressing Save showed **`1.4000000000000001`** in the field, and the profile was saved with
`baseDiameter: 1.4000000000000001`. Reopening Edit shows **"1.4000000000000001 in"**.

The harness typed exactly `1.4`. See `screenshots/M12-01-0008-after.png`.

## EXPECTED BEHAVIOUR

Not written down anywhere. 1.4 is on the field's own step (0.1), so the value the user typed
is the value one would expect to be stored and shown. QA is recording the mismatch, not
prescribing a rounding policy.

## POSSIBLE CAUSE

**Verified by direct evaluation; not fix-tested.** `commit()` stores
`Math.round(n/step)*step`. In IEEE-754, `14 * 0.1 === 1.4000000000000001`.

The same expression gives 0.3 → `0.30000000000000004`, 0.7 → `0.7000000000000001` and
2.3 → `2.3000000000000003`, while 1.5, 2.5 and 1.1 come out exact.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M12-01-0007-state.yml` | Accessibility snapshot after M12-01 interaction 7 |
| `M12-01-0008-state.yml` | Accessibility snapshot after M12-01 interaction 8 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M12-01-0007-after.png` | M12-01 interaction 7, after the step |
| `screenshots/M12-01-0008-after.png` | M12-01 interaction 8, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Scope:** every `NumberField` with a fractional step can store noise. That includes base
  size, silhouette, point costs, slot costs, range bands and more. Only Base diameter was
  exercised live.
- **Suggested direction:** round the product to the step's decimal places, e.g.
  `Number((Math.round(n / step) * step).toFixed(decimals))`, with `decimals` derived from `step`.
- **Existing data:** values saved before a fix keep their noise. Fixing `commit()` alone won't
  change what the field shows for those records.
- An off-step entry is *meant* to round: 1.25 → 1.3 was correct, and was an operator error
  in the first attempt.

## Retest (QA, on the fixing commit)

Type 1.4, 0.3, 0.7 and 2.3 into a step-0.1 field and save. The stored and displayed values
must be exact. 1.25 must still round to 1.3.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-01A — PASSED. D1 is fixed.**

- Typing 1.4, 0.3, 0.7 and 2.3 key by key into the step-0.1 **Base diameter** field (Edit Unit, Alpha Scout) and
  saving stored and redisplayed each value **exactly**; the screenshot `retest-2026-09-19/screenshots/M22-01A-0006-after.png`
  shows "1.4 in". At `7abdfb7` the same 1.4 produced `1.4000000000000001`.
- Off-step 1.25 still rounds to 1.3, in the field and in storage.
- `Controls.tsx` now rounds the stepped product through `Number(snapped.toPrecision(12))`.
- **Note:** values stored with noise before the fix keep it; this retest created fresh values only.

**Closed by QA.**
