"""Append the round-2 retest outcome to the five affected bug.md files and update their Status lines."""
import pathlib, re

BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
COMMON = ("Retested on `2a7714a` (\"fix: close D3 D5 D8 and status regression\") in the frozen worktree "
          "`Battleground-builder-retest-2a7714a`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, "
          "fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-2a7714a.md`. Evidence: `retest2-2026-09-19/` "
          "in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest2/report.json`.")

D = {}
D["D3"] = ("*D3-empty-click*",
  "🟠 **PARTLY FIXED — still open** on `2a7714a`; the guard lapses once any battle has been run (QA retest M23-01, 2026-09-19)", """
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
- Token clicks and live-battle selection remain correct.""")

D["D5"] = ("*D5-deployment-accepts*",
  "✅ **RESOLVED** — fixed in `2a7714a`, verified by QA retest M23-02 on 2026-09-19", """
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

**Closed by QA.**""")

D["D8"] = ("*D8-objective-manual-dice*",
  "✅ **RESOLVED** — fixed in `2a7714a`, verified by QA retest M23-03 on 2026-09-19", """
**Mission M23-03 — PASSED. D8 is fixed.**

- **Combat Rolls empty, objective dice 1:** the check now **fails** — "Objective check failed; objective state
  unchanged." — and the resolving event records `manualRolls [1]`, `rolls [1]`, `success false`. On `6c5c475` this
  succeeded with seeded `[6]`.
- **Combat Rolls "1", objective dice 6:** the check succeeds using the entered dice — `manualRolls [6]`, "cyan scores
  1 point(s).", "Winner: Cyan" — so the combat field no longer leaks in and the objective dice are no longer discarded.
- **PHASE2-QUICKSTART:** entering 6 and resolving still ends "Winner: Cyan", now genuinely because the entered die was
  used (`manualRolls [6]`), not because seed 42 rolls a 6.
- Fix: `CombatPanel.tsx:216` applies the `objectiveInteract` exemption to the spread as well as to the computation.

**Closed by QA.**""")

D["R1"] = ("*R1-editor-notices*",
  "✅ **RESOLVED** — fixed in `2a7714a`, verified by QA retest M23-04 on 2026-09-19. **Its fix reopened D4** (see that report).", """
**Mission M23-04 — checks 1, 3 and 4 PASSED; check 2 FAILED because the fix reopened D4.**

- **Fresh profile:** the status bar reads "Workspace ready. Open Board to start a blank sector." — not "No active
  battle." Save board shows "Board saved in this browser. Export JSON for a portable copy.", a refused overlapping build
  shows **"Structures cannot overlap. Place them edge to edge to join."**, and a legal build shows "Building 04 placed ·
  3 × 3″" (`retest2-2026-09-19/screenshots/`).
- **After a battle has run and been left:** the status bar shows the new editor notice "Battle paused. Original editor
  board restored.", and a subsequent Save board shows its own notice.
- **Automated:** the QA core tier is back to **22/22** (`testing/reports/RUN-0012.md`); BLD-002, PER-001, PER-002 and
  PER-003 all PASS again.
- Fix: `App.tsx:23` is back to `battle.active ? battle.message : notice`, and `combat.leave()` sets an editor notice.
- 🔴 **Consequence:** the same change removed the cue D4 needed. Leaving a battle **setup** now shows no pause message at
  all — see `testing/bugs/BUG-20260918-1456-D4-pause-message-never-shown/`.

**Closed by QA**, with D4 reopened.""")

D["D4"] = ("*D4-pause-message*",
  "🔴 **REOPENED** — the D4 fix was reverted by `2a7714a` while fixing R1; QA retest M23-04 check 2 (2026-09-19) found no pause cue", """
**Mission M23-04 check 2 — FAILED. D4 has regressed.**

- With a setup deployed 8/8, pressing **Back to board editor** left the status bar showing the stale editor notice
  "Test board examples added. Undo available.", and the string "Battle paused" appeared **nowhere** in the page
  (`retest2-2026-09-19/screenshots/M23-04-0009-after.png`). This is the original D4 symptom.
- "Resume current setup" still restores the setup exactly (8/8, roster identical), so D4's check 2 still holds.
- **Cause:** `App.tsx:23` is back to `battle.active ? battle.message : notice` — correct for R1 — so
  `battle.message` ("Battle paused. Resume to continue deployment.", set by `battle.ts` `stop()`) is unreachable while
  inactive. `2a7714a` added an editor notice for the **battle**-leave path (`combat.ts:85`,
  "Battle paused. Original editor board restored.") but not for the **setup**-leave path.
- **Suggested direction:** have the setup-leave path set an editor `notice` the same way `combat.leave()` does, rather
  than relying on `battle.message`. That keeps R1 fixed and restores the cue.

**Retest (QA, on the fixing commit):** deploy a setup, press Back to board editor, and confirm a visible pause cue; then
confirm R1 stays fixed (Save board and a refused overlapping build still show their own notices) and the core tier stays
at 22/22.""")

for dn, (glob, status, body) in D.items():
    folders = [f for f in BUGS.glob(glob) if f.is_dir()]
    assert len(folders) == 1, (dn, folders)
    p = folders[0] / "bug.md"
    text = p.read_text(encoding="utf8")
    text = re.sub(r"\| \*\*Status\*\* \| .*? \|", "| **Status** | " + status + " |", text, count=1)
    assert "## Retest round 2" not in text
    text = text.rstrip() + "\n\n---\n\n## Retest round 2 — 2026-09-19, against `2a7714a`\n\n" + COMMON + "\n" + body.rstrip() + "\n"
    p.write_text(text, encoding="utf8")
    print(dn, "updated", folders[0].name)
