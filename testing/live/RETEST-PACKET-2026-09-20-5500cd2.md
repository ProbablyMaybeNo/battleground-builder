# Live retest round 4 — R2, with D16, D10 and R1 guards, on `5500cd2`

**Status: COMPLETE.** Run 2026-09-20T09-53-25-882Z, sealed 2026-09-20T10:02:20Z.

Created 2026-09-20 by the QA agent. Round 3 verified D3, D4 and D16 on `0895d33` and raised **R2**: the editor backup
written when a setup resumes was never cleared, so a later battle exit restored that stale snapshot over newer board
work. The development agent reports the fix in `5500cd2` ("fix: clear editor backups when leaving setup"), which
`main`, `Build` and `Testing` all point at, and which preserves the QA history.

`BattleExit.returnToBoardEditor()` now calls `clearEditorBackup()` on the **setup** branch. The guards below re-check the
defects that depend on the same key, because clearing a backup can remove protection as easily as it removes staleness:

- **D16** — the protection that keeps the user board when a reference setup loads its own board.
- **D10** — the mid-battle reload path that restores the pre-battle board.
- **R1** — editor notices, which share the exit path that changed.

## How the run works

| Item | Setting |
| --- | --- |
| Build under test | Frozen worktree `D:\AI-Workstation\Battleground-builder-retest-5500cd2`, detached at `5500cd2`. `npm run build` (with `tsc --noEmit`) passed. |
| Server | Production preview at `http://127.0.0.1:5231`, started from the worktree. |
| Browser | Visible Chrome, fresh isolated profile, 1440×900. Tracing stopped and discarded at launch. |
| Mission IDs | Batch **B25**: M25-01 = R2, M25-02 = D16 guard, M25-03 = D10 guard, M25-04 = R1 guard. |
| Criteria | The **Retest** section of each defect's `bug.md`, verbatim. |

---

## B25 — Round-4 retest on 5500cd2

### M25-01 — R2 retest: a stale editor backup over newer board work
- **Tests:** `BUG-20260920-0200-R2-stale-editor-backup-overwrites-newer-board` (raised on `0895d33`, mission M24-06).
- **Precondition:** Clean page state with no pending editor backup.
- **Related:** R2, M24-06, M24-04A
- **Checks:**
  1. Running the six steps of the R2 reproduction, the newer board (B2) survives the battle round trip
  2. Leaving a setup does not leave a backup that can overwrite later editor work
  3. Beginning a setup from the editor board still leaves the editor board untouched (control)
- **Status:** PASSED
- **Result:** R2 FIXED on 5500cd2: the backup written when a setup resumes is cleared when the setup is left, so a later battle exit can no longer restore a stale snapshot over newer board work. IMPORTANT side effect recorded for the D16 guard (M25-02): clearing the backup on exit without restoring the board means that after "Resume current setup" on a REFERENCE battle's setup and "Back to board editor", the user board "QA R2 B1" was in neither the draft (which held the 18x18 reference board) nor the backup — the subsequent rename in this mission was therefore applied to the reference board. Carried forward: editor board "QA R2 B2" (18x18, the reference board renamed), named save "QA R2 B1" (36x36).
  - **Check 1 (PASSED):** The six-step R2 reproduction no longer loses newer work. After resuming the reference setup (backup = "QA R2 B1 36x36") and leaving it, the backup was CLEARED; renaming the board on screen to "QA R2 B2" and then loading the Summed roll-over reference battle backed up B2 ("QA R2 B2 18x18") and leaving restored exactly B2 (interactions 6–8). On 0895d33 this sequence restored the stale B1 and discarded B2.
  - **Check 2 (PASSED):** Leaving a setup leaves no backup behind: after "Back to board editor" from the resumed setup, nexus.battle.editor-backup.v1 was absent (interaction 6), and the same held after both control exits (interaction 9). BattleExit now calls clearEditorBackup() on the setup branch.
  - **Check 3 (PASSED):** Control: a setup begun from the editor board kept the draft at "QA R2 B2 18x18 s1" through Begin setup, leaving, Resume current setup and leaving again; the backup written by the resume was cleared on exit (interaction 9).
  - Evidence: `2026-09-20T09-53-25-882Z/M25-01-*` (8 recorded interactions).
  - Diagnostics: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at first load — the known library deprecation, not an application error.

### M25-02 — D16 guard: resuming a reference-battle setup and the editor board
- **Tests:** `BUG-20260919-1525-D16-resume-reference-setup-loses-editor-board` (fixed on `0895d33`, mission M24-04B).
- **Precondition:** A distinctive editor board; a reference battle available.
- **Related:** D16, M24-04B, R2
- **Checks:**
  1. After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  2. Control: the same cycle on a setup begun from the editor board leaves the editor board unchanged
- **Status:** FAILED
- **Result:** D16 REGRESSED by the R2 fix. BattleExit now calls clearEditorBackup() when leaving a setup, which removes the stale-overwrite risk (R2 is fixed, M25-01) but also discards the protection: leaving a resumed reference setup leaves that battle's board in the editor AND deletes the backup, so the user board is unrecoverable unless it was saved by name — a reload no longer restores it. The fix that satisfies both: on leaving a setup, RESTORE the backup into the editor (as combat.leave() does for battles) and then clear it. Carried forward: editor board is the 18x18 "Summed roll-over"; the named save holds "QA D16 R4".
  - **Check 1 (FAILED):** 🔴 D16 HAS REGRESSED on 5500cd2. User board R = "QA D16 R4" (36 × 36, 14 structures), no backup pending. Loading the Summed roll-over reference battle and leaving restored R correctly (the D10 path). "Resume current setup" then loaded "Summed roll-over 18x18" into the editor and backed R up ("QA D16 R4 36x36") — the protection is active while the setup runs, as the builder states. But "Back to board editor" CLEARED the backup without restoring the board: the draft stayed "Summed roll-over 18x18 s1" and the backup key is absent (interaction 3). A page reload no longer recovers it either — the draft was still the 18 × 18 board afterwards, with the status bar back to "Workspace ready…" (interaction 4). On 0895d33 the backup survived the exit and the next load restored R exactly. R is now only in the named save, because this mission saved it by name first; an unsaved board would be gone.
  - **Check 2 (PASSED):** Control: a setup begun from the editor board left the draft untouched ("Summed roll-over 18x18 s1" throughout begin, leave, resume and leave). The backup written by the resume was cleared on exit, and since the setup carries the same board nothing is lost on this path.
  - Evidence: `2026-09-20T09-53-25-882Z/M25-02-*` (5 recorded interactions).
  - Diagnostics: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.

### M25-03 — D10 guard: mid-battle reload and editor board
- **Tests:** `BUG-20260918-1725-D10-mid-battle-reload-loses-editor-edits` (fixed on `6c5c475`).
- **Precondition:** A distinctive editor board R; a reference battle available.
- **Related:** D10, M24-05
- **Checks:**
  1. Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored
  2. After that, edit the board and do a battle round trip: the edit survives
  3. Without a reload, entering and leaving a battle restores R exactly
- **Status:** PASSED
- **Result:** D10 guard PASSED on 5500cd2: combat.leave() still restores the pre-battle board and clears the backup, the mid-battle reload path still restores, and after-reload edits still survive. The new clearEditorBackup() call sits on the setup branch of BattleExit and does not affect the battle path.
  - **Check 1 (PASSED):** With the Summed roll-over reference battle live (draft = the 18 × 18 board, backup = "QA D10 g4 edited"), a page reload opened the editor showing "QA D10 g4 edited" (36 × 36, 14 structures, 6 elements, 5 markers) — identical to the pre-battle board — backup cleared, status "Board loaded" (interaction 5).
  - **Check 2 (PASSED):** After that reload, renaming the board "QA D10 g4 after-reload edit", loading the reference battle and leaving returned exactly that edit (interaction 6).
  - **Check 3 (PASSED):** Normal path: loading the reference battle and leaving restored R = "QA D10 g4 reference" key-for-key (interaction 3), and the later rename "QA D10 g4 edited" survived a further round trip (interaction 4). Disclosed: interaction 1 first recovered a 36 × 36 board with Board files > "Load browser save", because the D16 regression recorded in M25-02 had left the 18 × 18 reference board in the editor.
  - Evidence: `2026-09-20T09-53-25-882Z/M25-03-*` (6 recorded interactions).
  - Diagnostics: Warnings from three.js at the page reloads ("THREE.Clock: This module has been deprecated") — the known library deprecation, not application errors.

### M25-04 — R1 guard: editor notices in the status bar
- **Tests:** `BUG-20260919-1515-R1-editor-notices-masked-by-battle-message` (fixed on `2a7714a`).
- **Precondition:** Board editor.
- **Related:** R1, D4, M24-03
- **Checks:**
  1. Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"
  2. Leaving a setup still shows the pause cue (D4), and leaving a battle still shows its editor notice
  3. The QA core tier stays at 22/22
- **Status:** PASSED
- **Result:** R1 guard PASSED on 5500cd2: editor notices, the D4 setup-exit cue and the battle-exit notice all still appear, and the core tier is unchanged at 22/22.
  - **Check 1 (PASSED):** "Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 1), and a right-drag over the "Operations" building was refused with "Structures cannot overlap. Place them edge to edge to join." while the board stayed at 14 structures (interaction 3). Editor notices are intact.
  - **Check 2 (PASSED):** Leaving a setup showed the D4 pause cue "Battle paused. Resume to continue deployment.", and leaving a live battle showed "Battle paused. Original editor board restored." (interaction 4). Both exit paths still write their own editor notice after the clearEditorBackup() change.
  - **Check 3 (PASSED):** The QA core tier stayed at 22/22 on this commit: 22 missions, 22 PASS, 0 FAIL (testing/reports/RUN-0014-5500cd2.md; the runner assigned RUN-0013, renamed to avoid colliding with the round-3 run).
  - Evidence: `2026-09-20T09-53-25-882Z/M25-04-*` (4 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

---

## Retest report

**Run:** `test-results/live/2026-09-20T09-53-25-882Z` in the frozen worktree `Battleground-builder-retest-5500cd2`,
sealed 2026-09-20T10:02:20Z. Ledger copied to `testing/acceptance/2026-09-20-retest4/`.

**Mission counts (4 missions in B25): 3 PASSED, 1 FAILED, 0 BLOCKED, 0 NOT RUN.**

| # | Verdict on `5500cd2` | Mission | Summary |
| --- | --- | --- | --- |
| R2 | ✅ **FIXED** | M25-01 | Leaving a setup clears the backup, so a later battle exit can no longer restore a stale snapshot; the newer board B2 survived the round trip, and the control is unchanged |
| D10 | ✅ guard passed | M25-03 | Mid-battle reload restores the pre-battle board; after-reload edits survive; normal path exact |
| R1 | ✅ guard passed | M25-04 | Save notice, refused-build reason, the D4 setup-exit cue and the battle-exit notice all present; core tier 22/22 |
| **D16** | 🔴 **REGRESSED** | M25-02 | Leaving a resumed reference setup now clears the backup **without restoring the board**, so the editor keeps the battle's board and the user board is unrecoverable — a reload no longer brings it back |

**Automated on `5500cd2`:** Vitest **426 passed** (55 files) · Python **16 passed** · QA core tier **22/22**
(`testing/reports/RUN-0014-5500cd2.md`; the runner assigned RUN-0013, renamed to avoid colliding with round 3).

**The seesaw, stated plainly.** Three commits have now traded the same two properties on the editor-backup key:

| Commit | Backup after leaving a setup | R2 (stale overwrite) | D16 (user board preserved) |
| --- | --- | --- | --- |
| `0895d33` | kept | 🔴 stale snapshot restored later | ✅ recoverable on next load |
| `5500cd2` | cleared | ✅ fixed | 🔴 board dropped, not recoverable |

**Both hold only if leaving a setup restores the board and then clears the key** — exactly what `combat.leave()` already
does for battles (`restore backup → load into editor → remove key`). The setup-exit path in
`BattleExit.returnToBoardEditor()` should call the same routine instead of `clearEditorBackup()` alone; `restoreEditorBackup()`
in `state/combat.ts` already implements it and is currently used only on page load.

**Recommendation:** not ready for release acceptance. One defect is open — D16 — and the fix is a one-line swap on the
setup-exit path. Everything else in the campaign, including R2, is verified fixed.
