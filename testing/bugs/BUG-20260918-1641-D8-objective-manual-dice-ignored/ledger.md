# Recorded interactions — D8 (M16-03)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M16-03 interaction 4 — 2026-09-18T23:39:32.700Z

**Step:** Step 5: enter 6 in "Objective manual dice" and press "Resolve objective check"

**Expected:** Documented result: Cyan wins, and the log records one check and one AP spent (record whether the check used the entered 6)

**Observed:** Combat Rolls field "". Resolve pressed: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","finished"],"outcome":"Winner: Cyan","unit":"Scout / HP 3 / actions 1/2 AP","scores":"Scores: Cyan: 1 / Amber: 0","latest":"Latest event / Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"msgs":["STATUS: Winner: Cyan","STATUS: Objective interaction resolved."],"pending":false,"log":"Full event log / 3","obj":{"objectives":[{"label":"Objective Relay objective","lines":["Relay objective1 points","At the source marker. Interaction range: 2″.","1 AP · payment attempt · scoring interaction · check hacking. Controlled by cyan.","capture: Resume a playing battle before interacting."],"buttons":["capture objective:disabled [Resume a playing battle before interacting.]"]}],"log":"Phase 2 event log / 3","victory":"Victory conditions reached. cyan wins."}}. Phase 2 log: "Phase 2 event log / 30. scenario · Scenario Standard manual scenario started.Board snapshot Relay skirmish; system starter-system r1. Reset is available.1. scenario · Scenario starting state applied.2. objective · Relay objective updated.Relay objective: capture by Scout. cyan scores 1 point(s).".

**Files:** `screenshots/M16-03-0004-after.png`, `M16-03-0004-state.yml`


## M16-03 interaction 5 — 2026-09-18T23:39:38.045Z

**Step:** S1 variant: "Load portable battle" again (check pending); in Manual dice entry set the combat Rolls field to "1"; enter 6 in "Objective manual dice" and press "Resolve objective check"; then clear the Rolls field

**Expected:** Record which dice the objective check used when the combat Rolls field is filled

**Observed:** Load pressed: {"pending":true,"unit":"Scout / HP 3 / actions 2/2 AP"}. Rolls "1". Resolve pressed: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"outcome":null,"unit":"Scout / HP 3 / actions 1/2 AP","scores":"Scores: Cyan: 0 / Amber: 0","latest":"Latest event / Objective check failed.","details":["Objective check failed; objective state unchanged.","Objective payment: 1 AP (attempt policy)."],"msgs":["STATUS: Objective check failed."],"pending":false,"log":"Full event log / 3","obj":{"objectives":[{"label":"Objective Relay objective","lines":["Relay objective0 points","At the source marker. Interaction range: 2″.","1 AP · payment attempt · scoring interaction · check hacking."],"buttons":["capture objective:enabled"]}],"log":"Phase 2 event log / 2","victory":null}}. Rolls cleared to "".

**Files:** `screenshots/M16-03-0005-after.png`, `M16-03-0005-state.yml`


## M16-03 interaction 6 — 2026-09-18T23:40:22.264Z

**Step:** Twice from the pending portable save: "Load portable battle", set the combat Rolls field (first empty, then "1"), enter 6 in Objective manual dice, "Resolve objective check", then Save and read the dice recorded on the resolving event in the saved battle

**Expected:** Record which dice the objective check used in each case

**Observed:** Rolls empty + objective dice 6: {"load":"pressed","rolls":"","resolve":"pressed","latest":"Latest event / Objective interaction resolved.","outcome":"Winner: Cyan","save":"pressed","check":{"summary":"Objective interaction resolved.","keys":["seq","round","teamId","action","summary","details","check"],"manual":null,"rolls":[6],"score":6,"success":true,"audit":"{\"after_face_rerolls\":[6],\"effective_armour\":0,\"effects\":{\"explode_max\":false,\"reroll_ones\":false},\"explosion_bonus\":[0],\"kept\":[6],\"mode\":\"sum\",\"natural\":null,\"original\":[6],\"rolls\":[6],\"score\":6,\"seed\":null,\"target\":{\"op\":\">=\",\"value\":4}}"}}. Rolls "1" + objective dice 6: {"load":"pressed","rolls":"1","resolve":"pressed","latest":"Latest event / Objective check failed.","outcome":null,"save":"pressed","check":{"summary":"Objective check failed.","keys":["seq","round","teamId","action","summary","details","check"],"manual":null,"rolls":[1],"score":1,"success":false,"audit":"{\"after_face_rerolls\":[1],\"effective_armour\":0,\"effects\":{\"explode_max\":false,\"reroll_ones\":false},\"explosion_bonus\":[0],\"kept\":[1],\"manualRolls\":[1],\"mode\":\"sum\",\"natural\":null,\"original\":[1],\"rolls\":[1],\"score\":1,\"seed\":null,\"target\":{\"op\":\">=\",\"value\":4}}"}}. Rolls field cleared afterwards.

**Files:** `screenshots/M16-03-0006-after.png`, `M16-03-0006-state.yml`


## M16-03 interaction 7 — 2026-09-18T23:41:28.006Z

**Step:** From the pending portable save again: "Load portable battle", leave the combat Rolls field empty, enter 1 (a failing roll for the 4+ check) in Objective manual dice, "Resolve objective check", then Save and read the recorded dice

**Expected:** If the entered 1 were used the check would fail; record the dice actually used

**Observed:** Load pressed; combat Rolls ""; Objective manual dice "1". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."], outcome Winner: Cyan. Saved check: {"summary":"Objective interaction resolved.","manualKey":false,"rolls":[6],"score":6,"success":true,"checkSeed":42,"checkKeys":["board_counts","board_hash","commands","engine","events","final_state","initial_state","result","schema","seed","version"]}.

**Files:** `screenshots/M16-03-0007-after.png`, `M16-03-0007-state.yml`
