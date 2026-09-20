# Live retest round 5 — D16, with R2, D10 and R1 guards, on `d1e4646`

**Status: IN PROGRESS.**

Created 2026-09-20 by the QA agent. Round 4 verified R2 on `5500cd2` but found that the same change reopened **D16**:
leaving a resumed setup cleared the editor backup without restoring the board. The development agent reports the fix in
`d1e4646` ("fix: restore protected board when leaving setup"), which adds `restoreEditorBackup()` before
`clearEditorBackup()` on the setup-exit path — the sequence QA suggested. `main`, `Build` and `Testing` all point at it,
and the QA history is preserved.

This packet re-runs the **whole B25 set**, because the two properties have traded places twice already: D16 (the user
board survives) and R2 (no stale snapshot overwrites newer work) must now hold **together**, with D10 and R1 unchanged.

## How the run works

| Item | Setting |
| --- | --- |
| Build under test | Frozen worktree `D:\AI-Workstation\Battleground-builder-retest-d1e4646`, detached at `d1e4646`. `npm run build` (with `tsc --noEmit`) passed. |
| Server | Production preview at `http://127.0.0.1:5231`, started from the worktree. |
| Browser | Visible Chrome, fresh isolated profile, 1440×900. Tracing stopped and discarded at launch. |
| Mission IDs | Batch **B26**: M26-01 = D16, M26-02 = R2, M26-03 = D10 guard, M26-04 = R1 guard. |
| Criteria | The **Retest** section of each defect's `bug.md`, verbatim. |

---

## B26 — Round-5 retest on d1e4646

### M26-01 — D16 retest: resuming a reference-battle setup and the editor board
- **Tests:** `BUG-20260919-1525-D16-resume-reference-setup-loses-editor-board` (reopened on `5500cd2`, mission M25-02).
- **Precondition:** A distinctive editor board with no backup pending; a reference battle available.
- **Related:** D16, M25-02, M24-04B
- **Checks:**
  1. After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  2. Control: the same cycle on a setup begun from the editor board leaves the editor board unchanged
- **Status:** PASSED
- **Result:** D16 FIXED on d1e4646. BattleExit now calls restoreEditorBackup() before clearEditorBackup() on the setup-exit path, so leaving a resumed reference setup puts the user board back in the editor immediately and leaves no pending backup — the user board is preserved without a reload, and no stale snapshot remains. Carried forward: editor board "QA D16 R5" (36 × 36), setup "QA D16 R5 control" paused, no backup pending.
  - **Check 1 (PASSED):** 🟢 D16 is fixed, by the first branch of the criterion — the editor holds the user board again. Board R = "QA D16 R5" (36 × 36, 14 structures), no backup pending. "Resume current setup" on the reference battle's setup loaded "Summed roll-over 18x18" into the editor and backed R up ("QA D16 R5 36x36", interaction 3). "Back to board editor" then RESTORED R into the editor — draft "QA D16 R5 36x36 s14" — and cleared the backup, with the status bar showing the D4 cue "Battle paused. Resume to continue deployment." (interaction 4). A page reload left the board unchanged ("QA D16 R5 36x36 s14", no backup), so nothing stale is waiting to be applied (interaction 5). On 5500cd2 the editor kept the 18 × 18 board and the board was unrecoverable; on 0895d33 it needed a reload to come back.
  - **Check 2 (PASSED):** Control: a setup begun from the editor board ("QA D16 R5 control") kept the draft at "QA D16 R5 36x36 s14" through Begin setup, leaving, Resume current setup and leaving again; the backup written by the resume was restored and cleared on exit, leaving no pending key (interaction 6).
  - Evidence: `2026-09-20T18-19-30-791Z/M26-01-*` (6 recorded interactions).
  - Diagnostics: Two warnings, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the reference-battle load and the page reload — the known library deprecation, not application errors.

### M26-02 — R2 retest: a stale editor backup over newer board work
- **Tests:** `BUG-20260920-0200-R2-stale-editor-backup-overwrites-newer-board` (fixed on `5500cd2`, mission M25-01).
- **Precondition:** Clean page state with no pending editor backup.
- **Related:** R2, M25-01, M24-06
- **Checks:**
  1. Running the six steps of the R2 reproduction, the newer board survives the battle round trip
  2. Leaving a setup does not leave a backup that can overwrite later editor work
  3. Beginning a setup from the editor board still leaves the editor board untouched (control)
- **Status:** PASSED
- **Result:** R2 REMAINS FIXED on d1e4646, and the restore-then-clear order closes D16 without reopening it. The six-step reproduction preserves newer editor work end to end, and every setup and battle exit in the mission left the backup key absent with the correct board in the editor. Carried forward: editor board "QA R2b B2" (36 × 36, 14 structures), setup "QA R2b control" paused, no backup pending.
  - **Check 1 (PASSED):** 🟢 R2 stays fixed, and D16 is satisfied on the same interaction. Interaction 5 is the whole finding: leaving the resumed reference setup RESTORED B1 into the editor ("QA R2b B1 36x36 s14") AND left no backup (backup null) — the two properties that the previous three commits traded against each other. The newer board B2 then survived the second battle round trip untouched: during the battle the draft was the 18 × 18 reference board with backup "QA R2b B2 36x36"; after "Back to board editor" the draft was "QA R2b B2 36x36 s14" with the notice "Battle paused. Original editor board restored." (interaction 7). On 0895d33 this step restored the stale B1 and discarded B2.
  - **Check 2 (PASSED):** Every setup exit in the mission left the backup key absent. After "Resume current setup" the key held "QA R2b B1 36x36" (interaction 4); after "Back to board editor" it was null and the editor held B1 again (interaction 5). The board was then renamed to B2 and a second battle round trip restored B2, not B1 (interaction 7) — the direct proof that no stale snapshot survived the setup exit. The control cycle ended the same way, backup null (interaction 8).
  - **Check 3 (PASSED):** Control: a setup begun from the editor board ("QA R2b control") left the draft at "QA R2b B2 36x36 s14" through Begin setup, leaving, Resume current setup and leaving again; the resume wrote the backup and the exit restored and cleared it, ending with no pending key (interaction 8).
  - Evidence: `2026-09-20T18-19-30-791Z/M26-02-*` (8 recorded interactions).
  - Diagnostics: No console errors in this mission.

### M26-03 — D10 guard: mid-battle reload and editor board
- **Tests:** `BUG-20260918-1725-D10-mid-battle-reload-loses-editor-edits`.
- **Precondition:** A distinctive editor board R; a reference battle available.
- **Related:** D10, M25-03
- **Checks:**
  1. Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored
  2. After that, edit the board and do a battle round trip: the edit survives
  3. Without a reload, entering and leaving a battle restores R exactly
- **Status:** PASSED
- **Result:** D10 guard passes on d1e4646. All three board-preservation paths are exact: mid-battle reload, after-reload edit round trip, and the normal battle exit. Every battle load wrote the current board to the backup key and every exit restored it and cleared the key, which is the same lifecycle the D16 fix now applies to setup exits. Carried forward: editor board "QA D10 g5 after-reload edit" (36 × 36), no backup pending.
  - **Check 1 (PASSED):** Reference board R = "QA D10 g5 edited" (36 × 36, 14 structures, 6 elements, 5 markers). Loading the Summed roll-over battle put the 18 × 18 board in the draft and R in the backup key; reloading the page mid-battle brought the editor back to BOARD EDITOR holding R, byte-identical to the pre-battle serialisation (identical: true), with the backup cleared and the status bar reading "Board loaded" (interaction 5). No prompt was needed because the board itself was restored.
  - **Check 2 (PASSED):** After that reload the board was renamed "QA D10 g5 after-reload edit" and taken through a full battle round trip. During the battle the backup held the after-reload edit, and leaving restored exactly that board (identical: true) — no stale snapshot displaced it (interaction 6).
  - **Check 3 (PASSED):** Without any reload, loading the reference battle and pressing "Back to board editor" restored R byte-identically (identical: true, interaction 3), and the same round trip after renaming to "QA D10 g5 edited" preserved the edit exactly (interaction 4).
  - Evidence: `2026-09-20T18-19-30-791Z/M26-03-*` (6 recorded interactions).
  - Diagnostics: Two warnings, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js on the two battle loads — the known library deprecation, not application errors.

### M26-04 — R1 guard: editor notices in the status bar
- **Tests:** `BUG-20260919-1515-R1-editor-notices-masked-by-battle-message`.
- **Precondition:** Board editor.
- **Related:** R1, D4, M25-04
- **Checks:**
  1. Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"
  2. Leaving a setup still shows the pause cue (D4), and leaving a battle still shows its editor notice
  3. The QA core tier stays at 22/22
- **Status:** PASSED
- **Result:** R1 guard passes on d1e4646. Status-bar messages stay specific on all four paths exercised — save, refused build, setup exit and battle exit — and the core tier holds at 22/22. The camera calibration needed for the build drag verified at three probe cells before use.
  - **Check 1 (PASSED):** "Save board" showed its own notice, "Board saved in this browser. Export JSON for a portable copy." (interaction 1) — not the generic battle message that R1 was about. A right-drag build from 22,12 to 24,14 across the "Operations" building was refused with the specific reason "Structures cannot overlap. Place them edge to edge to join.", and the structure count was unchanged at 14 (interaction 3), so the refusal was real and its reason reached the status bar.
  - **Check 2 (PASSED):** Leaving a setup begun from the editor board showed the D4 cue "Battle paused. Resume to continue deployment."; loading the Summed roll-over battle and leaving it showed the battle-exit notice "Battle paused. Original editor board restored." (interaction 4). The two exits keep their distinct messages, which is what R1 collapsed.
  - **Check 3 (PASSED):** The QA core tier on this commit ran 22 missions: 22 passed, 0 failed, 0 blocked, 0 skipped (node testing/scripts/run.mjs --tier core against d1e4646, report preserved as testing/reports/RUN-0015-d1e4646.md).
  - Evidence: `2026-09-20T18-19-30-791Z/M26-04-*` (4 recorded interactions).
  - Diagnostics: No console errors in this mission.

---

## Retest report

**All four missions PASSED. D16 is fixed, and it is fixed without reopening R2 — the seesaw is over.**

| # | Verdict | Mission | Evidence |
| --- | --- | --- | --- |
| **D16** | ✅ **fixed** | M26-01 | Leaving a resumed reference setup restores the user board into the editor immediately and clears the backup; a reload changes nothing |
| **R2** | ✅ stays fixed | M26-02 | The six-step reproduction preserves the newer board B2; every exit left the backup key absent |
| **D10** | ✅ guard passed | M26-03 | Mid-battle reload, after-reload edit and the normal round trip all restore the board byte-identically |
| **R1** | ✅ guard passed | M26-04 | Save, refused-build, setup-exit and battle-exit notices all specific; core tier 22/22 |

The decisive observation is M26-02 interaction 5 and M26-01 interaction 4, which are the same moment in two missions:
leaving a resumed setup now **restores the board and then clears the key**, so both properties hold at once.

| Commit | Backup after leaving a setup | R2 (stale overwrite) | D16 (user board preserved) |
| --- | --- | --- | --- |
| `0895d33` | kept | 🔴 restored later over newer work | ✅ recoverable, but only after a reload |
| `5500cd2` | cleared | ✅ fixed | 🔴 board dropped, unrecoverable |
| `d1e4646` | restored, then cleared | ✅ fixed | ✅ restored immediately, no reload needed |

Automated suites on this commit: Vitest **426 passed** (55 files), Python **16 passed**, QA core tier **22/22**
(`testing/reports/RUN-0015-d1e4646.md`).

No console errors were recorded in any mission. The only diagnostics were four `THREE.Clock` deprecation warnings from
three.js on battle loads and page reloads — a library deprecation, not application errors.

**Nothing from the live acceptance campaign remains open.**
