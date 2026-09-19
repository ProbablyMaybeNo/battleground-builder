# BUG-20260918-1453 — D3: During battle setup, clicking empty ground selects the first placed unit

| | |
| --- | --- |
| **Defect** | **D3** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M14-03A (Elevated deployment and live unit edits). The mission PASSED; D3 is logged separately** |
| **Severity** | medium-low |
| **Status** | 🔴 **OPEN** — confirmed by QA, awaiting a fix |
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
