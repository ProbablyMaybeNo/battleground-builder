# Round-2 retest interactions — D16 (run 2026-09-20T01-47-13-552Z, commit 0895d33)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M24-04 — D16 retest: resuming a reference-battle setup and the editor board — **BLOCKED**

**Outcome:** Operator harness error at interaction 1: the Board panel was clicked while a battle setup was still active, so the rail button was disabled. Re-run as M24-04A, which leaves the setup first.


**Check 1 — NOT ASSESSED:** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it


**Check 2 — NOT ASSESSED:** Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged


### M24-04 interaction 1 — 2026-09-20T01:56:01.278Z

**Step:** Recorded setup: rename the editor board "QA D16 user board" and press "Save board" so it can be recovered

**Expected:** A distinctive user board, also stored as the named save

**Observed:** Harness error, not an application fault: the mission began while the "QA D3 A" battle setup was still active (resumed at the end of M24-02), and the editor rail is disabled during setup, so the first step's click on "Toggle Board panel" timed out on a disabled button. Nothing was changed.

**Action error:** TimeoutError: locator.click: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for getByRole('button', { name: 'Toggle Board panel', exact: true })[22m
[2m    - locator resolved to <button class="" disabled title="Board" aria-expanded="false" aria-label="Toggle Board panel" aria-controls="worksp


## M24-04A — D16 retest: resuming a reference-battle setup and the editor board (re-run of M24-04) — **BLOCKED**

**Outcome:** Blocked on its precondition: a stale editor backup from an earlier setup resume was already present, which contaminated the board-safety evidence (it caused a rename to be lost before the reference-setup path was even exercised). Re-run cleanly as M24-04B; the stale-backup behaviour itself is isolated in the new probe M24-06. The control part of this run did behave correctly: a setup begun from the editor board left the draft unchanged through begin, leave, resume and leave.


**Check 1 — NOT ASSESSED:** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it


**Check 2 — NOT ASSESSED:** Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged


### M24-04A interaction 1 — 2026-09-20T01:56:34.422Z

**Step:** Recorded setup: press "Back to board editor" so the editor rail is enabled again

**Expected:** The board editor is active

**Observed:** Left the active setup: {"brand":"BOARD EDITOR","railEnabled":true}.


### M24-04A interaction 2 — 2026-09-20T01:56:38.033Z

**Step:** Recorded setup: rename the editor board "QA D16 user board" and press "Save board" so it can be recovered

**Expected:** A distinctive user board, also stored as the named save

**Observed:** Rename renamed; board {"draft":"QA D16 user board 36x36 s14","backup":"Outpost / Sector 07 36x36","brand":"BOARD EDITOR"}; named save "QA D16 user board".


### M24-04A interaction 3 — 2026-09-20T01:56:46.707Z

**Step:** Load the Summed roll-over reference battle, then press "Back to board editor"

**Expected:** The user board is restored when leaving the battle (the D10 path)

**Observed:** Load pressed; during battle {"draft":"Summed roll-over 18x18 s1","backup":"Outpost / Sector 07 36x36","brand":"LIVE BATTLE"}; after leaving {"draft":"Outpost / Sector 07 36x36 s14","backup":null,"brand":"BOARD EDITOR"}.


### M24-04A interaction 4 — 2026-09-20T01:56:59.978Z

**Step:** Press "Resume current setup" (which resumes the reference battle's setup), read the editor draft and backup, then press "Back to board editor" and read them again

**Expected:** The editor still holds the user board, or a backup exists to restore it

**Observed:** Resume visible true; during the resumed setup {"draft":"Summed roll-over 18x18 s1","backup":"Outpost / Sector 07 36x36","brand":"BATTLE SETUP"}; after "Back to board editor" {"draft":"Summed roll-over 18x18 s1","backup":"Outpost / Sector 07 36x36","brand":"BOARD EDITOR"}.


### M24-04A interaction 5 — 2026-09-20T01:57:07.758Z

**Step:** Recovery: Board panel > "Board files" > "Load browser save" to bring the user board back

**Expected:** The named save restores the user board

**Observed:** Load browser save pressed: {"draft":"QA D16 user board 36x36 s14","backup":"Outpost / Sector 07 36x36","brand":"BOARD EDITOR"}.


### M24-04A interaction 6 — 2026-09-20T01:57:16.215Z

**Step:** Control: begin a setup from the editor board (Team Alpha + Team Bravo, name "QA D16 control"), leave with "Back to board editor", "Resume current setup", then leave again; read the editor board each time

**Expected:** A setup begun from the editor board leaves the editor board unchanged

**Observed:** Precondition violated, so this run cannot give a clean D16 verdict — but what it recorded matters. At mission start the editor backup key already held "Outpost / Sector 07 36x36", a STALE snapshot written by the earlier setup resume (BattlePanel now calls protectEditorBoard()) and never cleared when that setup was left. Consequences observed here: (1) renaming the board to "QA D16 user board" and saving it did not clear that stale backup; (2) loading the reference battle did not refresh it, because backupEditor() only writes when the key is absent; (3) "Back to board editor" then restored the STALE board, so the editor draft became "Outpost / Sector 07" and the "QA D16 user board" rename was lost from the draft (recovered only from the named save). Afterwards the reference-setup path left the 18x18 board in the editor with a backup present. A clean sequence is run in M24-04B, and the stale-backup loss is isolated in M24-06.


## M24-04B — D16 retest: resuming a reference-battle setup (clean re-run of M24-04A) — **PASSED**

**Outcome:** D16 FIXED for data safety on 0895d33: resuming a reference battle's setup now backs the user board up (BattlePanel.protectEditorBoard) and the next page load restores it, so the board is no longer lost. Two caveats recorded: (1) the editor keeps showing the battle board until a reload, with no on-screen cue; (2) the backup left behind is not cleared when the setup is left, which causes the new regression R2 (M24-06) where a later battle exit restores that stale snapshot over newer work. Carried forward: editor board "QA D16 clean R", setup "QA D16 control" paused, backup pending.


**Check 1 — PASSED:** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it

Criterion met by its second branch ("or a backup exists to restore it"), with a residual gap. Board R = "QA D16 clean R" (36 × 36, 14 structures), no backup pending. "Resume current setup" on the reference battle's setup loaded "Summed roll-over 18x18" into the editor AND backed R up (backup = "QA D16 clean R 36x36") — at 7abdfb7 and 6c5c475 no backup was written and R was simply gone. "Back to board editor" left the 18x18 board in the editor with the backup still present, and a page reload then restored R exactly ("QA D16 clean R 36x36 s14", backup cleared, notice "Board loaded"). So the user board is no longer lost. Residual gap, reported as an observation rather than a failure: until the next page load the editor still shows the battle board, and edits made there are discarded when the backup is restored — see the new regression R2 in M24-06.


**Check 2 — PASSED:** Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged

Control: a setup begun from the editor board ("QA D16 control") kept the draft at "QA D16 clean R 36x36 s14" through Begin setup, "Back to board editor", "Resume current setup" and leaving again. Beginning a setup writes no backup; resuming writes one of the same board, which is harmless here.


### M24-04B interaction 1 — 2026-09-20T02:02:28.212Z

**Step:** Recorded setup: rename the editor board "QA D16 clean R", press "Save board", and confirm no backup is pending

**Expected:** A distinctive board R with a clean backup key

**Observed:** R: {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.


### M24-04B interaction 2 — 2026-09-20T02:02:36.729Z

**Step:** Load the Summed roll-over reference battle, then press "Back to board editor" (the D10 path)

**Expected:** Leaving the battle restores R and clears the backup

**Observed:** During the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 clean R 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.


### M24-04B interaction 3 — 2026-09-20T02:02:50.382Z

**Step:** Press "Resume current setup" (the reference battle's setup) and read the draft and backup

**Expected:** The user board is backed up before the setup board loads

**Observed:** After Resume current setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 clean R 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.


### M24-04B interaction 4 — 2026-09-20T02:02:56.033Z

**Step:** Press "Back to board editor" and read the draft, the backup and the status bar

**Expected:** The editor holds R again, or a backup of R exists with a way to restore it

**Observed:** After leaving the resumed reference setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 clean R 36x36","brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


### M24-04B interaction 5 — 2026-09-20T02:02:59.662Z

**Step:** Reload the page and read the draft (the D10 restore-on-load path)

**Expected:** Records whether the backed-up user board comes back on the next load

**Observed:** After a reload: {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board loaded"}.


### M24-04B interaction 6 — 2026-09-20T02:03:04.136Z

**Step:** Control: begin a setup from the editor board ("QA D16 control"), leave, resume, and leave again, reading the draft each time

**Expected:** A setup begun from the editor board leaves the editor board unchanged

**Observed:** Control: in setup {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"QA D16 clean R 36x36 s14","backup":"QA D16 clean R 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"QA D16 clean R 36x36 s14","backup":"QA D16 clean R 36x36","brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


**Diagnostics:**

- 2026-09-20T02:02:59.887Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.
