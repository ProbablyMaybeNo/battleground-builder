# Round-4 retest interactions — R2 (run 2026-09-20T09-53-25-882Z, commit 5500cd2)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M25-01 — R2 retest: a stale editor backup over newer board work — **PASSED**

**Outcome:** R2 FIXED on 5500cd2: the backup written when a setup resumes is cleared when the setup is left, so a later battle exit can no longer restore a stale snapshot over newer board work. IMPORTANT side effect recorded for the D16 guard (M25-02): clearing the backup on exit without restoring the board means that after "Resume current setup" on a REFERENCE battle's setup and "Back to board editor", the user board "QA R2 B1" was in neither the draft (which held the 18x18 reference board) nor the backup — the subsequent rename in this mission was therefore applied to the reference board. Carried forward: editor board "QA R2 B2" (18x18, the reference board renamed), named save "QA R2 B1" (36x36).


**Check 1 — PASSED:** Running the six steps of the R2 reproduction, the newer board (B2) survives the battle round trip

The six-step R2 reproduction no longer loses newer work. After resuming the reference setup (backup = "QA R2 B1 36x36") and leaving it, the backup was CLEARED; renaming the board on screen to "QA R2 B2" and then loading the Summed roll-over reference battle backed up B2 ("QA R2 B2 18x18") and leaving restored exactly B2 (interactions 6–8). On 0895d33 this sequence restored the stale B1 and discarded B2.


**Check 2 — PASSED:** Leaving a setup does not leave a backup that can overwrite later editor work

Leaving a setup leaves no backup behind: after "Back to board editor" from the resumed setup, nexus.battle.editor-backup.v1 was absent (interaction 6), and the same held after both control exits (interaction 9). BattleExit now calls clearEditorBackup() on the setup branch.


**Check 3 — PASSED:** Beginning a setup from the editor board still leaves the editor board untouched (control)

Control: a setup begun from the editor board kept the draft at "QA R2 B2 18x18 s1" through Begin setup, leaving, Resume current setup and leaving again; the backup written by the resume was cleared on exit (interaction 9).


### M25-01 interaction 1 — 2026-09-20T09:54:09.503Z

**Step:** Open the app in the fresh profile, then add test content from the Library (teams for the control)

**Expected:** The app loads and the library has the example teams

**Observed:** Loaded; Add test content pressed; state {"draft":"Outpost / Sector 07 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Test board examples added. Undo available."}.


### M25-01 interaction 2 — 2026-09-20T09:54:22.028Z

**Step:** R2 step 1: rename the editor board "QA R2 B1" and press "Save board"; confirm no backup is pending

**Expected:** B1 is the editor board, backup key absent

**Observed:** B1: {"draft":"QA R2 B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.


### M25-01 interaction 3 — 2026-09-20T09:54:30.547Z

**Step:** R2 step 2: load the Summed roll-over reference battle and press "Back to board editor"

**Expected:** The board comes back and the backup is cleared (the D10 path)

**Observed:** During the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA R2 B1 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA R2 B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.


### M25-01 interaction 4 — 2026-09-20T09:54:44.225Z

**Step:** R2 step 3: press "Resume current setup" (the reference battle's setup) and read the draft and backup

**Expected:** The user board is backed up while the setup is active (D16 protection)

**Observed:** After Resume current setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA R2 B1 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.


### M25-01 interaction 5 — 2026-09-20T09:54:49.856Z

**Step:** R2 step 4: press "Back to board editor" to leave that setup, and read the draft and backup

**Expected:** Leaving the setup leaves no backup that could overwrite later work

**Observed:** After leaving the resumed setup: {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


### M25-01 interaction 6 — 2026-09-20T09:54:53.461Z

**Step:** R2 step 5: rename the board on screen "QA R2 B2" (newer editor work)

**Expected:** The draft is B2

**Observed:** B2: {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Board updated"}.


### M25-01 interaction 7 — 2026-09-20T09:55:00.009Z

**Step:** R2 step 6: load the Summed roll-over reference battle again and press "Back to board editor"; read the draft

**Expected:** The newer board B2 survives the battle round trip

**Observed:** During the second battle {"draft":"Summed roll-over 18x18 s1","backup":"QA R2 B2 18x18","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.


### M25-01 interaction 8 — 2026-09-20T09:55:13.576Z

**Step:** Control: begin a setup from the editor board ("QA R2 control"), leave, resume, and leave again, reading the draft and backup each time

**Expected:** A setup begun from the editor board leaves the editor board untouched

**Observed:** Control: in setup {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"QA R2 B2 18x18 s1","backup":"QA R2 B2 18x18","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


**Diagnostics:**

- 2026-09-20T09:54:09.710Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at first load — the known library deprecation, not an application error.
