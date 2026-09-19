# Retest interactions — D5 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-05 — D5 retest: deployment versus Start battle — **BLOCKED**

**Outcome:** Operator harness error at interaction 5 (a hidden inspector field was clicked without checking visibility), which makes the mission unpassable. Interactions 1–4 were recorded setup only (left the reference battle — the editor board was restored to "Outpost / Sector 07" with 14 structures; opened Structures > On board; selected "Test Rivers / lakes"). Re-run as M22-05A.


**Check 1 — NOT ASSESSED:** A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there


**Check 2 — NOT ASSESSED:** A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts


**Check 3 — NOT ASSESSED:** No setup that deployment reports as Ready is refused at Start battle


### M22-05 interaction 1 — 2026-09-19T21:42:51.940Z

**Step:** Recorded setup: press "Back to board editor" to leave the reference battle

**Expected:** The board editor is shown

**Observed:** After leaving: {"brand":"BOARD EDITOR","board":"Outpost / Sector 07 36x36 s14","water":["Test Rivers / lakes@1,1"]}.


### M22-05 interaction 2 — 2026-09-19T21:42:55.462Z

**Step:** Recorded setup: open the Structures panel

**Expected:** The Structures panel opens

**Observed:** Structures panel: {"label":"Structures","tabs":[],"rows":["Rivers / lakes0.25″ default height01"]}.


### M22-05 interaction 3 — 2026-09-19T21:43:15.953Z

**Step:** Recorded setup: switch the Structures panel to "On board"

**Expected:** The list of the 14 structures on the board is shown

**Observed:** On board rows: ["Relay station2 floors · 6″ high","Operations1 floor · 3″ high","Test Ruins1 floor · 2″ high","Test Scatter1 floor · 0.75″ high","Test Obstacles1 floor · 1.5″ high","Test Roads1 floor · 0.25″ high","Test Rivers / lakes1 floor · 0.25″ high","Test Woods1 floor · 0.5″ high"].


### M22-05 interaction 4 — 2026-09-19T21:43:18.893Z

**Step:** Recorded setup: select "Test Rivers / lakes" in the On board list

**Expected:** The water feature is selected and the inspector shows its position

**Observed:** Inspector fields: ["Position X=1","Position Y=1"].


### M22-05 interaction 5 — 2026-09-19T21:43:36.378Z

**Step:** Recorded setup: type 31 into Position X and 23 into Position Y for "Test Rivers / lakes"

**Expected:** The 2 × 2 water feature moves to 31,23, in view beside the Battle panel

**Observed:** Harness error, not an application fault: the operator checked that input[aria-label="Position X"] existed but not that it was visible; it sits inside the closed "Dimensions & appearance" disclosure of the structure inspector, so the click timed out. Nothing was typed; the water feature is still at 1,1.

**Action error:** TimeoutError: locator.click: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for locator('input[aria-label="Position X"]')[22m
[2m    - locator resolved to <input min="0" max="36" step="1" value="1" type="number" aria-label="Position X"/>[22m
[2m  - attempting click action[22m
[2m    2 × waiting for element to be visible, enabled and stable[22m
[2m      - element is not visible[22m
[


## M22-05A — D5 retest: deployment versus Start battle (re-run of M22-05) — **FAILED**

**Outcome:** D5 PARTIALLY FIXED — retest criterion not met. The contradiction is resolved (readiness no longer says Ready for positions Start rejects; both readiness and the Start refusal name the unit instead of a JSON path), but water and wall-clearance positions are still accepted at placement ("CLICK TO DEPLOY") and then block Start, so checks 1–2 (refuse at placement with a unit-named reason, or start) fail as written. If Ross accepts readiness-time flagging instead of placement-time refusal, this can be cleared as a product decision. Carried forward: board "Test Rivers / lakes" moved to 31,23 (editor draft); LIVE BATTLE of setup "QA Retest D5" (Alpha Leader 26.5,19.5; Alpha Scout 28.5,19.5).


**Check 1 — FAILED:** A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there

Criterion not met (partial fix). Alpha Leader hovered over the water at 31.5, 23.5 showed the ghost "Alpha Leader / CLICK TO DEPLOY" and the click placed it ("Unit placed.", interaction 4) — so the position is still ACCEPTED at placement — and the battle does NOT start with it there: Start battle was refused (interaction 14). What changed since 7abdfb7: Deployment readiness now lists "Alpha Leader: The model base overlaps blocked geometry." (readiness "2 to check", not Ready), and the Start refusal names the units ("Alpha Leader: The model base overlaps blocked geometry. Alpha Scout: …", screenshot M22-05A-0014-after.png) instead of "$.units[1].position". Source: placeUnit now refuses only positionErrors matching /inside|surface/ (deployment.ts:306), so the water error "overlaps blocked geometry" is not refused at placement; deploymentReadiness adds it per unit.


**Check 2 — FAILED:** A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts

Criterion not met (partial fix), same pattern. Alpha Scout (1.3 in base) at 28.5, 17.5 — 0.707 in from the Operations corner (28,17), inside radius 0.65 + 0.06 clearance but not overlapping — showed "Alpha Scout / CLICK TO DEPLOY" and was placed (interaction 7); readiness then listed "Alpha Scout: The model base overlaps blocked geometry." and Start refused naming it. Neither refused at placement nor startable.


**Check 3 — PASSED:** No setup that deployment reports as Ready is refused at Start battle

With the water and corner positions, deployment reported "Deployment readiness · 2 to check" (not Ready) and Start refused with the unit names. Control (interactions 15–18): moving Alpha Leader to 26.5, 19.5 and Alpha Scout to 28.5, 19.5 turned readiness to "Ready" with no items, and Start battle opened LIVE BATTLE. No setup reported as Ready was refused at Start — the Ready/Start contradiction of 7abdfb7 is gone.


### M22-05A interaction 1 — 2026-09-19T21:44:25.748Z

**Step:** Recorded setup: in the structure inspector for "Test Rivers / lakes", open "Dimensions & appearance"

**Expected:** Position X and Position Y become visible

**Observed:** Position X {"count":1,"visible":true,"enabled":true}, Position Y {"count":1,"visible":true,"enabled":true}.


### M22-05A interaction 2 — 2026-09-19T21:44:28.353Z

**Step:** Recorded setup: type 31 into Position X and 23 into Position Y

**Expected:** The 2 × 2 water feature moves to 31,23

**Observed:** Set X set, Y set; water now ["Test Rivers / lakes@31,23 2x2"].


### M22-05A interaction 3 — 2026-09-19T21:44:33.383Z

**Step:** Recorded setup: close the Structures panel, open the Battle panel, keep Team Alpha + Team Bravo selected, name the battle "QA Retest D5" and press Begin setup

**Expected:** A new 8-unit setup opens on the edited board

**Observed:** Name set; Begin setup pressed; {"brand":"BATTLE SETUP","nav":["Deploy · 0/8","Rules & play"],"readiness":"Deployment readiness · 1 to check","panelRight":572}.


### M22-05A interaction 4 — 2026-09-19T21:45:06.696Z

**Step:** Roster entry 1: select it, press "Arm placement", hover board cell 31,23 (water (31.5, 23.5)), read the ghost, and click

**Expected:** The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

**Observed:** Entry 1 (water (31.5, 23.5)): select pressed, arm pressed; ghost at 31,23 "Alpha LeaderCLICK TO DEPLOY"; after click "Team Alpha / Alpha Leader · Placed · 31.5, 23.5″", Deploy · 1/8, status "Unit placed.", readiness "Deployment readiness · 2 to check".


### M22-05A interaction 5 — 2026-09-19T21:45:14.108Z

**Step:** Roster entry 2: select it, press "Arm placement", hover board cell 22,19 (open ground), read the ghost, and click

**Expected:** The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

**Observed:** Entry 2 (open ground): select pressed, arm pressed; ghost at 22,19 "Alpha TrooperCLICK TO DEPLOY"; after click "Team Alpha / Alpha Trooper · Placed · 22.5, 19.5″", Deploy · 2/8, status "Unit placed.", readiness "Deployment readiness · 2 to check".


### M22-05A interaction 6 — 2026-09-19T21:45:21.546Z

**Step:** Roster entry 3: select it, press "Arm placement", hover board cell 24,19 (open ground), read the ghost, and click

**Expected:** The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

**Observed:** Entry 3 (open ground): select pressed, arm pressed; ghost at 24,19 "Alpha TrooperCLICK TO DEPLOY"; after click "Team Alpha / Alpha Trooper · Placed · 24.5, 19.5″", Deploy · 3/8, status "Unit placed.", readiness "Deployment readiness · 2 to check".


### M22-05A interaction 7 — 2026-09-19T21:45:28.978Z

**Step:** Roster entry 4: select it, press "Arm placement", hover board cell 28,17 (Operations building corner (base 1.3 in, 0.707 in from the corner)), read the ghost, and click

**Expected:** The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

**Observed:** Entry 4 (Operations building corner (base 1.3 in, 0.707 in from the corner)): select pressed, arm pressed; ghost at 28,17 "Alpha ScoutCLICK TO DEPLOY"; after click "Team Alpha / Alpha Scout · Placed · 28.5, 17.5″", Deploy · 4/8, status "Unit placed.", readiness "Deployment readiness · 3 to check".


### M22-05A interaction 8 — 2026-09-19T21:45:36.416Z

**Step:** Roster entry 5: select it, press "Arm placement", hover board cell 22,21 (open ground), read the ghost, and click

**Expected:** The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

**Observed:** Entry 5 (open ground): select pressed, arm pressed; ghost at 22,21 "Bravo LeaderCLICK TO DEPLOY"; after click "Team Bravo / Bravo Leader · Placed · 22.5, 21.5″", Deploy · 5/8, status "Unit placed.", readiness "Deployment readiness · 3 to check".


### M22-05A interaction 9 — 2026-09-19T21:45:43.884Z

**Step:** Roster entry 6: select it, press "Arm placement", hover board cell 24,21 (open ground), read the ghost, and click

**Expected:** The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

**Observed:** Entry 6 (open ground): select pressed, arm pressed; ghost at 24,21 "Bravo TrooperCLICK TO DEPLOY"; after click "Team Bravo / Bravo Trooper · Placed · 24.5, 21.5″", Deploy · 6/8, status "Unit placed.", readiness "Deployment readiness · 3 to check".


### M22-05A interaction 10 — 2026-09-19T21:45:51.316Z

**Step:** Roster entry 7: select it, press "Arm placement", hover board cell 26,21 (open ground), read the ghost, and click

**Expected:** The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

**Observed:** Entry 7 (open ground): select pressed, arm pressed; ghost at 26,21 "Bravo TrooperCLICK TO DEPLOY"; after click "Team Bravo / Bravo Trooper · Placed · 26.5, 21.5″", Deploy · 7/8, status "Unit placed.", readiness "Deployment readiness · 3 to check".


### M22-05A interaction 11 — 2026-09-19T21:45:58.735Z

**Step:** Roster entry 8: select it, press "Arm placement", hover board cell 28,21 (open ground), read the ghost, and click

**Expected:** The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

**Observed:** Entry 8 (open ground): select pressed, arm pressed; ghost at 28,21 "Bravo ScoutCLICK TO DEPLOY"; after click "Team Bravo / Bravo Scout · Placed · 28.5, 21.5″", Deploy · 8/8, status "Unit placed.", readiness "Deployment readiness · 2 to check".


### M22-05A interaction 12 — 2026-09-19T21:46:06.195Z

**Step:** Open "Deployment readiness" and read every item

**Expected:** Readiness lists any unit whose position the battle would refuse, by unit name

**Observed:** Readiness: "Deployment readiness · 2 to check"; items ["Alpha Leader: The model base overlaps blocked geometry.","Alpha Scout: The model base overlaps blocked geometry.","Coherency uses connected squad members within the configured distance. This is a setup check; turn and combat rules come later."]; nav Deploy · 8/8; roster ["Team Alpha / Alpha Leader · Placed · 31.5, 23.5″","Team Alpha / Alpha Trooper · Placed · 22.5, 19.5″","Team Alpha / Alpha Trooper · Placed · 24.5, 19.5″","Team Alpha / Alpha Scout · Placed · 28.5, 17.5″","Team Bravo / Bravo Leader · Placed · 22.5, 21.5″","Team Bravo / Bravo Trooper · Placed · 24.5, 21.5″","Team Bravo / Bravo Trooper · Placed · 26.5, 21.5″","Team Bravo / Bravo Scout · Placed · 28.5, 21.5″"].


### M22-05A interaction 13 — 2026-09-19T21:46:22.339Z

**Step:** Open "Rules & play" with the setup at 8/8 but "2 to check"

**Expected:** The rules view shows Start battle

**Observed:** Rules view pressed. Start battle {"count":1,"visible":true,"enabled":true}, title null; messages ["All actions cost 1 AP.","Portable saves include the board, content, frozen system and scenario, dice and pending decisions. Local database saves support up to 50 MB and retain one previous copy.","Import a portable file using Import battle. Recovery opens the older copy without overwriting your saves.","Battle paused. Original editor board restored."].


### M22-05A interaction 14 — 2026-09-19T21:46:25.649Z

**Step:** Press "Start battle" (or record that it is disabled)

**Expected:** Start either begins the battle or refuses with the named units

**Observed:** Start battle: pressed; after {"brand":"BATTLE SETUP","msgs":["Alpha Leader: The model base overlaps blocked geometry. Alpha Scout: The model base overlaps blocked geometry."],"status":"Unit placed."}.


### M22-05A interaction 15 — 2026-09-19T21:47:00.647Z

**Step:** Control: open the Deploy view

**Expected:** The roster is shown

**Observed:** (no observation; see error)


### M22-05A interaction 16 — 2026-09-19T21:47:03.917Z

**Step:** Control: select Alpha Leader, press "Return to reserve", then "Arm placement" and click open ground at cell 26,19

**Expected:** Alpha Leader is redeployed on open ground

**Observed:** Alpha Leader: select pressed, return pressed, reselect pressed, arm pressed; ghost "Alpha LeaderCLICK TO DEPLOY"; now "Alpha Leader · Placed · 26.5, 19.5″"; readiness "Deployment readiness · 1 to check".


### M22-05A interaction 17 — 2026-09-19T21:47:15.630Z

**Step:** Control: select Alpha Scout, press "Return to reserve", then "Arm placement" and click open ground at cell 28,19

**Expected:** Alpha Scout is redeployed on open ground

**Observed:** Alpha Scout: select pressed, return pressed, reselect pressed, arm pressed; ghost "Alpha ScoutCLICK TO DEPLOY"; now "Alpha Scout · Placed · 28.5, 19.5″"; readiness "Deployment readiness · Ready".


### M22-05A interaction 18 — 2026-09-19T21:47:27.352Z

**Step:** Control: open "Rules & play" and press "Start battle" with readiness now Ready

**Expected:** LIVE BATTLE starts

**Observed:** Readiness before Start: "Deployment readiness · Ready" []. Start pressed; after: brand "LIVE BATTLE".
