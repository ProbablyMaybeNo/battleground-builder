# BUG-20260918-1453 — D3: During battle setup, clicking empty ground selects the first placed unit

| | |
| --- | --- |
| **Defect** | **D3** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M14-03A (Elevated deployment and live unit edits). The mission PASSED; D3 is logged separately** |
| **Severity** | medium-low |
| **Status** | ✅ **RESOLVED** — fixed in `0895d33`, verified by QA retest M24-01 on 2026-09-20 in both page states |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 14:53 PDT (2026-09-18 21:53 UTC) |
| **Affected subsystem** | Battle setup selection — `src/ui/CombatPanel.tsx:122-123`, `src/scene/DeploymentLayer.tsx:56` |

## OBSERVED FAILURE

During battle setup (QA Battle One, 8 units), a click on **empty board ground** selects the
**first placed unit** in the roster instead of clearing the selection.

- Clicking empty cells 30,12, 25,33, 18,25 and 20,21 each selected **Alpha Leader**.
- With Alpha Leader returned to reserve, the same click selected **Alpha Trooper**, the next
  placed unit.
- Clicking a token still selects that token's unit. Verified for Bravo Scout, Alpha Scout and
  Bravo Trooper.

## EXPECTED BEHAVIOUR

An empty-ground click clears the selection. The code states that intent:
`DeploymentLayer.tsx:56` calls `s.select(id)` with `id = null` when the click hits no unit.

## POSSIBLE CAUSE

**Confirmed by a control experiment; not fix-tested.**

- `CombatPanel` stays mounted inside the hidden "Rules & play" view of the Battle panel.
- Its effect runs `const first = setup.units.find(u => u.position); if (first && !selectedId) select(first.id);`
  (`CombatPanel.tsx:122-123`). So it re-selects the first placed unit whenever the selection
  becomes empty.
- **Control:** with the Battle panel closed, which unmounts `CombatPanel`, an empty-ground
  click cleared the selection. It stayed clear after 800 ms. Reopening the panel immediately
  selected Alpha Leader.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M14-03A-0004-state.yml` | Accessibility snapshot after M14-03A interaction 4 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M14-03A-0004-after.png` | M14-03A interaction 4, after the step |
| `screenshots/M14-03A-0004-before.png` | M14-03A interaction 4, before the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Impact:** a user who clicks the board to deselect lands on another unit. They can then
  arm, edit or return the wrong unit to reserve.
- **Suggested direction:** only auto-select in the live combat view, or only on first mount,
  not whenever the selection becomes empty during setup.
- **Check before changing:** the same effect may also drive unit selection in the live
  combat view. QA didn't test that path in isolation.

## Retest (QA, on the fixing commit)

- **Setup:** a setup with at least 2 placed units, with the Battle panel open.
- **Empty clicks:** select a unit, then click empty ground at three different cells. The
  selection must clear each time.
- **Token clicks:** still select that token's unit.
- **Live battle:** active-unit selection is unchanged.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-03 — FAILED. D3 still reproduces.**

- During setup (8/8 deployed, Battle panel open) an empty-ground click still selects the **first placed unit**
  (Alpha Leader) instead of clearing the selection. Reproduced at three separate empty cells — 32,8; 31,26; 30,14 —
  and it persisted 800 ms later each time. Screenshot `retest-2026-09-19/screenshots/M22-03-0004-after.png` shows the
  cursor on empty ground with Alpha Leader selected.
- ⚠️ HOLD → 🔴 CONFIRMED: all three cells were bare canvas (`elementFromPoint` = CANVAS) far from any token, and the
  original control still holds — with the Battle panel closed (CombatPanel unmounted) the click clears the selection
  and it stays clear; reopening the panel immediately selects Alpha Leader again.
- **Why the fix misses:** `CombatPanel.tsx:123` now reads `if (battleActive && first && !selectedId) select(first.id)`,
  but `battleActive` is `useBattle(s => s.active)` (`CombatPanel.tsx:71`), which is **already true during setup**
  (`battle.ts` `begin()` sets `active: true`). The guard therefore does not exclude the setup phase.
- **Suggested direction (updated):** gate on the live battle runtime rather than `battle.active` — for example
  `combat.runtime`/`active.status === 'playing'` — or only auto-select on first mount when nothing has been selected yet.
- Unaffected and still correct: token clicks select their own unit, and live-battle selection is unchanged.

---

## Retest round 2 — 2026-09-19, against `2a7714a`

Retested on `2a7714a` ("fix: close D3 D5 D8 and status regression") in the frozen worktree `Battleground-builder-retest-2a7714a`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-2a7714a.md`. Evidence: `retest2-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest2/report.json`.

**Mission M23-01 — check 1 FAILED, checks 2 and 3 PASSED. D3 is only partly fixed.**

- **State A — after a battle has been run and left in the page session** (the normal working case; a battle was started
  and left earlier in this run): with the 8/8 setup resumed, empty-ground clicks at cells 32,8; 31,26 and 30,14 — each
  after selecting a different token — all re-selected the first placed unit, **Alpha Leader**, and it persisted 800 ms
  later. This is the `7abdfb7` / `6c5c475` behaviour.
- **State B — a clean page session:** after a reload and a fresh two-unit setup, the same clicks **cleared** the
  selection and it stayed clear. So the new guard does work when no battle has run.
- ⚠️ HOLD → 🔴 CONFIRMED: the roster shows the units at exactly 22.5, 19.5 and 24.5, 19.5, every empty cell resolved to
  bare CANVAS, and both states used identical screen coordinates.
- **Cause:** the guard is now `runtime && battleActive && first && !selectedId` (`CombatPanel.tsx:123`), but
  `combat.leave()` (`src/state/combat.ts:80-87`) pauses and resets `useBattle` **without clearing `runtime`**, so
  `runtime` stays truthy for the rest of the page session.
- **Suggested direction:** clear `runtime` in `leave()`, or gate on the live battle's status (e.g. `runtime.status ===
  'playing'`) rather than on the presence of a runtime object.
- Token clicks and live-battle selection remain correct.

---

## Retest round 3 — 2026-09-20, against `0895d33`

Retested on `0895d33` ("fix: preserve editor board when resuming setup", with `7440f2f` and `5357c87`) in the frozen worktree `Battleground-builder-retest-0895d33`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-0895d33.md`. Evidence: `retest3-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest3/report.json`.

**Mission M24-01 — PASSED. D3 is fixed.**

- **State A, clean page session:** with a four-unit setup, clicking Alpha Leader's, Alpha Trooper's and Bravo Leader's
  tokens selected each, and the following empty-ground clicks at cells 32,8 / 31,26 / 30,14 each **cleared** the
  selection, still null 800 ms later.
- **State B, the case that failed on `2a7714a`:** after a battle had been started and left in the same page session, the
  resumed 8/8 setup opened with **no** unit auto-selected, and the same three empty-ground clicks cleared the selection
  every time.
- Token clicks still select their own unit (six in total), and live-battle selection is unchanged: Active unit
  "Bravo Scout #8" at start, switching to "Alpha Leader #1" on a token click.
- Fix: `combat.leave()` now sets `runtime: null` (success and error paths), so the `runtime && battleActive` guard no
  longer lapses for the rest of the page session.

**Closed by QA.**
