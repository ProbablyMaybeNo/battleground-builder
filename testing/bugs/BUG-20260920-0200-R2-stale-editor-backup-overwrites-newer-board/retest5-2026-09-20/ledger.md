# Round-5 retest interactions — R2 (run 2026-09-20T18-19-30-791Z, commit d1e4646)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M26-02 — R2 retest: a stale editor backup over newer board work — **PASSED**

**Outcome:** R2 REMAINS FIXED on d1e4646, and the restore-then-clear order closes D16 without reopening it. The six-step reproduction preserves newer editor work end to end, and every setup and battle exit in the mission left the backup key absent with the correct board in the editor. Carried forward: editor board "QA R2b B2" (36 × 36, 14 structures), setup "QA R2b control" paused, no backup pending.


**Check 1 — PASSED:** Running the six steps of the R2 reproduction, the newer board survives the battle round trip

🟢 R2 stays fixed, and D16 is satisfied on the same interaction. Interaction 5 is the whole finding: leaving the resumed reference setup RESTORED B1 into the editor ("QA R2b B1 36x36 s14") AND left no backup (backup null) — the two properties that the previous three commits traded against each other. The newer board B2 then survived the second battle round trip untouched: during the battle the draft was the 18 × 18 reference board with backup "QA R2b B2 36x36"; after "Back to board editor" the draft was "QA R2b B2 36x36 s14" with the notice "Battle paused. Original editor board restored." (interaction 7). On 0895d33 this step restored the stale B1 and discarded B2.


**Check 2 — PASSED:** Leaving a setup does not leave a backup that can overwrite later editor work

Every setup exit in the mission left the backup key absent. After "Resume current setup" the key held "QA R2b B1 36x36" (interaction 4); after "Back to board editor" it was null and the editor held B1 again (interaction 5). The board was then renamed to B2 and a second battle round trip restored B2, not B1 (interaction 7) — the direct proof that no stale snapshot survived the setup exit. The control cycle ended the same way, backup null (interaction 8).


**Check 3 — PASSED:** Beginning a setup from the editor board still leaves the editor board untouched (control)

Control: a setup begun from the editor board ("QA R2b control") left the draft at "QA R2b B2 36x36 s14" through Begin setup, leaving, Resume current setup and leaving again; the resume wrote the backup and the exit restored and cleared it, ending with no pending key (interaction 8).


### M26-02 interaction 1 — 2026-09-20T18:21:42.026Z

**Step:** Read the starting state (the app is already open and the library already has the test content from M26-01)

**Expected:** A clean editor state with no pending backup

**Observed:** Starting state: {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


### M26-02 interaction 2 — 2026-09-20T18:21:43.162Z

**Step:** R2 step 1: rename the editor board "QA R2b B1" and press "Save board"; confirm no backup is pending

**Expected:** B1 is the editor board, backup key absent

**Observed:** B1: {"draft":"QA R2b B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.


### M26-02 interaction 3 — 2026-09-20T18:21:51.668Z

**Step:** R2 step 2: load the Summed roll-over reference battle and press "Back to board editor"

**Expected:** The board comes back and the backup is cleared (the D10 path)

**Observed:** During the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA R2b B1 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA R2b B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.


### M26-02 interaction 4 — 2026-09-20T18:22:05.256Z

**Step:** R2 step 3: press "Resume current setup" (the reference battle's setup) and read the draft and backup

**Expected:** The user board is backed up while the setup is active (D16 protection)

**Observed:** After Resume current setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA R2b B1 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.


### M26-02 interaction 5 — 2026-09-20T18:22:10.822Z

**Step:** R2 step 4: press "Back to board editor" to leave that setup, and read the draft and backup

**Expected:** Leaving the setup leaves no backup that could overwrite later work

**Observed:** After leaving the resumed setup: {"draft":"QA R2b B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


### M26-02 interaction 6 — 2026-09-20T18:22:14.449Z

**Step:** R2 step 5: rename the board on screen "QA R2b B2" (newer editor work)

**Expected:** The draft is B2

**Observed:** B2: {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board updated"}.


### M26-02 interaction 7 — 2026-09-20T18:22:20.987Z

**Step:** R2 step 6: load the Summed roll-over reference battle again and press "Back to board editor"; read the draft

**Expected:** The newer board B2 survives the battle round trip

**Observed:** During the second battle {"draft":"Summed roll-over 18x18 s1","backup":"QA R2b B2 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.


### M26-02 interaction 8 — 2026-09-20T18:22:34.579Z

**Step:** Control: begin a setup from the editor board ("QA R2b control"), leave, resume, and leave again, reading the draft and backup each time

**Expected:** A setup begun from the editor board leaves the editor board untouched

**Observed:** Control: in setup {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"QA R2b B2 36x36 s14","backup":"QA R2b B2 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.
