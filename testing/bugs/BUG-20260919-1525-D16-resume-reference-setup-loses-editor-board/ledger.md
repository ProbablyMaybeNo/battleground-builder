# Retest interactions — D16 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-17 — Board-safety probe: resuming a reference-battle setup replaces the editor board — **FAILED**

**Outcome:** Board-safety probe: "Resume current setup" on a reference-battle setup replaces the editor draft with that battle's board and writes no editor backup, so leaving the setup strips the user board from the draft (recoverable only if it was saved by name). Reproduced 3× during M22-09 and once here, with a clean control. Verified as PRE-EXISTING at 7abdfb7 by an out-of-session probe, so it is not a regression from the D1–D15 fixes and is not covered by D10, whose retest (M22-10) passes. Recommend a new defect for the builder. Carried forward: editor board "QA Retest D17 user board" (36 × 36, 14 structures) restored; setup "QA Retest D17 control" paused.


**Check 1 — FAILED:** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it

🔴 CONFIRMED (pre-existing, outside D1–D15). User board "QA Retest D17 user board" (36 × 36, 14 structures), also stored as the named save. Loading the Summed roll-over reference battle put the user board in the backup key and the 18 × 18 board in the draft; "Back to board editor" correctly restored it (the D10 path, interaction 2). Then "Resume current setup" — which resumes the REFERENCE battle's setup — loaded "Summed roll-over 18x18 s1" into the editor draft with backup = null, and "Back to board editor" left it there (interaction 3): the user board is gone from the draft with no backup, recoverable only from the named save ("Load browser save" restored it, interaction 4). NOT A REGRESSION: an out-of-session comparison probe against the 7abdfb7 build (preview on port 5232, fresh profile, same click path) reproduced it exactly — draft "Summed roll-over 18x18 s1", backup null after resuming and leaving — so the behaviour predates 6c5c475 and is the likely cause of the campaign's B16 / M17-01A board incident that D10 was thought to explain.


**Check 2 — PASSED:** Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged

Control (interaction 5): a setup begun from the editor board ("QA Retest D17 control", Team Alpha + Team Bravo) kept the editor board at "QA Retest D17 user board 36x36 s14" in the setup, after "Back to board editor", after "Resume current setup" and after leaving again, with no backup written. The board switch only happens when the resumed setup belongs to a battle that carries its own board.


### M22-17 interaction 1 — 2026-09-19T22:25:52.038Z

**Step:** Recorded setup: rename the editor board "QA Retest D17 user board" and press "Save board" so it can be recovered

**Expected:** A distinctive user board, also stored as the named save

**Observed:** Rename renamed; board {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}; named save "QA Retest D17 user board".


### M22-17 interaction 2 — 2026-09-19T22:26:00.719Z

**Step:** Load the Summed roll-over reference battle, then press "Back to board editor"

**Expected:** The user board is restored when leaving the battle (the D10 path)

**Observed:** Load pressed; during battle {"draft":"Summed roll-over 18x18 s1","backup":"QA Retest D17 user board 36x36","brand":"LIVE BATTLE"}; after leaving {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}.


### M22-17 interaction 3 — 2026-09-19T22:26:12.542Z

**Step:** Press "Resume current setup" (which resumes the reference battle's setup), read the editor draft and backup, then press "Back to board editor" and read them again

**Expected:** The editor still holds the user board, or a backup exists to restore it

**Observed:** Resume visible true; during the resumed setup {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BATTLE SETUP"}; after "Back to board editor" {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR"}.


### M22-17 interaction 4 — 2026-09-19T22:26:20.292Z

**Step:** Recovery: Board panel > "Board files" > "Load browser save" to bring the user board back

**Expected:** The named save restores the user board

**Observed:** Load browser save pressed: {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}.


### M22-17 interaction 5 — 2026-09-19T22:26:28.726Z

**Step:** Control: begin a setup from the editor board (Team Alpha + Team Bravo, name "QA Retest D17 control"), leave with "Back to board editor", "Resume current setup", then leave again; read the editor board each time

**Expected:** A setup begun from the editor board leaves the editor board unchanged

**Observed:** Control: in setup {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BATTLE SETUP"}; after leaving {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}; after resume {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BATTLE SETUP"}; after leaving again {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}.
