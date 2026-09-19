# Retest interactions — R1 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-16 — Regression probe R1: editor notices in the status bar — **FAILED**

**Outcome:** Regression R1 confirmed with wider scope than M22-04 showed: because App.tsx now renders battle.message whenever it is non-empty, the status bar in the board editor shows a stale battle line ("No active battle." before any battle, later "Initiative determined.", "Battle paused…"), and EVERY editor notice is masked — successful saves, successful builds, and refusals such as an overlapping build, which now give the user no feedback at all. Carried forward: board "QA Retest D10 after-reload edit" with 14 structures (control build undone), camera Top down, calibration refreshed.


**Check 1 — FAILED:** A successful editor action (Save board) shows its notice in the status bar

🔴 R1 confirmed and widened. In the board editor after the retest battles, the status bar shows the last battle message "Initiative determined." Pressing "Save board" (interaction 2) left it unchanged even though the save ran (the named save became "QA Retest D10 after-reload edit"), and no other element carried the notice (no role=alert; the only role=status is the same battle text).


**Check 2 — FAILED:** A refused editor action (an overlapping structure build) shows its reason in the status bar

A refused build gives no feedback at all. In Build mode, a right-drag from cell 22,10 to 24,12 over the "Operations" building was refused — the board stayed at 14 structures — and the status bar still read "Initiative determined." (interaction 5). At 7abdfb7 this refusal was reported as "Structures cannot overlap. Place them edge to edge to join." (M07-04A).


**Check 3 — FAILED:** The reason for a refused build is visible somewhere else in the UI if not in the status bar

The reason appears nowhere else: after the refused build there were no role=alert elements and the only role=status element was the stale battle message. Control (interactions 7–8): the same drag mechanism in free space (cell 30,4 → 32,6) DID build — "Building 04@30,4", 15 structures — so the refusal in check 2 was a genuine app refusal, and even that successful build's notice was masked (status bar unchanged). Undo restored 14 structures.


### M22-16 interaction 1 — 2026-09-19T22:23:26.908Z

**Step:** Recorded setup: leave the live battle with "Back to board editor" and read the status bar

**Expected:** The board editor is shown

**Observed:** Brand "BOARD EDITOR"; status bar {"text":"Initiative determined.","title":"Initiative determined."}; board {"name":"QA Retest D10 after-reload edit","size":"36x36","structures":14}.


### M22-16 interaction 2 — 2026-09-19T22:23:30.449Z

**Step:** Press "Save board" in the toolbar and read the status bar

**Expected:** The status bar shows the save notice ("Board saved in this browser…")

**Observed:** After Save board: status bar {"text":"Initiative determined.","title":"Initiative determined."}; named save now "QA Retest D10 after-reload edit" (so the save ran); other notices {"alerts":[],"statuses":["Initiative determined."],"toast":["Initiative determined."]}.


### M22-16 interaction 3 — 2026-09-19T22:23:33.624Z

**Step:** Set the camera to Top down so the board can be aimed at, then close the Camera panel

**Expected:** The CAMERA readout reads TOP

**Observed:** Readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".


### M22-16 interaction 4 — 2026-09-19T22:24:07.345Z

**Step:** Build mode: right-drag a footprint from board cell 22,10 to 24,12 over the "Operations" building (21–28 × 11–17) so the build is refused, then read the status bar

**Expected:** The refusal reason ("Structures cannot overlap…") is shown in the status bar

**Observed:** Build attempt over "Operations": board {"name":"QA Retest D10 after-reload edit","size":"36x36","structures":14} → {"name":"QA Retest D10 after-reload edit","size":"36x36","structures":14}; status bar {"text":"Initiative determined.","title":"Initiative determined."}; other notices {"alerts":[],"statuses":["Initiative determined."],"toast":["Initiative determined."]}.


### M22-16 interaction 5 — 2026-09-19T22:24:13.151Z

**Step:** Return to Select mode

**Expected:** The editor is back in Select mode

**Observed:** Mode badge "SELECT"; status bar {"text":"Initiative determined.","title":"Initiative determined."}.


### M22-16 interaction 6 — 2026-09-19T22:24:41.111Z

**Step:** Control: Build mode, right-drag a footprint in free space from board cell 30,4 to 32,6, then read the board and the status bar

**Expected:** A legal build succeeds, which proves the drag works; its notice should appear in the status bar

**Observed:** Legal build: board {"structures":14,"last":"Test Woods@1,1"} → {"structures":15,"last":"Building 04@30,4"}; status bar "Initiative determined.".


### M22-16 interaction 7 — 2026-09-19T22:24:46.935Z

**Step:** Press Undo to remove the control structure, then return to Select mode

**Expected:** The board returns to 14 structures

**Observed:** After Undo: board {"structures":14,"last":"Test Woods@1,1"}; status bar "Initiative determined.".


## M22-04 — D4 retest: pause cue when leaving setup — **FAILED**

**Outcome:** D4 criteria met: the pause cue now shows in the status bar after Back to board editor, and Resume current setup restores the setup exactly. Mission FAILED on check 3 because of 🔴 new regression R1 from the same fix: the status bar now always shows the battle store message ("No active battle." / "Battle paused…") in the editor, so editor notices such as the Save board confirmation are never shown. Carried forward: QA Retest Battle setup active at 8/8 (Team Alpha y 19.5, Team Bravo y 21.5, x 22.5–28.5), Top down camera, calibration ctx.vars.cal (worst error 0).


**Check 1 — PASSED:** After Back to board editor, a visible cue says the setup is paused and can be resumed

Interaction 12: right after "Back to board editor" (setup 8/8), the status bar reads "Battle paused. Resume to continue deployment." (also its title attribute; screenshot M22-04-0012-after.png), so the pause cue is now visible. Reopening the Battle panel (interaction 13) still shows the status-bar text, and the panel offers "Resume current setup". At 7abdfb7 the text appeared nowhere. Residual, unchanged, not part of the D4 criterion: the inactive panel's progress line still reads "Select teams below to begin."


**Check 2 — PASSED:** "Resume current setup" restores the setup exactly

Interaction 14: "Resume current setup" returned "BATTLE SETUP", "Deploy · 8/8", status "Deployment resumed.", and a roster identical entry-for-entry to the one before leaving (8 units at 22.5/24.5/26.5/28.5 × 19.5 and × 21.5). Interaction 16 resumed identically a second time.


**Check 3 — FAILED:** After leaving, the notice from a later editor action is shown in the status bar; the pause text does not mask editor notices

🔴 CONFIRMED NEW REGRESSION (R1), introduced by the D4 fix. Interaction 15: after leaving the setup, pressing the toolbar "Save board" left the status bar reading "Battle paused. Resume to continue deployment." (screenshot M22-04-0015-after.png); the editor notice for the save never appeared. Interaction 1 shows the same masking before any battle: Save board wrote the named save (nexus.board.saved.v1 was created: "Outpost / Sector 07", 14 structures) but the status bar stayed "No active battle.". ⚠️ HOLD → 🔴 CONFIRMED: the save demonstrably ran, and source explains it: App.tsx now renders text = battle.active ? battle.message : battle.message || notice, and battle.message is never empty (initial "No active battle.", src/state/battle.ts:50; "Battle paused…" after stop()), so the editor notice is unreachable. At 7abdfb7 the status bar showed editor notices whenever no battle was active (M14-04 recorded "Board saved in this browser. Export JSON for a portable copy." there; M21-04 recorded "Workspace ready…").


### M22-04 interaction 1 — 2026-09-19T21:26:06.998Z

**Step:** Baseline before any battle: press "Save board" in the toolbar and read the status bar

**Expected:** The status bar shows the editor notice for the save ("Board saved in this browser…")

**Observed:** Status bar before Save board: {"text":"No active battle.","title":"No active battle."}; after: {"text":"No active battle.","title":"No active battle."}. The named save now holds "Outpost / Sector 07 s14", so the save itself happened.


### M22-04 interaction 2 — 2026-09-19T21:26:10.684Z

**Step:** Open the Camera panel and choose "Top down", then close the panel

**Expected:** The CAMERA readout reads TOP

**Observed:** Readouts after Top down: "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".


### M22-04 interaction 3 — 2026-09-19T21:27:27.778Z

**Step:** Recorded setup: in the Battle panel make sure Team Alpha and Team Bravo are selected, name the battle "QA Retest Battle" and press Begin setup

**Expected:** An 8-unit setup opens with every unit in reserve

**Observed:** Teams before: ["Team Alpha4 units · 90 points / 100 pressed=true","Team Bravo4 units · 90 points / 100 pressed=true"]. After Begin setup: {"nav":["Deploy · 0/8","Rules & play"],"readiness":"Deployment readiness · 1 to check","roster":["Team Alpha / Alpha Leader · Reserve","Team Alpha / Alpha Trooper · Reserve","Team Alpha / Alpha Trooper · Reserve","Team Alpha / Alpha Scout · Reserve","Team Bravo / Bravo Leader · Reserve","Team Bravo / Bravo Trooper · Reserve","Team Bravo / Bravo Trooper · Reserve","Team Bravo / Bravo Scout · Reserve"],"selectedUnit":null,"ghost":null,"status":"Deployment ready. Select a unit to place.","panelRight":572,"brand":"BATTLE SETUP"}.


### M22-04 interaction 4 — 2026-09-19T21:27:33.859Z

**Step:** Select roster entry 1, press "Arm placement", hover board cell 22,19 and click it

**Expected:** The ghost reads CLICK TO DEPLOY and the click deploys the unit

**Observed:** Ghost at 22,19: "Alpha LeaderCLICK TO DEPLOY". After click: roster entry 1 "*Team Alpha / Alpha Leader · Placed · 22.5, 19.5″", Deploy · 1/8, status "Unit placed.".


### M22-04 interaction 5 — 2026-09-19T21:27:41.687Z

**Step:** Select roster entry 2, press "Arm placement", hover board cell 24,19 and click it

**Expected:** The ghost reads CLICK TO DEPLOY and the click deploys the unit

**Observed:** Ghost at 24,19: "Alpha TrooperCLICK TO DEPLOY". After click: roster entry 2 "*Team Alpha / Alpha Trooper · Placed · 24.5, 19.5″", Deploy · 2/8, status "Unit placed.".


### M22-04 interaction 6 — 2026-09-19T21:27:49.559Z

**Step:** Select roster entry 3, press "Arm placement", hover board cell 26,19 and click it

**Expected:** The ghost reads CLICK TO DEPLOY and the click deploys the unit

**Observed:** Ghost at 26,19: "Alpha TrooperCLICK TO DEPLOY". After click: roster entry 3 "*Team Alpha / Alpha Trooper · Placed · 26.5, 19.5″", Deploy · 3/8, status "Unit placed.".


### M22-04 interaction 7 — 2026-09-19T21:27:57.316Z

**Step:** Select roster entry 4, press "Arm placement", hover board cell 28,19 and click it

**Expected:** The ghost reads CLICK TO DEPLOY and the click deploys the unit

**Observed:** Ghost at 28,19: "Alpha ScoutCLICK TO DEPLOY". After click: roster entry 4 "*Team Alpha / Alpha Scout · Placed · 28.5, 19.5″", Deploy · 4/8, status "Unit placed.".


### M22-04 interaction 8 — 2026-09-19T21:28:04.605Z

**Step:** Select roster entry 5, press "Arm placement", hover board cell 22,21 and click it

**Expected:** The ghost reads CLICK TO DEPLOY and the click deploys the unit

**Observed:** Ghost at 22,21: "Bravo LeaderCLICK TO DEPLOY". After click: roster entry 5 "*Team Bravo / Bravo Leader · Placed · 22.5, 21.5″", Deploy · 5/8, status "Unit placed.".


### M22-04 interaction 9 — 2026-09-19T21:28:11.344Z

**Step:** Select roster entry 6, press "Arm placement", hover board cell 24,21 and click it

**Expected:** The ghost reads CLICK TO DEPLOY and the click deploys the unit

**Observed:** Ghost at 24,21: "Bravo TrooperCLICK TO DEPLOY". After click: roster entry 6 "*Team Bravo / Bravo Trooper · Placed · 24.5, 21.5″", Deploy · 6/8, status "Unit placed.".


### M22-04 interaction 10 — 2026-09-19T21:28:18.093Z

**Step:** Select roster entry 7, press "Arm placement", hover board cell 26,21 and click it

**Expected:** The ghost reads CLICK TO DEPLOY and the click deploys the unit

**Observed:** Ghost at 26,21: "Bravo TrooperCLICK TO DEPLOY". After click: roster entry 7 "*Team Bravo / Bravo Trooper · Placed · 26.5, 21.5″", Deploy · 7/8, status "Unit placed.".


### M22-04 interaction 11 — 2026-09-19T21:28:24.841Z

**Step:** Select roster entry 8, press "Arm placement", hover board cell 28,21 and click it

**Expected:** The ghost reads CLICK TO DEPLOY and the click deploys the unit

**Observed:** Ghost at 28,21: "Bravo ScoutCLICK TO DEPLOY". After click: roster entry 8 "*Team Bravo / Bravo Scout · Placed · 28.5, 21.5″", Deploy · 8/8, status "Unit placed.".


### M22-04 interaction 12 — 2026-09-19T21:28:56.029Z

**Step:** Press "Back to board editor" while the setup is in progress (8/8 deployed)

**Expected:** A visible cue says the setup is paused and can be resumed

**Observed:** Before leaving: {"brand":"BATTLE SETUP","status":"Unit placed.","nav":["Deploy · 8/8","Rules & play"]}. After Back to board editor: brand "BOARD EDITOR", status bar "Battle paused. Resume to continue deployment.", open panel null, "Battle paused" in page text true, in a title true.


### M22-04 interaction 13 — 2026-09-19T21:28:59.526Z

**Step:** Open the Battle panel and read its progress line

**Expected:** The panel offers Resume current setup

**Observed:** Reopened Battle panel: hints ["Select teams below to begin.","All actions cost 1 AP.","Portable saves include the board, content, frozen system and scenario, dice and pending decisions. Local database saves support up to 50 MB and retain one previous copy.","Import a portable file using Import battle. Recovery opens the older copy without overwriting your saves.","Saved setups appear here after you save a deployment.","Each seed starts a fresh copy of this battle’s frozen scenario and team policies. Runs save after every action and continue while you edit the board. Closing the app stops work; reopen and resume explicitly."], Resume current setup present true, status bar "Battle paused. Resume to continue deployment.", "Battle paused" in page text true.


### M22-04 interaction 14 — 2026-09-19T21:29:02.710Z

**Step:** Press "Resume current setup"

**Expected:** The setup returns exactly as it was left (8/8, same positions)

**Observed:** After Resume: brand "BATTLE SETUP", nav ["Deploy · 8/8","Rules & play"], status "Deployment resumed."; roster identical to before leaving: true (["Team Alpha / Alpha Leader · Placed · 22.5, 19.5″","Team Alpha / Alpha Trooper · Placed · 24.5, 19.5″","Team Alpha / Alpha Trooper · Placed · 26.5, 19.5″","Team Alpha / Alpha Scout · Placed · 28.5, 19.5″","Team Bravo / Bravo Leader · Placed · 22.5, 21.5″","Team Bravo / Bravo Trooper · Placed · 24.5, 21.5″","Team Bravo / Bravo Trooper · Placed · 26.5, 21.5″","Team Bravo / Bravo Scout · Placed · 28.5, 21.5″"]).


### M22-04 interaction 15 — 2026-09-19T21:29:06.324Z

**Step:** Press "Back to board editor" again, then press "Save board" in the toolbar and read the status bar

**Expected:** After leaving, the Save board notice ("Board saved in this browser…") is shown in the status bar

**Observed:** After leaving the second time: status bar "Battle paused. Resume to continue deployment.". After Save board: status bar "Battle paused. Resume to continue deployment."; the named save holds {"name":"Outpost / Sector 07","structures":14}.


### M22-04 interaction 16 — 2026-09-19T21:29:11.792Z

**Step:** Open the Battle panel and press "Resume current setup" to continue the setup for M22-03

**Expected:** The 8/8 setup is active again

**Observed:** Resumed again: brand "BATTLE SETUP", nav ["Deploy · 8/8","Rules & play"], status "Deployment resumed.", roster identical to the original true.
