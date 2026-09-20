"""Append the round-3 retest outcome to the affected bug.md files and update their Status lines."""
import pathlib, re

BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
COMMON = ("Retested on `0895d33` (\"fix: preserve editor board when resuming setup\", with `7440f2f` and `5357c87`) in the "
          "frozen worktree `Battleground-builder-retest-0895d33`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, "
          "fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-0895d33.md`. Evidence: `retest3-2026-09-20/` in "
          "this folder and the ledger `testing/acceptance/2026-09-20-retest3/report.json`.")

D = {}
D["D3"] = ("*D3-empty-click*", "✅ **RESOLVED** — fixed in `0895d33`, verified by QA retest M24-01 on 2026-09-20 in both page states", """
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

**Closed by QA.**""")

D["D4"] = ("*D4-pause-message*", "✅ **RESOLVED** — fixed in `0895d33`, verified by QA retest M24-02 on 2026-09-20 (and R1 stays fixed)", """
**Mission M24-02 — PASSED. D4 is fixed, this time without reintroducing R1.**

- With the setup deployed 8/8, "Back to board editor" showed **"Battle paused. Resume to continue deployment."** in the
  status bar and in its title, and the phrase is present in the page text. Reopening the Battle panel still showed the
  cue beside "Resume current setup".
- "Resume current setup" restored the setup exactly: "Deploy · 8/8", status "Deployment resumed.", roster identical.
- Fix: `BattleExit` calls `useEditor.notify('Battle paused. Resume to continue deployment.')` when leaving an active
  setup, so the cue travels through the editor-notice channel that R1 restored — verified together in M24-03.

**Closed by QA.**""")

D["R1"] = ("*R1-editor-notices*", "✅ **RESOLVED** — fixed in `2a7714a`; re-verified as a guard on `0895d33` (QA retest M24-03, 2026-09-20)", """
**Mission M24-03 — PASSED. R1 stays fixed after the D4 change.**

- Fresh profile: status bar "Workspace ready. Open Board to start a blank sector."; **Save board** → "Board saved in
  this browser. Export JSON for a portable copy."; a refused overlapping build → **"Structures cannot overlap. Place
  them edge to edge to join."**; a legal build → "Building 04 placed · 3 × 3″".
- After a battle had run and been left: "Battle paused. Original editor board restored.", then the save notice for a
  subsequent Save board.
- The QA core tier stayed at **22/22** (`testing/reports/RUN-0013-0895d33.md`), BLD-002 and PER-001…003 passing.

The new editor notification added for D4 did not reintroduce the masking.""")

D["D16"] = ("*D16-resume-reference-setup*", "✅ **RESOLVED for data safety** — fixed in `0895d33` (QA retest M24-04B, 2026-09-20); see **R2** for the regression its backup introduces, and one residual display gap", """
**Mission M24-04B — PASSED. The board is no longer lost.**

- Board R = "QA D16 clean R" (36 × 36, 14 structures), no backup pending. **Resume current setup** on the reference
  battle's setup loaded "Summed roll-over" (18 × 18) into the editor **and backed R up**
  (`nexus.battle.editor-backup.v1` = "QA D16 clean R 36x36"). At `7abdfb7`/`6c5c475` nothing was backed up and R was gone.
- "Back to board editor" left the 18 × 18 board in the editor with the backup pending, and a **page reload restored R
  exactly** ("Board loaded"). The criterion's second branch — "or a backup exists to restore it" — is met.
- Control: a setup begun from the editor board left the draft untouched through begin, leave, resume and leave.
- Fix: `BattlePanel.restore()` and `resumeCurrent()` call `useCombat.protectEditorBoard()`.

**Two caveats, both recorded rather than treated as this defect's failure:**

1. **Residual display gap:** until the next page load the editor still shows the battle board, with no on-screen cue.
2. 🔴 **New regression R2:** the backup written here is never cleared when the setup is left, so a later battle exit
   restores that stale snapshot over newer work — see
   `testing/bugs/BUG-20260920-0200-R2-stale-editor-backup-overwrites-newer-board/`.

**Closed by QA**, with R2 raised.""")

D["D10"] = ("*D10-mid-battle-reload*", "✅ **RESOLVED** — fixed in `6c5c475`; re-verified as a guard on `0895d33` (QA retest M24-05, 2026-09-20)", """
**Mission M24-05 — PASSED. D10 still holds after the D3 and D16 changes to `combat.ts`.**

- With the reference battle live, a page reload opened the editor showing the pre-battle board
  ("QA D10 guard edited", 36 × 36) — identical to before the battle — backup cleared, status "Board loaded".
- An edit made after that reload survived the next battle round trip exactly.
- The normal path is still exact: entering and leaving restored R key-for-key, and an edit survived a round trip.

Note: the related stale-backup path is **R2**, which is a different sequence (a setup resume, not a reload).""")

for dn, (glob, status, body) in D.items():
    folders = [f for f in BUGS.glob(glob) if f.is_dir()]
    assert len(folders) == 1, (dn, folders)
    p = folders[0] / "bug.md"
    text = p.read_text(encoding="utf8")
    text = re.sub(r"\| \*\*Status\*\* \| .*? \|", "| **Status** | " + status + " |", text, count=1)
    assert "## Retest round 3" not in text
    text = text.rstrip() + "\n\n---\n\n## Retest round 3 — 2026-09-20, against `0895d33`\n\n" + COMMON + "\n" + body.rstrip() + "\n"
    p.write_text(text, encoding="utf8")
    print(dn, "updated", folders[0].name)
