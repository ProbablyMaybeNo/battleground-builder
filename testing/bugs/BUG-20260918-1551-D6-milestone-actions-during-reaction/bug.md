# BUG-20260918-1551 — D6: Milestone actions run while a reaction window is pending

| | |
| --- | --- |
| **Defect** | **D6** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M15-07 (Reactions), check 2** |
| **Severity** | medium |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-06 on 2026-09-19 |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 15:51 PDT (2026-09-18 22:51 UTC) |
| **Affected subsystem** | Battle action dispatch — `src/simulation/battleRuntime.ts:430-435`; the `MilestonePlay` buttons |

## OBSERVED FAILURE

The pending window read "REACTION / 3 OF 4 … Other actions are waiting.". While it was open:

- **Rest / recover** (Resource operations and recovery) stayed **enabled** for the acting
  team's QA Ranger #5.
- Pressing it was **accepted**. The Latest event became "recover processed.", with
  "3 shared pools initialized." and two "Recovery … applied." lines.
- The reaction window **stayed open**.

The standard actions (attacks, movement, Hack, Interact, Capture, Damage terrain) and End
turn were correctly **disabled**.

## EXPECTED BEHAVIOUR

The window's own hint says "Other actions are waiting.", and the runtime has a refusal for
this case: "Resolve the pending reaction window first." (`battleRuntime.ts:435`).

## POSSIBLE CAUSE

**Traced in source; not fix-tested.**

- The milestone action types (authored, advancedMove, recover, resourceEffect, equipment
  use/reload/switch, sequence, morale, forcedMove) are dispatched to
  `executeMilestoneBattleAction` **before** the `if (runtime.reaction)` guard at lines 434-435.
- `MilestonePlay`'s buttons are disabled only while busy.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M15-07-0003-state.yml` | Accessibility snapshot after M15-07 interaction 3 |
| `M15-07-0009-state.yml` | Accessibility snapshot after M15-07 interaction 9 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M15-07-0003-after.png` | M15-07 interaction 3, after the step |
| `screenshots/M15-07-0009-after.png` | M15-07 interaction 9, after the step |
| `screenshots/M15-07-0009-before.png` | M15-07 interaction 9, before the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Scope:** only Rest / recover was pressed live. Grant, Drain, Transfer, Commit Climb, Use
  item, Reload and the morale buttons were all **enabled** during the window. Going by the
  source, they would also run.
- **Suggested direction:** refuse every non-reaction action while `runtime.reaction` is set,
  by moving the guard ahead of the milestone dispatch. Also disable those buttons in the UI.
- **Careful:** the same dispatch also resolves **authored interrupts** (`interruptChoice` and
  the continue actions; for example, the reference battle's Overwatch). These are a different
  mechanism from `runtime.reaction`. M21-11 exercised them, and they must keep working.

## Retest (QA, on the fixing commit)

- **Window open:** every milestone button must be disabled, or refused with "Resolve the
  pending reaction window first.". Rest / recover must change nothing.
- **Still working:** Pass reaction and Return fire must still resolve the window, and the
  reference Overwatch interrupt must still resolve.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-06 — PASSED. D6 is fixed.**

- With "REACTION / 1 OF 4" pending, **all 13** milestone actions that remain enabled were pressed one at a time —
  Rest / recover, Grant, Drain, Transfer, Execute Support, Use item, Reload, Select, Start sequence, Trigger morale,
  Fail morale, Rally, Complete retreat — and **every one was refused** with "Resolve the pending reaction window first."
  The event log stayed at 2 entries, Latest event stayed "move resolved.", and the window stayed at 1 OF 4.
  At `7abdfb7`, Rest / recover was accepted and logged "recover processed."
- Pass reaction and Return fire still resolve the window (4 responders, then End turn re-enabled).
- The reference battle's **authored Overwatch interrupt** still opens and resolves (Resolve reaction, then Pass, then the
  Jump revalidates and resumes), so the new guard does not block `interruptChoice`.
- **Residual UX (criterion allows "disabled or refused"):** those controls stay enabled and are refused only at runtime,
  as a status line rather than an alert.

**Closed by QA.**
