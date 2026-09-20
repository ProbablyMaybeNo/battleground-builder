# Round-2 retest interactions — D8 (run 2026-09-19T23-25-20-543Z, commit 2a7714a)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M23-03 — D8 retest: objective manual dice — **PASSED**

**Outcome:** D8 FIXED on 2a7714a. CombatPanel now omits the combat Rolls override for objectiveInteract in the spread as well as in the computation, so the dice entered in "Objective manual dice" reach the runtime: an entered 1 fails the check and an entered 6 succeeds, both recorded as manualRolls on the resolving event. Carried forward: the first-battle fixture is finished (Winner: Cyan) with its pending-check portable save in IndexedDB.


**Check 1 — PASSED:** With the combat Rolls field empty, objective dice 1 fails the check using [1]

From the pending first-battle check (Scout #1 capture, saved as a portable battle), with the combat Rolls field EMPTY and Objective manual dice "1": the check FAILED — "Objective check failed.", "Objective check failed; objective state unchanged.", scores 0/0 — and the resolving event in the saved battle records manualRolls [1], rolls [1], success false (interaction 4). The entered die was used. At 6c5c475 the same case succeeded with seeded [6] and no manualRolls; at 7abdfb7 it also succeeded.


**Check 2 — PASSED:** With combat Rolls "1" and objective dice 6, the check succeeds using [6]

With combat Rolls "1" and Objective manual dice "6": the check SUCCEEDED using the entered dice — "cyan scores 1 point(s).", outcome "Winner: Cyan", and the saved event records manualRolls [6], rolls [6], success true (interaction 5). The combat Rolls value no longer leaks into the objective check, and the objective dice are no longer discarded.


**Check 3 — PASSED:** The PHASE2-QUICKSTART flow (enter 6, Resolve objective check) still ends "Winner: Cyan"

PHASE2-QUICKSTART step 5 (combat Rolls cleared, Objective manual dice 6, Resolve objective check): "Objective interaction resolved.", "cyan scores 1 point(s).", "Objective payment: 1 AP", outcome "Winner: Cyan", with manualRolls [6] recorded (interaction 6) — the documented flow now works because the entered dice are used, not because seed 42 happens to roll a 6.


### M23-03 interaction 1 — 2026-09-19T23:41:32.836Z

**Step:** Recorded setup (PHASE2-QUICKSTART "First battle in five minutes", step 1): open "Battle files and examples", press "Import battle" and choose verification/phase2-first-battle.json

**Expected:** The first-battle fixture loads as a live battle

**Observed:** Import true: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"msgs":["STATUS: Battle restored with its original state."],"units":["Scout #1 / Cyan","Scout #2 / Cyan","Scout #3 / Amber","Scout #4 / Amber"]}.


### M23-03 interaction 2 — 2026-09-19T23:41:39.406Z

**Step:** Recorded setup (steps 2-3): choose Scout #1 as Active unit and press "capture objective"

**Expected:** A "Pending objective check" opens

**Observed:** capture objective pressed: {"group":true,"latest":"Latest event / Objective check awaits dice.","details":["Enter manual dice or resolve with seeded dice."],"unit":"Scout / HP 3 / actions 2/2 AP"}.


### M23-03 interaction 3 — 2026-09-19T23:41:43.251Z

**Step:** Recorded setup: with the check pending, open "Battle files and examples" > "Portable saves and recovery" and press "Save portable battle"

**Expected:** The pending state is saved so each variant can reload it

**Observed:** Save portable battle pressed: ["STATUS: Portable battle saved in the local database with its previous copy."].


### M23-03 interaction 4 — 2026-09-19T23:41:50.256Z

**Step:** Check 1: Load portable battle; leave the combat Rolls field EMPTY; enter 1 in Objective manual dice; Resolve objective check; Save and read the dice on the resolving event

**Expected:** The check fails using the entered [1]

**Observed:** Load pressed (pending after load true); combat Rolls set ""; Objective manual dice set "1". Resolve pressed: latest "Latest event / Objective check failed." ["Objective check failed; objective state unchanged.","Objective payment: 1 AP (attempt policy)."]; outcome null; Scores: Cyan: 0 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective check failed.","details":["Objective check failed; objective state unchanged.","Objective payment: 1 AP (attempt policy)."],"manualKey":true,"manualRolls":[1],"rolls":[1],"kept":[1],"success":false,"seed":42}.


### M23-03 interaction 5 — 2026-09-19T23:42:05.140Z

**Step:** Check 2: Load portable battle; set the combat Rolls field to "1"; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice

**Expected:** The check succeeds using the entered [6], not the combat Rolls value

**Observed:** Load pressed (pending after load true); combat Rolls set "1"; Objective manual dice set "6". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":true,"manualRolls":[6],"rolls":[6],"kept":[6],"success":true,"seed":42}.


### M23-03 interaction 6 — 2026-09-19T23:42:18.581Z

**Step:** Check 3 (PHASE2-QUICKSTART step 5): Load portable battle; clear the combat Rolls field; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice

**Expected:** Cyan wins; the check used [6]

**Observed:** Load pressed (pending after load true); combat Rolls set ""; Objective manual dice set "6". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":true,"manualRolls":[6],"rolls":[6],"kept":[6],"success":true,"seed":42}.
