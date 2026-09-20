import pathlib, re
BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
COMMON = ("Retested on `5500cd2` (\"fix: clear editor backups when leaving setup\") in the frozen worktree "
          "`Battleground-builder-retest-5500cd2`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. "
          "Packet: `testing/live/RETEST-PACKET-2026-09-20-5500cd2.md`. Evidence: `retest4-2026-09-20/` in this folder and "
          "the ledger `testing/acceptance/2026-09-20-retest4/report.json`.")
D = {}
D["R2"] = ("*R2-stale-editor-backup*", "✅ **RESOLVED** — fixed in `5500cd2`, verified by QA retest M25-01 on 2026-09-20", """
**Mission M25-01 — PASSED. R2 is fixed.**

- The six-step reproduction no longer loses work. After resuming the reference setup (backup = "QA R2 B1 36x36") and
  leaving it, the backup was **cleared**; renaming the board on screen to "QA R2 B2" and then loading the reference
  battle backed up **B2** and leaving restored exactly B2. On `0895d33` this restored the stale B1 and discarded B2.
- Leaving a setup leaves no backup behind, on the reference path and on the control path.
- Control: a setup begun from the editor board still leaves the draft untouched.
- Fix: `BattleExit.returnToBoardEditor()` calls the new `clearEditorBackup()` on the setup branch.

**Closed by QA** — but note that clearing without restoring is what reopened **D16**; see that report.""")

D["D16"] = ("*D16-resume-reference-setup*", "🔴 **REOPENED** — the R2 fix in `5500cd2` clears the backup without restoring the board; QA retest M25-02 (2026-09-20) found the user board unrecoverable", """
**Mission M25-02 — check 1 FAILED, check 2 PASSED. D16 has regressed.**

- User board R = "QA D16 R4" (36 × 36), no backup pending. The battle round trip still restores R correctly (D10 path).
- **Resume current setup** on the reference battle's setup loaded "Summed roll-over" (18 × 18) into the editor and
  backed R up — the protection is active while the setup runs, as intended.
- **Back to board editor** then **cleared the backup without restoring the board**: the draft stayed
  "Summed roll-over 18x18 s1" and the backup key was absent.
- **A page reload no longer recovers it** — the draft was still the 18 × 18 board, status "Workspace ready…". On
  `0895d33` the backup survived the exit and the next load restored R exactly. Here R survives only because this mission
  had saved it by name; an unsaved board would be gone.
- Control: a setup begun from the editor board is unaffected.

**Suggested fix (satisfies D16 and R2 together):** on the setup-exit path, do what `combat.leave()` does for battles —
restore the backup into the editor **and then** remove the key. `restoreEditorBackup()` in `src/state/combat.ts` already
does exactly this and is currently used only on page load; calling it from `BattleExit.returnToBoardEditor()` in place of
`clearEditorBackup()` should close both.

**Retest (QA, on the fixing commit):** M25-02's two checks, M25-01's three checks (R2 must stay fixed), and the D10 and
R1 guards.""")

D["D10"] = ("*D10-mid-battle-reload*", "✅ **RESOLVED** — fixed in `6c5c475`; re-verified as a guard on `5500cd2` (QA retest M25-03, 2026-09-20)", """
**Mission M25-03 — PASSED.** The mid-battle reload still restores the pre-battle board ("QA D10 g4 edited", identical,
backup cleared, status "Board loaded"), an edit made after the reload still survives a round trip, and the normal
enter/leave path is still exact. The new `clearEditorBackup()` sits on the setup branch and does not touch the battle
path. Disclosed: the mission first restored a 36 × 36 board with "Load browser save", because the D16 regression had
left the 18 × 18 reference board in the editor.""")

D["R1"] = ("*R1-editor-notices*", "✅ **RESOLVED** — fixed in `2a7714a`; re-verified as a guard on `5500cd2` (QA retest M25-04, 2026-09-20)", """
**Mission M25-04 — PASSED.** "Save board" shows "Board saved in this browser…", a refused overlapping build shows
"Structures cannot overlap. Place them edge to edge to join." (board unchanged at 14 structures), leaving a setup shows
the D4 cue "Battle paused. Resume to continue deployment.", and leaving a battle shows "Battle paused. Original editor
board restored." The QA core tier stayed at **22/22** (`testing/reports/RUN-0014-5500cd2.md`).""")

for dn, (glob, status, body) in D.items():
    folders = [f for f in BUGS.glob(glob) if f.is_dir()]
    assert len(folders) == 1, (dn, folders)
    p = folders[0] / "bug.md"
    text = p.read_text(encoding="utf8")
    text = re.sub(r"\| \*\*Status\*\* \| .*? \|", "| **Status** | " + status + " |", text, count=1)
    assert "## Retest round 4" not in text
    text = text.rstrip() + "\n\n---\n\n## Retest round 4 — 2026-09-20, against `5500cd2`\n\n" + COMMON + "\n" + body.rstrip() + "\n"
    p.write_text(text, encoding="utf8")
    print(dn, "updated")
