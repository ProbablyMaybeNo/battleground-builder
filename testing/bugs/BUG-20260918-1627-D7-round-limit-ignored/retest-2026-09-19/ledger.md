# Retest interactions — D7 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-07 — D7 retest: Round limit — **PASSED**

**Outcome:** D7 FIXED. A UI-started whole-team battle with Round limit 2 now ends when round 2 completes ("Battle finished in a draw."), and Points to win 1 still ends a battle on capture ("Winner: Team Alpha"). Unchanged product-decision observation: event details name teams by raw id ("example.alpha.team"). Carried forward: finished battle; setup QA Retest Battle 8/8 with rules Round limit 2, Interaction range 3, Objective Uplink, Points to win 1, seed 7.


**Check 1 — PASSED:** With Round limit 2 in a whole-team battle, pressing End turn through round 2 finishes the battle at the limit with an outcome

Round limit 2, whole team, no objective, seed 7 (interaction 3; rules read back Round limit "2"). End turn 1: R1 Team Alpha; 2: R2 Team Bravo; 3: R2 Team Alpha; 4 (completing round 2): the battle FINISHED — outcome "Battle finished in a draw." (scores 0/0), live status "finished", End turn disabled (interaction 7, screenshot M22-07-0007-after.png: "Battle finished / Round 3 / Team Bravo"). At 7abdfb7 the same setting ran on to round 8 with no outcome. Cosmetic observation: the header counter shows ROUND 3 at the finish, i.e. the counter advances before the limit check ends the battle.


**Check 2 — PASSED:** Points to win still ends the battle

Objective "Uplink", Points to win 1, Round limit 2, Interaction range 3 (interaction 9). After Team Bravo's End turn, Alpha Leader pressed Capture (interaction 11): "Objective interaction resolved." — "Uplink: capture by Alpha Leader.", "example.alpha.team scores 1 point(s).", scores Bravo 0 / Alpha 1 — and the battle ended "Winner: Team Alpha" in round 1. Points to win still ends the battle.


### M22-07 interaction 1 — 2026-09-19T21:34:31.726Z

**Step:** Recorded setup: press "Back to board editor" to leave the M22-03 battle, open the Battle panel and press "Resume current setup"

**Expected:** The 8/8 QA Retest Battle setup is active again

**Observed:** After leaving and resuming: {"brand":"BATTLE SETUP","nav":["Deploy · 8/8","Rules & play"]}.


### M22-07 interaction 2 — 2026-09-19T21:34:39.540Z

**Step:** Recorded setup: open "Rules & play"

**Expected:** The rules form is shown

**Observed:** Rules form fields: ["Turn structure=Whole team","Round limit=6","Objective=No objective selected","Points to win=1","Seed=1"].


### M22-07 interaction 3 — 2026-09-19T21:34:42.451Z

**Step:** Set Turn structure "Whole team", Round limit 2, Objective "No objective selected", Seed 7, then press "Start battle"

**Expected:** A whole-team battle is live with Round limit 2

**Observed:** Rules at Start: {"Turn structure":"Whole team","Round limit":"2","Objective":"No objective selected","Points to win":"1","Seed":"7"}. After Start battle: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Team Bravo","playing"],"outcome":null,"scores":["Scores: Team Bravo: 0 / Team Alpha: 0","MODE: WHOLE TEAM"],"latest":"Latest event / Initiative determined.","msgs":["Battle started. Select a unit from the active team."],"endTurn":"enabled"}.


### M22-07 interaction 4 — 2026-09-19T21:34:52.475Z

**Step:** Press "End turn" (press 1)

**Expected:** The turn passes; the battle finishes once round 2 is complete

**Observed:** After End turn 1: header "BATTLE / ROUND 1", live status ["Team Alpha","playing"], outcome null, latest event "Latest event / Turn ended.", End turn enabled.


### M22-07 interaction 5 — 2026-09-19T21:34:55.376Z

**Step:** Press "End turn" (press 2)

**Expected:** The turn passes; the battle finishes once round 2 is complete

**Observed:** After End turn 2: header "BATTLE / ROUND 2", live status ["Team Bravo","playing"], outcome null, latest event "Latest event / Turn ended.", End turn enabled.


### M22-07 interaction 6 — 2026-09-19T21:34:58.315Z

**Step:** Press "End turn" (press 3)

**Expected:** The turn passes; the battle finishes once round 2 is complete

**Observed:** After End turn 3: header "BATTLE / ROUND 2", live status ["Team Alpha","playing"], outcome null, latest event "Latest event / Turn ended.", End turn enabled.


### M22-07 interaction 7 — 2026-09-19T21:35:01.213Z

**Step:** Press "End turn" (press 4)

**Expected:** The turn passes; the battle finishes once round 2 is complete

**Observed:** After End turn 4: header "BATTLE / ROUND 3", live status ["Team Bravo","finished"], outcome "Battle finished in a draw.", latest event "Latest event / Turn ended.", End turn disabled.


### M22-07 interaction 8 — 2026-09-19T21:35:45.477Z

**Step:** Recorded setup: press "Back to board editor", open the Battle panel, press "Resume current setup" and open "Rules & play"

**Expected:** The setup is active on the rules view

**Observed:** Brand "BATTLE SETUP". Rules inputs ["Health stat","Armor stat","Movement stat","Turn structure","Move allowance","Ranged range","Melee range","Interaction range","Damage","Dangerous terrain damage","Penetration","Round limit","Attack mechanic","Hacking mechanic","Objective","Points to win","Seed","Demo turn structure","Import battle"]; Objective options [{"v":"","t":"No objective selected"},{"v":"23b7fd03-4b28-4673-873c-304593141f6b","t":"Uplink"}].


### M22-07 interaction 9 — 2026-09-19T21:35:55.024Z

**Step:** Set Round limit 2, Interaction range 3, Objective "Uplink", Points to win 1, Seed 7, then press "Start battle"

**Expected:** A whole-team battle is live with the Uplink objective and Points to win 1

**Observed:** Rules at Start: {"Turn structure":"Whole team","Round limit":"2","Interaction range":"3","Objective":"Uplink","Points to win":"1","Seed":"7"}. After Start: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Team Bravo","playing"],"outcome":null,"scores":["Scores: Team Bravo: 0 / Team Alpha: 0","MODE: WHOLE TEAM"],"latest":"Latest event / Initiative determined.","details":["Seed 7.","Team example.bravo.team begins."],"msgs":["Battle started. Select a unit from the active team."],"active":"Alpha Leader #1 / Team Alpha"}.


### M22-07 interaction 10 — 2026-09-19T21:36:09.282Z

**Step:** Team Bravo acts first: press "End turn" so Team Alpha is active

**Expected:** Team Alpha becomes the active team

**Observed:** After End turn: ["Team Alpha","playing"], header "BATTLE / ROUND 1".


### M22-07 interaction 11 — 2026-09-19T21:36:12.192Z

**Step:** Choose Active unit "Alpha Leader" and press "Capture"

**Expected:** Team Alpha scores 1 point and, with Points to win 1, the battle ends with Team Alpha winning

**Observed:** Capture button {"count":1,"enabled":true}. After Capture: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Team Alpha","finished"],"outcome":"Winner: Team Alpha","scores":["Scores: Team Bravo: 0 / Team Alpha: 1","MODE: WHOLE TEAM"],"latest":"Latest event / Objective interaction resolved.","details":["Uplink: capture by Alpha Leader.","example.alpha.team scores 1 point(s).","Objective payment: 0 AP (attempt policy)."],"msgs":["Winner: Team Alpha","Objective interaction resolved."],"active":"Alpha Leader #1 / Team Alpha"}.
