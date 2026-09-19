# Retest interactions — D8 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-08 — D8 retest: objective manual dice — **FAILED**

**Outcome:** D8 STILL FAILS on 6c5c475, by a new route: Objective manual dice are ignored in every case. The fix stopped the combat Rolls field overriding the objective check, but the same wrapper now overwrites the objective check's own manualRolls with undefined, so every objective check uses seeded dice (entered 1 still succeeded with seeded [6]). The quickstart flow still ends "Winner: Cyan" only because seed 42 rolls a 6. Carried forward: first-battle fixture finished (Winner: Cyan); its pending-check portable save remains in IndexedDB.


**Check 1 — FAILED:** With the combat Rolls field empty, objective dice 1 fails the check using [1]

🔴 CONFIRMED — D8 NOT fixed. From the pending portable save (Scout #1 capture, "Objective check awaits dice."), combat Rolls EMPTY and Objective manual dice "1" (the field read back "1" before Resolve): the check SUCCEEDED — "cyan scores 1 point(s).", "Winner: Cyan" — and the resolving event in the saved battle records seeded rolls [6] (seed 42) with NO manualRolls in the audit (interaction 4). The entered 1 was ignored. ⚠️ HOLD → 🔴 CONFIRMED in source: the fixed wrapper (CombatPanel.tsx:209-216) computes manualRolls = ("manualRolls" in action && action.type !== 'objectiveInteract') ? parseRolls(manual) : undefined and then spreads { manualRolls } into every action that carries the key — so for objectiveInteract the entered dice from Phase2BattleControls.tsx:22 are overwritten with undefined (seeded). The runtime would use them (battleRuntime.ts:422 passes objectiveAction.manualRolls to the resolver).


**Check 2 — FAILED:** With combat Rolls "1" and objective dice 6, the check succeeds using [6]

Combat Rolls "1" and Objective manual dice "6" (interaction 5): the check succeeded with rolls [6], but the audit again has NO manualRolls and seed 42 — the 6 is the seeded die, not the entered one. Improvement since 7abdfb7: the combat Rolls "1" no longer overrides the objective check (at 7abdfb7 it produced manualRolls [1] and a failure). But the criterion — success "using [6]" from the entered dice — is not met: entered objective dice are still discarded.


**Check 3 — PASSED:** The PHASE2-QUICKSTART flow (enter 6, Resolve objective check) still ends "Winner: Cyan"

PHASE2-QUICKSTART step 5 (interaction 6): combat Rolls cleared, Objective manual dice 6, Resolve objective check → "Objective interaction resolved.", "cyan scores 1 point(s).", "Objective payment: 1 AP", outcome "Winner: Cyan". Note: as at 7abdfb7, the documented flow only appears to work because seed 42's first die is a 6 (the audit shows seeded [6], no manualRolls).


### M22-08 interaction 1 — 2026-09-19T21:48:40.235Z

**Step:** Recorded setup (PHASE2-QUICKSTART "First battle in five minutes", step 1): open "Battle files and examples", press "Import battle" and choose verification/phase2-first-battle.json

**Expected:** The first-battle fixture loads as a live battle

**Observed:** Import true: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"msgs":["STATUS: Battle restored with its original state."],"units":["Scout #1 / Cyan","Scout #2 / Cyan","Scout #3 / Amber","Scout #4 / Amber"]}.


### M22-08 interaction 2 — 2026-09-19T21:48:46.779Z

**Step:** Recorded setup (steps 2-3): choose Scout #1 as Active unit and press "capture objective"

**Expected:** A "Pending objective check" opens

**Observed:** capture objective pressed: {"group":true,"latest":"Latest event / Objective check awaits dice.","details":["Enter manual dice or resolve with seeded dice."],"unit":"Scout / HP 3 / actions 2/2 AP"}.


### M22-08 interaction 3 — 2026-09-19T21:48:50.628Z

**Step:** Recorded setup: with the check pending, open "Battle files and examples" > "Portable saves and recovery" and press "Save portable battle"

**Expected:** The pending state is saved so each variant can reload it

**Observed:** Save portable battle pressed: ["STATUS: Portable battle saved in the local database with its previous copy."].


### M22-08 interaction 4 — 2026-09-19T21:48:57.615Z

**Step:** Check 1: Load portable battle; leave the combat Rolls field EMPTY; enter 1 in Objective manual dice; Resolve objective check; Save and read the dice on the resolving event

**Expected:** The check fails using the entered [1]

**Observed:** Load pressed (pending after load true); combat Rolls set ""; Objective manual dice set "1". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":false,"manualRolls":null,"rolls":[6],"kept":[6],"success":true,"seed":42}.


### M22-08 interaction 5 — 2026-09-19T21:49:12.546Z

**Step:** Check 2: Load portable battle; set the combat Rolls field to "1"; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice

**Expected:** The check succeeds using the entered [6], not the combat Rolls value

**Observed:** Load pressed (pending after load true); combat Rolls set "1"; Objective manual dice set "6". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":false,"manualRolls":null,"rolls":[6],"kept":[6],"success":true,"seed":42}.


### M22-08 interaction 6 — 2026-09-19T21:49:26.080Z

**Step:** Check 3 (PHASE2-QUICKSTART step 5): Load portable battle; clear the combat Rolls field; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice

**Expected:** Cyan wins; the check used [6]

**Observed:** Load pressed (pending after load true); combat Rolls set ""; Objective manual dice set "6". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":false,"manualRolls":null,"rolls":[6],"kept":[6],"success":true,"seed":42}.
