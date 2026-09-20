# Round-5 retest interactions — D16 (run 2026-09-20T18-19-30-791Z, commit d1e4646)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M26-01 — D16 retest: resuming a reference-battle setup and the editor board — **PASSED**

**Outcome:** D16 FIXED on d1e4646. BattleExit now calls restoreEditorBackup() before clearEditorBackup() on the setup-exit path, so leaving a resumed reference setup puts the user board back in the editor immediately and leaves no pending backup — the user board is preserved without a reload, and no stale snapshot remains. Carried forward: editor board "QA D16 R5" (36 × 36), setup "QA D16 R5 control" paused, no backup pending.


**Check 1 — PASSED:** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it

🟢 D16 is fixed, by the first branch of the criterion — the editor holds the user board again. Board R = "QA D16 R5" (36 × 36, 14 structures), no backup pending. "Resume current setup" on the reference battle's setup loaded "Summed roll-over 18x18" into the editor and backed R up ("QA D16 R5 36x36", interaction 3). "Back to board editor" then RESTORED R into the editor — draft "QA D16 R5 36x36 s14" — and cleared the backup, with the status bar showing the D4 cue "Battle paused. Resume to continue deployment." (interaction 4). A page reload left the board unchanged ("QA D16 R5 36x36 s14", no backup), so nothing stale is waiting to be applied (interaction 5). On 5500cd2 the editor kept the 18 × 18 board and the board was unrecoverable; on 0895d33 it needed a reload to come back.


**Check 2 — PASSED:** Control: the same cycle on a setup begun from the editor board leaves the editor board unchanged

Control: a setup begun from the editor board ("QA D16 R5 control") kept the draft at "QA D16 R5 36x36 s14" through Begin setup, leaving, Resume current setup and leaving again; the backup written by the resume was restored and cleared on exit, leaving no pending key (interaction 6).


### M26-01 interaction 1 — 2026-09-20T18:20:03.543Z

**Step:** Open the app in the fresh profile, add test content from the Library, rename the board "QA D16 R5" and press "Save board"

**Expected:** A distinctive user board with no backup pending

**Observed:** Add test content pressed; rename renamed; R = {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.


### M26-01 interaction 2 — 2026-09-20T18:20:23.471Z

**Step:** Load the Summed roll-over reference battle and press "Back to board editor" (the D10 path)

**Expected:** The user board comes back and the backup is cleared

**Observed:** During the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 R5 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.


### M26-01 interaction 3 — 2026-09-20T18:20:37.120Z

**Step:** Press "Resume current setup" (the reference battle's setup) and read the draft and backup

**Expected:** The setup board loads and the user board is protected

**Observed:** After Resume current setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 R5 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.


### M26-01 interaction 4 — 2026-09-20T18:20:42.734Z

**Step:** Press "Back to board editor" and read the draft, the backup and the status bar

**Expected:** The editor holds the user board again

**Observed:** After leaving the resumed reference setup: {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


### M26-01 interaction 5 — 2026-09-20T18:20:46.461Z

**Step:** Reload the page and read the draft again

**Expected:** The board is stable across a reload (no stale restore, no loss)

**Observed:** After a reload: {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Workspace ready. Open Board to start a blank sector."}.


### M26-01 interaction 6 — 2026-09-20T18:20:50.907Z

**Step:** Control: begin a setup from the editor board ("QA D16 R5 control"), leave, resume and leave again

**Expected:** A setup begun from the editor board leaves the editor board unchanged

**Observed:** Control: in setup {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"QA D16 R5 36x36 s14","backup":"QA D16 R5 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


**Diagnostics:**

- 2026-09-20T18:20:03.794Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.

- 2026-09-20T18:20:46.678Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** Two warnings, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the reference-battle load and the page reload — the known library deprecation, not application errors.
