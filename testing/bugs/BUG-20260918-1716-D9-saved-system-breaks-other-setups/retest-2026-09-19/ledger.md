# Retest interactions — D9 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-09 — D9 retest: saved game system isolation — **PASSED**

**Outcome:** D9 FIXED: a saved game system no longer breaks Start for other setups (setup B with different stats started and used the default package), and the saving setup keeps its system across leave/resume. Observations for Ross (not D9 criteria): (1) the saved system is keyed to a per-load random setup id, so a system saved while working in a reference battle is silently not applied the next time that reference is loaded; (2) only one saved system is stored — saving for another setup replaces it; (3) there is still no "Reset to default system" control. Separate finding recorded here, outside D1–D15 (reproduced 3×): "Resume current setup" on a reference-battle setup loads that 18 × 18 board into the editor draft without an editor backup, and "Back to board editor" leaves it there — the user's edited board is gone from the draft (here the water move to 31,23 was lost; recovered only the older named save). Carried forward: editor = named save "Outpost / Sector 07" (water back at 1,1); stored system "QA Retest system A2" for setup 9953c0b2.


**Check 1 — PASSED:** The scripted repro (`npx tsx …/repro.ts …/D9-saved-system-and-setup.json`) is run and its output recorded. It passes if the saved system starts the setup, or if the refusal is no longer reachable through the UI (check 2)

Scripted repro run exactly as specified from the repository root at 6c5c475 (2026-09-19T21:17:31Z, node v24.6.0): "npx tsx testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/repro.ts …/D9-saved-system-and-setup.json" → "saved system (M16-07A) -> refused: Invalid battle setup: $.units[0].stats.armor: references a missing stat" / "default system for this setup -> started playing round 1" (exit 0) — identical to 7abdfb7, as expected: the script passes the foreign system to the engine directly, and the fix is in the UI's choice of system. Per this check's condition, it passes because the refusal is no longer reachable through the UI (check 2). Output saved as retest evidence.


**Check 2 — PASSED:** After Save system on setup A, setup B (different stats) starts; otherwise the UI explains and offers a reset

Save system on setup A (Summed roll-over reference setup, stats health/armor/move; package renamed "QA Retest system A", stored with nexus.manual-mechanics.setup = cc6ed412…, interactions 3–5). Setup B = Team Alpha + Team Bravo (stats example.stat.*), redone on the restored 36 × 36 board (interactions 11–14; the first attempt, interactions 6–9, was misplaced by the harness on the 18 × 18 board and is disclosed in interaction 10): 8/8 Ready, its authoring dialog shows the default "Manual mechanics package", and Start battle opened LIVE BATTLE / ROUND 1 with no "references a missing stat" refusal. At 7abdfb7 the same sequence refused Start.


**Check 3 — PASSED:** Setup A still uses its saved system after leaving and returning

Literal path (interactions 17–18): on a reference setup instance, Save system with package "QA Retest system A2" (stored for setup 9953c0b2…); "Back to board editor" then "Resume current setup" and reopening the dialog shows "QA Retest system A2" — the same setup keeps its saved system after leaving and returning. Disclosed context (interaction 15): reloading the reference battle creates a NEW setup id every time (setupFromTeams → crypto.randomUUID(), deployment.ts:232), so the system saved for the previous instance was not applied (dialog showed the default).


### M22-09 interaction 1 — 2026-09-19T21:50:49.897Z

**Step:** Recorded setup: load the Summed roll-over reference battle (automation unticked)

**Expected:** The reference battle is live

**Observed:** Load: {"load":"pressed","brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"mode":"MODE: WHOLE TEAM","msgs":["STATUS: Battle restored with its original state."]}. Saved-system keys before anything: {"saved":false,"savedFor":null,"setupId":null}.


### M22-09 interaction 2 — 2026-09-19T21:50:56.189Z

**Step:** Recorded setup (setup A): "Back to board editor", open the Battle panel, "Resume current setup", then "Rules & play"

**Expected:** The reference battle setup (setup A) is active on its rules view

**Observed:** Setup A: {"brand":"BATTLE SETUP","nav":["Deploy · 3/4","Rules & play"],"stats":["=Choose health stat","health=Health","armor=Armor","move=Move"]}.


### M22-09 interaction 3 — 2026-09-19T21:51:06.123Z

**Step:** Setup A: press "Author actions, effects and advanced rules"

**Expected:** The game-system authoring dialog opens

**Observed:** Authoring dialog: {"title":"Game system and advanced rules","text":"Game system and advanced rules system actions statuses sequences resources equipment interrupts areas movement scenario / terrain VERSIONED PACKAGE Package name Description Package ID 8c427e1a-8717-4801-8320-E9419599da52 Revision on save 2 Starting a battle freezes this package, stable references, actions, statuses and equipment snapshots. Duplicate package Export Import Save system Cancel","inputs":["Package name=Manual mechanics package","Description=Editable generic game-system package for","Import game system="],"buttons":["system","actions","statuses","sequences","resources","equipment","interrupts","areas","movement","scenario / terrain","Duplicate package","Export","Import","Save system","Cancel"]}.


### M22-09 interaction 4 — 2026-09-19T21:51:22.219Z

**Step:** Setup A: change "Package name" to "QA Retest system A" and press "Save system"

**Expected:** The system is saved for setup A

**Observed:** Save system pressed; dialog open 0; stored {"saved":true,"name":"QA Retest system A","revision":2,"savedFor":"cc6ed412-1c9b-4ae7-9742-73fceb18d35d"}.


### M22-09 interaction 5 — 2026-09-19T21:51:51.276Z

**Step:** Setup B: "Back to board editor", open the Battle panel, select Team Alpha + Team Bravo, name "QA Retest D9 B", Begin setup

**Expected:** A new library-team setup (stats example.stat.*) opens

**Observed:** Teams ["Team Alpha4 units · 90 points =true","Team Bravo4 units · 90 points =true"]; Begin pressed; {"brand":"BATTLE SETUP","nav":["Deploy · 0/8","Rules & play"]}.


### M22-09 interaction 6 — 2026-09-19T21:52:01.613Z

**Step:** Setup B: deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5), one Arm placement and click each

**Expected:** Deploy · 8/8, readiness Ready

**Observed:** Setup B deployed: {"nav":"Deploy · 7/8","readiness":"Deployment readiness · 4 to check"}.


### M22-09 interaction 7 — 2026-09-19T21:52:51.127Z

**Step:** Setup B: open "Rules & play" and "Author actions, effects and advanced rules"; read the Package name; press Cancel

**Expected:** Setup B uses the default package, not "QA Retest system A"

**Observed:** Setup B Health stat options ["","example.stat.health","example.stat.armor","example.stat.move"]; authoring Package name "Manual mechanics package"; Cancel pressed.


### M22-09 interaction 8 — 2026-09-19T21:52:58.691Z

**Step:** Setup B: press "Start battle"

**Expected:** The battle starts (no "references a missing stat" refusal)

**Observed:** Harness note (disclosed): the setup-B deployment in interaction 7 used the 36×36 calibration, but the editor/setup board was the 18×18 "Summed roll-over" reference board, so units landed at wrong cells (7/8, "4 to check"); the Start refusal in interaction 9 ("Place every model… Bravo …: The model base overlaps blocked geometry.") is the harness's misplacement, NOT evidence about D9. Root of the board switch (recorded as a separate observation, outside D1–D15): after "Resume current setup" resumed the reference setup A, its 18×18 board became the editor draft with no editor backup, and "Back to board editor" left it there — the user's edited Outpost board (water moved to 31,23) is no longer in the draft. Setup B is redone below on the restored named save.


### M22-09 interaction 9 — 2026-09-19T21:53:56.786Z

**Step:** Recorded setup: "Back to board editor"; open the Board panel > "Board files" and press "Load browser save"

**Expected:** The 36 × 36 "Outpost / Sector 07" named save returns to the editor

**Observed:** Before leaving: {"draft":"Summed roll-over 18x18 s1","water":[],"backup":null,"readouts":"BOARD 18 × 18 INSTRUCTURES 01GRID 1 INSNAP ONCAMERA TOP"}. After Back to board editor: {"draft":"Summed roll-over 18x18 s1","water":[],"backup":null,"readouts":"BOARD 18 × 18 INSTRUCTURES 01GRID 1 INSNAP ONCAMERA TOP"}. Load browser save pressed: {"draft":"Outpost / Sector 07 36x36 s14","water":["1,1"],"backup":null,"readouts":"BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP"}.


### M22-09 interaction 10 — 2026-09-19T21:54:43.669Z

**Step:** Setup B (redo on the restored 36 × 36 board): open the Battle panel, select Team Alpha + Team Bravo, name "QA Retest D9 B", Begin setup

**Expected:** A new library-team setup (stats example.stat.*) opens

**Observed:** Teams ["Team Alpha4 units · 90 points =true","Team Bravo4 units · 90 points =true"]; Begin pressed; {"brand":"BATTLE SETUP","nav":["Deploy · 0/8","Rules & play"]}.


### M22-09 interaction 11 — 2026-09-19T21:54:51.851Z

**Step:** Setup B: deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5), one Arm placement and click each

**Expected:** Deploy · 8/8, readiness Ready

**Observed:** Setup B deployed: {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready"}.


### M22-09 interaction 12 — 2026-09-19T21:55:41.407Z

**Step:** Setup B: open "Rules & play" and "Author actions, effects and advanced rules"; read the Package name; press Cancel

**Expected:** Setup B uses the default package, not "QA Retest system A"

**Observed:** Setup B Health stat options ["","example.stat.health","example.stat.armor","example.stat.move"]; authoring Package name "Manual mechanics package"; Cancel pressed.


### M22-09 interaction 13 — 2026-09-19T21:55:48.941Z

**Step:** Setup B: press "Start battle"

**Expected:** The battle starts (no "references a missing stat" refusal)

**Observed:** Start battle pressed: {"brand":"LIVE BATTLE","msgs":[]} {"header":"BATTLE / ROUND 1","live":["Team Bravo","playing"]}.


### M22-09 interaction 14 — 2026-09-19T21:56:11.688Z

**Step:** Return to setup A: load the Summed roll-over reference battle, "Back to board editor", "Resume current setup", open "Rules & play" and "Author actions, effects and advanced rules"; read the Package name; press Cancel

**Expected:** Setup A still shows its saved package "QA Retest system A"

**Observed:** Reference load pressed (LIVE BATTLE); setup A Health stat options ["","health","armor","move"]; Package name "Manual mechanics package"; Cancel pressed; stored {"name":"QA Retest system A","savedFor":"cc6ed412-1c9b-4ae7-9742-73fceb18d35d"}.


### M22-09 interaction 15 — 2026-09-19T21:56:33.932Z

**Step:** Recorded clean-up: "Back to board editor", Board panel > "Board files" > "Load browser save"

**Expected:** The 36 × 36 named save is back in the editor

**Observed:** After leaving setup A the editor draft was "Summed roll-over 18x18" (the reference board again — the resume-setup board switch observed above, reproduced a second time). Load browser save pressed: "Outpost / Sector 07 36x36 s14".


### M22-09 interaction 16 — 2026-09-19T21:57:50.299Z

**Step:** Check 3, literal path: "Resume current setup" (the reference setup instance loaded in interaction 12), open the authoring dialog, rename the package "QA Retest system A2" and press "Save system"

**Expected:** The system is saved for this setup instance

**Observed:** Authoring opened pressed; package before "Manual mechanics package"; Save system pressed; stored {"name":"QA Retest system A2","savedFor":"9953c0b2-1abb-471a-8cf5-b2f77b0478e0"}.


### M22-09 interaction 17 — 2026-09-19T21:58:04.702Z

**Step:** Leave with "Back to board editor", then "Resume current setup" again and open the authoring dialog; read the Package name; Cancel

**Expected:** The same setup still uses "QA Retest system A2"

**Observed:** Left to "BOARD EDITOR"; resumed and opened pressed; Package name now "QA Retest system A2"; Cancel pressed; stored {"name":"QA Retest system A2","savedFor":"9953c0b2-1abb-471a-8cf5-b2f77b0478e0"}.


### M22-09 interaction 18 — 2026-09-19T21:58:18.835Z

**Step:** Recorded clean-up: "Back to board editor", Board panel > "Board files" > "Load browser save"

**Expected:** The 36 × 36 named save is back in the editor

**Observed:** Editor draft after leaving: "Summed roll-over 18x18" (the reference board, third reproduction of the resume-setup board switch). Load browser save pressed: "Outpost / Sector 07 36x36 s14".
