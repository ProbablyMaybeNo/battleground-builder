# Round-3 retest interactions — R2 (run 2026-09-20T01-47-13-552Z, commit 0895d33)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M24-06 — Board-safety probe: a stale editor backup from a setup resume is restored over newer edits — **FAILED**

**Outcome:** 🔴 NEW REGRESSION (R2) from the D16 fix. protectEditorBoard() (BattlePanel restore() and resumeCurrent()) writes nexus.battle.editor-backup.v1 so the user board is not lost when a setup loads its own board — but nothing clears that backup when the setup is left, and backupEditor() will not refresh an existing key. A later battle exit therefore restores the stale snapshot over newer editor work: B2 was replaced by B1, reproduced cleanly here and independently in M24-04A. Suggested direction: clear the backup when leaving a setup (as combat.leave() does for battles), or make the backup an explicit stack/timestamped record so a newer draft is never overwritten by an older snapshot. Carried forward: editor board "QA D16 probe B1" (36x36), no backup pending.


**Check 1 — FAILED:** Beginning and leaving a setup does not leave a backup that can overwrite later editor work

🔴 CONFIRMED. Beginning a setup from the editor board writes no backup and is safe (interactions 3–4: backup stayed null, the draft stayed "QA D16 probe B0"). But RESUMING a setup does write one and nothing clears it: "Resume current setup" (which after a reference battle resumes the reference setup) backed up "QA D16 probe B1 36x36" and loaded "Summed roll-over 18x18" into the editor (interaction 7), and "Back to board editor" left BOTH the 18x18 board in the draft AND the backup in place (interaction 8). The backup then cannot be refreshed, because backupEditor() only writes when the key is absent.


**Check 2 — FAILED:** An edit made after that setup survives loading and leaving a battle

🔴 CONFIRMED data loss. With that stale backup pending, renaming the board "QA D16 probe B2" (interaction 9) and then loading the Summed roll-over reference battle and pressing "Back to board editor" (interaction 10) restored the STALE backup: the draft became "QA D16 probe B1 36x36" and the backup was cleared, so the newer B2 work was silently discarded. The same mechanism cost the "QA D16 user board" rename in M24-04A.


### M24-06 interaction 1 — 2026-09-20T01:59:16.960Z

**Step:** Recorded setup: reload the page so any pending backup is restored and cleared, then read the draft and backup keys

**Expected:** A clean state with no editor backup pending

**Observed:** After the reload: {"draft":"Outpost / Sector 07 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 user board"}.


### M24-06 interaction 2 — 2026-09-20T01:59:21.413Z

**Step:** Rename the editor board "QA D16 probe B0" and press "Save board"

**Expected:** B0 is the editor board and the named save

**Observed:** B0: {"draft":"QA D16 probe B0 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 probe B0"} (rename renamed).


### M24-06 interaction 3 — 2026-09-20T01:59:29.966Z

**Step:** Open the Battle panel and press "Begin setup" with Team Alpha + Team Bravo (no deployment needed), then read the backup key

**Expected:** Starting a setup writes an editor backup

**Observed:** Begin setup pressed: {"draft":"QA D16 probe B0 36x36 s14","backup":null,"brand":"BATTLE SETUP","named":"QA D16 probe B0"}.


### M24-06 interaction 4 — 2026-09-20T01:59:38.316Z

**Step:** Press "Back to board editor" to leave the setup, and read the draft and backup keys

**Expected:** Leaving the setup should not leave a backup that can overwrite later work

**Observed:** After leaving the setup: {"draft":"QA D16 probe B0 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 probe B0"}.


### M24-06 interaction 5 — 2026-09-20T01:59:41.854Z

**Step:** Rename the editor board "QA D16 probe B1" (newer editor work)

**Expected:** The editor board is B1 while the backup still holds B0

**Observed:** B1: {"draft":"QA D16 probe B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 probe B0"} (rename renamed).


### M24-06 interaction 6 — 2026-09-20T01:59:48.403Z

**Step:** Load the Summed roll-over reference battle, then press "Back to board editor", and read the draft

**Expected:** The newer board B1 survives the battle round trip

**Observed:** Load pressed; during the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 probe B1 36x36","brand":"LIVE BATTLE","named":"QA D16 probe B0"}; after "Back to board editor" {"draft":"QA D16 probe B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 probe B0"}.


### M24-06 interaction 7 — 2026-09-20T02:00:49.492Z

**Step:** Press "Resume current setup" for the paused "QA D16 probe setup" (this is the path that calls protectEditorBoard), then read the draft and backup

**Expected:** Resuming backs up the current editor board

**Observed:** Resume current setup (visible true): {"draft":"Summed roll-over 18x18","backup":"QA D16 probe B1 36x36","brand":"BATTLE SETUP"}.


### M24-06 interaction 8 — 2026-09-20T02:00:55.119Z

**Step:** Press "Back to board editor" to leave that setup, and read the draft and backup

**Expected:** Leaving the setup should not leave a stale backup behind

**Observed:** After leaving the resumed setup: {"draft":"Summed roll-over 18x18","backup":"QA D16 probe B1 36x36","brand":"BOARD EDITOR"}.


### M24-06 interaction 9 — 2026-09-20T02:00:58.632Z

**Step:** Rename the editor board "QA D16 probe B2" (newer editor work after the setup)

**Expected:** The editor board is B2

**Observed:** B2: {"draft":"QA D16 probe B2 18x18","backup":"QA D16 probe B1 36x36","brand":"BOARD EDITOR"} (rename renamed).


### M24-06 interaction 10 — 2026-09-20T02:01:05.195Z

**Step:** Load the Summed roll-over reference battle and press "Back to board editor"; read the draft

**Expected:** The newer board B2 survives the battle round trip

**Observed:** Load pressed; during the battle {"draft":"Summed roll-over 18x18","backup":"QA D16 probe B1 36x36","brand":"LIVE BATTLE"}; after leaving {"draft":"QA D16 probe B1 36x36","backup":null,"brand":"BOARD EDITOR"}.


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
