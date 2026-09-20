import pathlib, re
BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
COMMON = ("Retested on `d1e4646` (\"fix: restore protected board when leaving setup\") in the frozen worktree "
          "`Battleground-builder-retest-d1e4646`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. "
          "Packet: `testing/live/RETEST-PACKET-2026-09-20-d1e4646.md`. Evidence: `retest5-2026-09-20/` in this folder and "
          "the ledger `testing/acceptance/2026-09-20-retest5/report.json`.")
D = {}
D["D16"] = ("*D16-resume-reference-setup*", "✅ **RESOLVED** — fixed in `d1e4646`, verified by QA retest M26-01 on 2026-09-20", """
**Mission M26-01 — PASSED. D16 is fixed, and fixed without reopening R2.**

- User board R = "QA D16 R5" (36 × 36, 14 structures), no backup pending.
- **Resume current setup** on the reference battle's setup loaded "Summed roll-over" (18 × 18) into the editor and
  backed R up (`backup: "QA D16 R5 36x36"`) — the protection is active while the setup runs.
- **Back to board editor** then **restored R into the editor and cleared the backup** in one step: draft
  `"QA D16 R5 36x36 s14"`, backup `null`, status bar `"Battle paused. Resume to continue deployment."` (the D4 cue).
  No reload was needed. On `5500cd2` the editor kept the 18 × 18 board and R was unrecoverable; on `0895d33` R came back
  only after a reload.
- A page reload left the board unchanged and the backup absent, so no stale snapshot is waiting to be applied.
- Control: a setup begun from the editor board leaves the draft untouched through begin → leave → resume → leave.
- Fix: `BattleExit.returnToBoardEditor()` calls `restoreEditorBackup()` **then** `clearEditorBackup()` — the same
  restore-then-clear order `combat.leave()` uses for battles, which is what QA recommended in round 4.

**Closed by QA.** R2 was re-run in the same session (M26-02) and stays fixed.""")

D["R2"] = ("*R2-stale-editor-backup*", "✅ **RESOLVED** — fixed in `5500cd2`; re-verified on `d1e4646` after the D16 fix (QA retest M26-02, 2026-09-20)", """
**Mission M26-02 — PASSED. R2 stays fixed under the new restore-then-clear order.**

- The six-step reproduction preserves newer work end to end. Leaving the resumed setup restored B1
  (`"QA R2b B1 36x36 s14"`) **and** left `backup: null`; the board was then renamed B2, and the later battle round trip
  restored exactly **B2** with the notice "Battle paused. Original editor board restored." On `0895d33` this step
  restored the stale B1 and silently discarded B2.
- Every setup and battle exit in the mission ended with the backup key absent and the correct board in the editor.
- Control: a setup begun from the editor board still leaves the draft untouched.

This mission and M26-01 observe the same moment from the two opposite directions, which is why one commit can now
satisfy both. **Closed by QA.**""")

D["D10"] = ("*D10-mid-battle-reload*", "✅ **RESOLVED** — fixed in `6c5c475`; re-verified as a guard on `d1e4646` (QA retest M26-03, 2026-09-20)", """
**Mission M26-03 — PASSED.** All three board-preservation paths are exact on this commit: the mid-battle reload restores
the pre-battle board byte-identically ("QA D10 g5 edited", backup cleared, status "Board loaded"), an edit made after
that reload survives a full round trip, and the normal enter/leave path restores the board exactly. Every battle load
wrote the current board to the backup key and every exit restored it and cleared the key — the same lifecycle the D16
fix now applies to setup exits. No recovery step was needed this round, because the editor board was no longer being
displaced.""")

D["R1"] = ("*R1-editor-notices*", "✅ **RESOLVED** — fixed in `2a7714a`; re-verified as a guard on `d1e4646` (QA retest M26-04, 2026-09-20)", """
**Mission M26-04 — PASSED.** "Save board" shows "Board saved in this browser. Export JSON for a portable copy.", a
refused overlapping build shows "Structures cannot overlap. Place them edge to edge to join." with the board unchanged
at 14 structures, leaving a setup shows the D4 cue "Battle paused. Resume to continue deployment.", and leaving a battle
shows "Battle paused. Original editor board restored." The four paths keep their distinct messages. The QA core tier
stayed at **22/22** (`testing/reports/RUN-0015-d1e4646.md`).""")

for dn, (glob, status, body) in D.items():
    folders = [f for f in BUGS.glob(glob) if f.is_dir()]
    assert len(folders) == 1, (dn, folders)
    p = folders[0] / "bug.md"
    text = p.read_text(encoding="utf8")
    text = re.sub(r"\| \*\*Status\*\* \| .*? \|", "| **Status** | " + status + " |", text, count=1)
    assert "## Retest round 5" not in text
    text = text.rstrip() + "\n\n---\n\n## Retest round 5 — 2026-09-20, against `d1e4646`\n\n" + COMMON + "\n" + body.rstrip() + "\n"
    p.write_text(text, encoding="utf8")
    print(dn, "updated ->", folders[0].name)
