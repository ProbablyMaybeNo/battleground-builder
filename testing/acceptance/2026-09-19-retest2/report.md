# Visible browser acceptance

Source: 2a7714a9c3c5f5032cddd88a79e0bd16023ebcdb · 

NOT RUN and IN PROGRESS are bookkeeping states, not test outcomes. Missing work never counts as a pass.

## B23 — Round-2 retest on 2a7714a

### M23-01 — D3 retest: empty-ground click during setup — FAILED

Precondition: A two-team setup with at least two placed units, and the Battle panel open.

D3 is only partly fixed on 2a7714a. The new `runtime &&` guard works in a clean page session, but `combat.leave()` never clears `combat.runtime`, so after the user has started and left any battle — the normal case in a working session — an empty-ground click during setup again selects the first placed unit. Suggested direction: clear (or null) the runtime in leave(), or gate on the live battle's status rather than on the presence of a runtime object. Token clicks and live-battle selection are correct. Carried forward: LIVE BATTLE of setup "QA D3 clean" (8/8), camera Top down, calibration ctx.vars.cal.

- 1. **FAILED** With a unit selected, clicking empty ground at three different cells clears the selection each time
  - Observed: 🔴 PARTLY FIXED, still reproduces after any battle has been run. State A — the carried-forward session in which a battle had been started and left during M23-04: with the 8/8 setup resumed, all three empty-ground clicks (cells 32,8 / 31,26 / 30,14, each after selecting a different token) re-selected the first placed unit, Alpha Leader, and it persisted 800 ms later — exactly the 7abdfb7 and 6c5c475 behaviour (interactions 2–7). State B — a clean page session: after a reload (which clears the in-memory runtime) and a fresh 2-unit setup, the same clicks CLEARED the selection and it stayed clear (interactions 9–10). ⚠️ HOLD → 🔴 CONFIRMED, not a harness artefact: the roster confirms the units were placed exactly at 22.5, 19.5 and 24.5, 19.5, every empty cell resolved to bare CANVAS, and the same screen coordinates were used in both states. Cause: the new guard is `runtime && battleActive && first && !selectedId` (CombatPanel.tsx:123), but `combat.leave()` (state/combat.ts:80-87) never clears `runtime` — it only pauses and resets useBattle — so once any battle has been run and left, `runtime` stays truthy for the rest of the page session and the guard passes again during setup. (interaction 15)
- 2. **PASSED** Clicking a token still selects that token's unit
  - Observed: Token clicks select their own unit in both states: Bravo Scout, Alpha Trooper and Bravo Leader in state A (interactions 2, 4, 6) and Alpha Trooper and Alpha Leader in state B (interactions 9–10), each aimed at the drawn token centre. (interaction 15)
- 3. **PASSED** In a live battle, unit selection is unchanged: a unit is selected when the battle starts, and clicking a token selects it
  - Observed: Live battle unchanged: after Start battle a unit is already active ("Bravo Scout #8 / Team Bravo", interaction 12) and clicking a different unit's token switched the active unit to "Alpha Leader #1 / Team Alpha" (interaction 14). (interaction 15)

#### Interaction 1: Recorded setup: open the Battle panel and press "Resume current setup" (the 8/8 "QA R1 setup")

Expected: The setup is active with the Battle panel open

Observed: Resumed: {"brand":"BATTLE SETUP","panel":"Battle setup","selectedUnit":"Alpha Leader","rosterSelected":["Team Alpha"]}.

Action error: None

[before screenshot](M23-01-0001-before.png)

[after screenshot](M23-01-0001-after.png)

[Accessible browser state](M23-01-0001-state.yml)

#### Interaction 2: Click Bravo Scout's token at board 28.5, 21.5 (drawn centre)

Expected: Bravo Scout becomes the selected unit

Observed: After clicking Bravo Scout's token: selected unit "Bravo Scout", roster selection ["Team Bravo"].

Action error: None

[before screenshot](M23-01-0002-before.png)

[after screenshot](M23-01-0002-after.png)

[Accessible browser state](M23-01-0002-state.yml)

#### Interaction 3: With Bravo Scout selected, click empty ground at board cell 32,8 and wait 800 ms

Expected: The selection clears and stays clear

Observed: After the empty-ground click at 32,8: selected unit "Alpha Leader"; 800 ms later "Alpha Leader" (roster ["Team Alpha"]).

Action error: None

[before screenshot](M23-01-0003-before.png)

[after screenshot](M23-01-0003-after.png)

[Accessible browser state](M23-01-0003-state.yml)

#### Interaction 4: Click Alpha Trooper's token at board 24.5, 19.5 (drawn centre)

Expected: Alpha Trooper becomes the selected unit

Observed: After clicking Alpha Trooper's token: selected unit "Alpha Trooper", roster selection ["Team Alpha"].

Action error: None

[before screenshot](M23-01-0004-before.png)

[after screenshot](M23-01-0004-after.png)

[Accessible browser state](M23-01-0004-state.yml)

#### Interaction 5: With Alpha Trooper selected, click empty ground at board cell 31,26 and wait 800 ms

Expected: The selection clears and stays clear

Observed: After the empty-ground click at 31,26: selected unit "Alpha Leader"; 800 ms later "Alpha Leader" (roster ["Team Alpha"]).

Action error: None

[before screenshot](M23-01-0005-before.png)

[after screenshot](M23-01-0005-after.png)

[Accessible browser state](M23-01-0005-state.yml)

#### Interaction 6: Click Bravo Leader's token at board 22.5, 21.5 (drawn centre)

Expected: Bravo Leader becomes the selected unit

Observed: After clicking Bravo Leader's token: selected unit "Bravo Leader", roster selection ["Team Bravo"].

Action error: None

[before screenshot](M23-01-0006-before.png)

[after screenshot](M23-01-0006-after.png)

[Accessible browser state](M23-01-0006-state.yml)

#### Interaction 7: With Bravo Leader selected, click empty ground at board cell 30,14 and wait 800 ms

Expected: The selection clears and stays clear

Observed: After the empty-ground click at 30,14: selected unit "Alpha Leader"; 800 ms later "Alpha Leader" (roster ["Team Alpha"]).

Action error: None

[before screenshot](M23-01-0007-before.png)

[after screenshot](M23-01-0007-after.png)

[Accessible browser state](M23-01-0007-state.yml)

#### Interaction 8: Diagnostic: reload the page (which clears the in-memory battle runtime), set the camera to Top down again, then reopen the Battle panel and press "Resume current setup"

Expected: A setup with no battle run in this page session

Observed: After reload: readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP"; resumed {"brand":"BOARD EDITOR","selectedUnit":null,"rosterSelected":[]}.

Action error: None

[before screenshot](M23-01-0008-before.png)

[after screenshot](M23-01-0008-after.png)

[Accessible browser state](M23-01-0008-state.yml)

#### Interaction 9: Diagnostic (clean page session, no battle run since the reload): begin a fresh setup "QA D3 clean" with Team Alpha + Team Bravo and deploy two units at 22,19 and 24,19

Expected: A setup with two placed units

Observed: Fresh setup: begin pressed; {"brand":"BATTLE SETUP","selectedUnit":"Alpha Trooper","nav":"Deploy · 2/8"}.

Action error: None

[before screenshot](M23-01-0009-before.png)

[after screenshot](M23-01-0009-after.png)

[Accessible browser state](M23-01-0009-state.yml)

#### Interaction 10: Clean session: click Alpha Trooper's token, then click empty ground at cell 31,26 and wait

Expected: The selection clears and stays clear

Observed: Alpha Trooper token → "Alpha Trooper"; empty 31,26 → null; after 800 ms null.

Action error: None

[before screenshot](M23-01-0010-before.png)

[after screenshot](M23-01-0010-after.png)

[Accessible browser state](M23-01-0010-state.yml)

#### Interaction 11: Clean session: click Alpha Leader's token, then click empty ground at cell 30,14 and wait

Expected: The selection clears and stays clear

Observed: Alpha Leader token → "Alpha Leader"; empty 30,14 → null; after 800 ms null.

Action error: None

[before screenshot](M23-01-0011-before.png)

[after screenshot](M23-01-0011-after.png)

[Accessible browser state](M23-01-0011-state.yml)

#### Interaction 12: Deploy the remaining six units (x 26.5–28.5 × 19.5 and 22.5–28.5 × 21.5) so the battle can start

Expected: Deploy · 8/8, readiness Ready

Observed: Deployed: {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready"}.

Action error: None

[before screenshot](M23-01-0012-before.png)

[after screenshot](M23-01-0012-after.png)

[Accessible browser state](M23-01-0012-state.yml)

#### Interaction 13: Open "Rules & play" and press "Start battle"

Expected: LIVE BATTLE starts with a unit already selected in the combat controls

Observed: Start pressed: {"brand":"LIVE BATTLE","activeUnit":"Bravo Scout #8 / Team Bravo","header":"BATTLE / ROUND 1"}.

Action error: None

[before screenshot](M23-01-0013-before.png)

[after screenshot](M23-01-0013-after.png)

[Accessible browser state](M23-01-0013-state.yml)

#### Interaction 14: In the live battle, click Bravo Scout's token (cell 28,21 drawn centre)

Expected: The active unit changes to Bravo Scout

Observed: After the live token click: {"brand":"LIVE BATTLE","activeUnit":"Bravo Scout #8 / Team Bravo","header":"BATTLE / ROUND 1"}.

Action error: None

[before screenshot](M23-01-0014-before.png)

[after screenshot](M23-01-0014-after.png)

[Accessible browser state](M23-01-0014-state.yml)

#### Interaction 15: In the live battle, click Alpha Leader's token (cell 22,19 drawn centre) — a different unit from the active one

Expected: The active unit changes to Alpha Leader

Observed: Active unit before "Bravo Scout #8 / Team Bravo" → after clicking Alpha Leader's token "Alpha Leader #1 / Team Alpha".

Action error: None

[before screenshot](M23-01-0015-before.png)

[after screenshot](M23-01-0015-after.png)

[Accessible browser state](M23-01-0015-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-19T23:32:31.192Z",
    "mission": "M23-01"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.

### M23-02 — D5 retest: deployment versus Start battle — PASSED

Precondition: A two-team setup on a board with a water feature and a building corner.

D5 FIXED on 2a7714a. previewPlacementChecked now runs positionErrors, so water and wall-clearance positions are refused at placement with the reason on the unit's ghost and in the status bar, nothing is placed, and a legal Ready setup still starts. This closes the gap left by 6c5c475, where those positions were accepted at placement and only flagged in readiness. Note for the campaign record: missions M14-03/M14-03A expected water deployment to succeed — that expectation is now superseded by this fix, not a regression. Carried forward: Alpha Scout has a 1.4 in base; water sits at 31,23; LIVE BATTLE of "QA D5 round2".

- 1. **PASSED** A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there
  - Observed: Water is now refused AT PLACEMENT. With the 2 × 2 "Test Rivers / lakes" moved to 31,23, hovering Alpha Leader over 31.5, 23.5 showed the ghost "Alpha Leader · The model base overlaps blocked geometry." instead of "CLICK TO DEPLOY", the click placed nothing (roster entry stayed "Alpha Leader · Reserve", Deploy · 0/8) and the status bar read "The model base overlaps blocked geometry." (interaction 5, screenshot M23-02-0005-after.png). The reason is carried on the unit's own ghost, so it names the unit. At 7abdfb7 and 6c5c475 this position was accepted at placement. (interaction 8)
- 2. **PASSED** A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts
  - Observed: The wall-clearance case behaves the same way. Alpha Scout was given a 1.4 in base (radius 0.7 + 0.06 clearance > the 0.707 in corner distance, the original D5 geometry); hovering 28.5, 17.5 beside the Operations corner (28,17) showed "Alpha Scout · The model base overlaps blocked geometry.", the click placed nothing and the roster stayed "Alpha Scout · Reserve" at 0/8 (interaction 6). (interaction 8)
- 3. **PASSED** No setup that deployment reports as Ready is refused at Start battle
  - Observed: No Ready setup is refused at Start. Deploying all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5) gave "Deploy · 8/8" with "Deployment readiness · Ready" and no readiness items, and "Start battle" opened LIVE BATTLE / ROUND 1 with no refusal message (interactions 7–8). (interaction 8)

#### Interaction 1: Recorded setup: press "Back to board editor" to leave the live battle

Expected: The board editor is shown

Observed: After leaving: brand "BOARD EDITOR".

Action error: None

[before screenshot](M23-02-0001-before.png)

[after screenshot](M23-02-0001-after.png)

[Accessible browser state](M23-02-0001-state.yml)

#### Interaction 2: Recorded setup: Library > Units > Edit Alpha Scout, set Base diameter 1.4 (so base radius 0.7 + 0.06 clearance exceeds the 0.707 in corner distance) and Save

Expected: Alpha Scout has a 1.4 in base, as in the original D5 case

Observed: Alpha Scout base diameter is now 1.4 (Save pressed).

Action error: None

[before screenshot](M23-02-0002-before.png)

[after screenshot](M23-02-0002-after.png)

[Accessible browser state](M23-02-0002-state.yml)

#### Interaction 3: Recorded setup: Structures > On board, select "Test Rivers / lakes", open "Dimensions & appearance" and set Position X 31, Y 23

Expected: The 2 × 2 water feature sits at 31,23, in view beside the Battle panel

Observed: Position fields {"x":{"count":1,"visible":true,"enabled":true},"y":{"count":1,"visible":true,"enabled":true}}; water now ["Test Rivers / lakes@31,23 2x2"].

Action error: None

[before screenshot](M23-02-0003-before.png)

[after screenshot](M23-02-0003-after.png)

[Accessible browser state](M23-02-0003-state.yml)

#### Interaction 4: Recorded setup: open the Battle panel and begin a new setup "QA D5 round2" with Team Alpha + Team Bravo

Expected: A fresh 8-unit setup on the board with the water at 31,23

Observed: Begin setup pressed: {"nav":"Deploy · 0/8","readiness":"Deployment readiness · 1 to check"}.

Action error: None

[before screenshot](M23-02-0004-before.png)

[after screenshot](M23-02-0004-after.png)

[Accessible browser state](M23-02-0004-state.yml)

#### Interaction 5: Select Alpha Leader, press "Arm placement", hover the water at board cell 31,23 and read the ghost, then click

Expected: The water position is refused at placement with a readable, unit-named reason, or it is accepted

Observed: Water (31.5, 23.5): ghost "Alpha LeaderThe model base overlaps blocked geometry."; after the click roster entry 1 is "Alpha Leader · Reserve", Deploy · 0/8, status "The model base overlaps blocked geometry.", readiness "Deployment readiness · 1 to check".

Action error: None

[before screenshot](M23-02-0005-before.png)

[after screenshot](M23-02-0005-after.png)

[Accessible browser state](M23-02-0005-state.yml)

#### Interaction 6: Select Alpha Scout (1.4 in base), press "Arm placement", hover board cell 28,17 — 0.707 in from the Operations building corner — read the ghost, then click

Expected: The wall-clearance position is refused at placement with a readable, unit-named reason, or it is accepted

Observed: Corner (28.5, 17.5): ghost "Alpha ScoutThe model base overlaps blocked geometry."; after the click roster entry 4 is "Alpha Scout · Reserve", Deploy · 0/8, status "The model base overlaps blocked geometry.", readiness "Deployment readiness · 1 to check".

Action error: None

[before screenshot](M23-02-0006-before.png)

[after screenshot](M23-02-0006-after.png)

[Accessible browser state](M23-02-0006-state.yml)

#### Interaction 7: Deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5)

Expected: Deploy · 8/8 with readiness Ready

Observed: After deploying legally: {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready","items":[]}; roster ["Alpha Leader · Placed · 22.5, 19.5″","Alpha Trooper · Placed · 24.5, 19.5″","Alpha Trooper · Placed · 26.5, 19.5″","Alpha Scout · Placed · 28.5, 19.5″","Bravo Leader · Placed · 22.5, 21.5″","Bravo Trooper · Placed · 24.5, 21.5″","Bravo Trooper · Placed · 26.5, 21.5″","Bravo Scout · Placed · 28.5, 21.5″"].

Action error: None

[before screenshot](M23-02-0007-before.png)

[after screenshot](M23-02-0007-after.png)

[Accessible browser state](M23-02-0007-state.yml)

#### Interaction 8: Open "Rules & play" and press "Start battle"

Expected: The Ready setup starts (no refusal)

Observed: Start battle pressed: {"brand":"LIVE BATTLE","msgs":[]} {"header":"BATTLE / ROUND 1","live":["Team Bravo","playing"]}.

Action error: None

[before screenshot](M23-02-0008-before.png)

[after screenshot](M23-02-0008-after.png)

[Accessible browser state](M23-02-0008-state.yml)

### M23-03 — D8 retest: objective manual dice — PASSED

Precondition: `verification/phase2-first-battle.json` imported and started, with the objective check pending and saved as a portable battle.

D8 FIXED on 2a7714a. CombatPanel now omits the combat Rolls override for objectiveInteract in the spread as well as in the computation, so the dice entered in "Objective manual dice" reach the runtime: an entered 1 fails the check and an entered 6 succeeds, both recorded as manualRolls on the resolving event. Carried forward: the first-battle fixture is finished (Winner: Cyan) with its pending-check portable save in IndexedDB.

- 1. **PASSED** With the combat Rolls field empty, objective dice 1 fails the check using [1]
  - Observed: From the pending first-battle check (Scout #1 capture, saved as a portable battle), with the combat Rolls field EMPTY and Objective manual dice "1": the check FAILED — "Objective check failed.", "Objective check failed; objective state unchanged.", scores 0/0 — and the resolving event in the saved battle records manualRolls [1], rolls [1], success false (interaction 4). The entered die was used. At 6c5c475 the same case succeeded with seeded [6] and no manualRolls; at 7abdfb7 it also succeeded. (interaction 6)
- 2. **PASSED** With combat Rolls "1" and objective dice 6, the check succeeds using [6]
  - Observed: With combat Rolls "1" and Objective manual dice "6": the check SUCCEEDED using the entered dice — "cyan scores 1 point(s).", outcome "Winner: Cyan", and the saved event records manualRolls [6], rolls [6], success true (interaction 5). The combat Rolls value no longer leaks into the objective check, and the objective dice are no longer discarded. (interaction 6)
- 3. **PASSED** The PHASE2-QUICKSTART flow (enter 6, Resolve objective check) still ends "Winner: Cyan"
  - Observed: PHASE2-QUICKSTART step 5 (combat Rolls cleared, Objective manual dice 6, Resolve objective check): "Objective interaction resolved.", "cyan scores 1 point(s).", "Objective payment: 1 AP", outcome "Winner: Cyan", with manualRolls [6] recorded (interaction 6) — the documented flow now works because the entered dice are used, not because seed 42 happens to roll a 6. (interaction 6)

#### Interaction 1: Recorded setup (PHASE2-QUICKSTART "First battle in five minutes", step 1): open "Battle files and examples", press "Import battle" and choose verification/phase2-first-battle.json

Expected: The first-battle fixture loads as a live battle

Observed: Import true: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"msgs":["STATUS: Battle restored with its original state."],"units":["Scout #1 / Cyan","Scout #2 / Cyan","Scout #3 / Amber","Scout #4 / Amber"]}.

Action error: None

[before screenshot](M23-03-0001-before.png)

[after screenshot](M23-03-0001-after.png)

[Accessible browser state](M23-03-0001-state.yml)

#### Interaction 2: Recorded setup (steps 2-3): choose Scout #1 as Active unit and press "capture objective"

Expected: A "Pending objective check" opens

Observed: capture objective pressed: {"group":true,"latest":"Latest event / Objective check awaits dice.","details":["Enter manual dice or resolve with seeded dice."],"unit":"Scout / HP 3 / actions 2/2 AP"}.

Action error: None

[before screenshot](M23-03-0002-before.png)

[after screenshot](M23-03-0002-after.png)

[Accessible browser state](M23-03-0002-state.yml)

#### Interaction 3: Recorded setup: with the check pending, open "Battle files and examples" > "Portable saves and recovery" and press "Save portable battle"

Expected: The pending state is saved so each variant can reload it

Observed: Save portable battle pressed: ["STATUS: Portable battle saved in the local database with its previous copy."].

Action error: None

[before screenshot](M23-03-0003-before.png)

[after screenshot](M23-03-0003-after.png)

[Accessible browser state](M23-03-0003-state.yml)

#### Interaction 4: Check 1: Load portable battle; leave the combat Rolls field EMPTY; enter 1 in Objective manual dice; Resolve objective check; Save and read the dice on the resolving event

Expected: The check fails using the entered [1]

Observed: Load pressed (pending after load true); combat Rolls set ""; Objective manual dice set "1". Resolve pressed: latest "Latest event / Objective check failed." ["Objective check failed; objective state unchanged.","Objective payment: 1 AP (attempt policy)."]; outcome null; Scores: Cyan: 0 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective check failed.","details":["Objective check failed; objective state unchanged.","Objective payment: 1 AP (attempt policy)."],"manualKey":true,"manualRolls":[1],"rolls":[1],"kept":[1],"success":false,"seed":42}.

Action error: None

[before screenshot](M23-03-0004-before.png)

[after screenshot](M23-03-0004-after.png)

[Accessible browser state](M23-03-0004-state.yml)

#### Interaction 5: Check 2: Load portable battle; set the combat Rolls field to "1"; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice

Expected: The check succeeds using the entered [6], not the combat Rolls value

Observed: Load pressed (pending after load true); combat Rolls set "1"; Objective manual dice set "6". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":true,"manualRolls":[6],"rolls":[6],"kept":[6],"success":true,"seed":42}.

Action error: None

[before screenshot](M23-03-0005-before.png)

[after screenshot](M23-03-0005-after.png)

[Accessible browser state](M23-03-0005-state.yml)

#### Interaction 6: Check 3 (PHASE2-QUICKSTART step 5): Load portable battle; clear the combat Rolls field; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice

Expected: Cyan wins; the check used [6]

Observed: Load pressed (pending after load true); combat Rolls set ""; Objective manual dice set "6". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":true,"manualRolls":[6],"rolls":[6],"kept":[6],"success":true,"seed":42}.

Action error: None

[before screenshot](M23-03-0006-before.png)

[after screenshot](M23-03-0006-after.png)

[Accessible browser state](M23-03-0006-state.yml)

### M23-04 — R1 retest: editor notices in the status bar — FAILED

Precondition: Fresh profile, board editor. The D4 checks are included because the R1 fix changes the expression that made D4's pause cue visible.

R1 is FIXED: editor notices are visible again in the status bar (save, refused overlapping build, legal build, and after a battle has run), and the automated core tier is back to 22/22. The mission FAILS on check 2 because the same change REGRESSED D4: leaving a battle SETUP now shows no pause cue at all (the status bar keeps a stale editor notice), although "Resume current setup" still restores the setup exactly. The new notice added in combat.ts leave() only covers leaving a live battle. Carried forward: test content added; setup "QA R1 setup" 8/8 paused; a battle has been started and left; camera Top down with calibration ctx.vars.cal.

- 1. **PASSED** In a fresh profile, Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"
  - Observed: Fresh profile (localStorage empty at load): the status bar read the editor line "Workspace ready. Open Board to start a blank sector." — not "No active battle." as on 6c5c475. "Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 2). In Build mode a right-drag over the "Operations" building was refused and the status bar read "Structures cannot overlap. Place them edge to edge to join." (interaction 4; board unchanged at 8 structures). Control: a legal right-drag in free space built "Building 04" and showed "Building 04 placed · 3 × 3″" (interaction 5), then Undo restored 8 structures. Every editor notice is visible again; R1 is fixed. (interaction 13)
- 2. **FAILED** After leaving a setup the pause cue is still visible, and "Resume current setup" restores the setup exactly (D4's checks)
  - Observed: 🔴 D4 HAS REGRESSED with this fix. After deploying 8/8 and pressing "Back to board editor" from the SETUP (interaction 9), the status bar showed the stale editor notice "Test board examples added. Undo available." and the string "Battle paused" appeared NOWHERE in the page (screenshot M23-04-0009-after.png). D4's check 1 — a visible cue that the setup is paused and can be resumed — no longer holds; it passed on 6c5c475 (M22-04). D4 check 2 still holds: "Resume current setup" restored the setup exactly (8/8, roster identical entry-for-entry). Cause: App.tsx now renders battle.active ? battle.message : notice, so battle.message ("Battle paused. Resume to continue deployment.", set by battle.ts stop()) is unreachable while inactive, and the new editor notice added in combat.ts leave() covers only leaving a LIVE BATTLE, not leaving a setup. (interaction 13)
- 3. **PASSED** After a battle has run and been left, an editor action's notice is shown, not the last battle line
  - Observed: After a battle had run: Start battle → LIVE BATTLE / ROUND 1 with status "Initiative determined." (interaction 11); "Back to board editor" then showed the new editor notice "Battle paused. Original editor board restored." (interaction 12), i.e. a cue for the battle-leave path and not a stale battle line; and "Save board" then showed "Board saved in this browser. Export JSON for a portable copy." (interaction 13). Editor notices are shown after a battle has run. (interaction 13)
- 4. **PASSED** The QA core tier returns BLD-002 and PER-001…PER-003 to PASS
  - Observed: The QA core tier was re-run on this commit while the session was idle: RUN-0012 — 22 missions, 22 PASS, 0 FAIL. BLD-002, PER-001, PER-002 and PER-003 are all back to PASS (they failed on 6c5c475 in RUN-0011 with "Received string: \"No active battle.\""). Evidence: testing/reports/RUN-0012.md. (interaction 13)

#### Interaction 1: Open the production app at http://127.0.0.1:5231 in the fresh test profile and read the status bar

Expected: The editor loads with the sample board

Observed: Loaded "NEXUS — Skirmish Board Builder" (Chrome/153.0.0.0), brand "BOARD EDITOR"; localStorage keys []; status bar {"text":"Workspace ready. Open Board to start a blank sector.","title":"Workspace ready. Open Board to start a blank sector."}.

Action error: None

[before screenshot](M23-04-0001-before.png)

[after screenshot](M23-04-0001-after.png)

[Accessible browser state](M23-04-0001-state.yml)

#### Interaction 2: Press "Save board" in the toolbar and read the status bar

Expected: The status bar shows the editor notice for the save

Observed: After Save board: status bar {"text":"Board saved in this browser. Export JSON for a portable copy.","title":"Board saved in this browser. Export JSON for a portable copy."}; named save "Outpost / Sector 07"; notices {"alerts":[],"statuses":["Board saved in this browser. Export JSON for a portable copy."]}.

Action error: None

[before screenshot](M23-04-0002-before.png)

[after screenshot](M23-04-0002-after.png)

[Accessible browser state](M23-04-0002-state.yml)

#### Interaction 3: Open the Camera panel, choose "Top down", and close the panel

Expected: The CAMERA readout reads TOP so the board can be aimed at

Observed: Readouts "BOARD 36 × 36 INSTRUCTURES 08GRID 1 INSNAP ONCAMERA TOP".

Action error: None

[before screenshot](M23-04-0003-before.png)

[after screenshot](M23-04-0003-after.png)

[Accessible browser state](M23-04-0003-state.yml)

#### Interaction 4: Build mode: right-drag a footprint from board cell 22,12 to 24,14 over the "Operations" building (21–28 × 11–17) so the build is refused, then read the status bar

Expected: The refusal reason ("Structures cannot overlap…") is shown in the status bar

Observed: Refused build over "Operations": board {"name":"Outpost / Sector 07","size":"36x36","structures":8} → {"name":"Outpost / Sector 07","size":"36x36","structures":8}; status bar {"text":"Structures cannot overlap. Place them edge to edge to join.","title":"Structures cannot overlap. Place them edge to edge to join."}; notices {"alerts":[],"statuses":["Structures cannot overlap. Place them edge to edge to join."]}.

Action error: None

[before screenshot](M23-04-0004-before.png)

[after screenshot](M23-04-0004-after.png)

[Accessible browser state](M23-04-0004-state.yml)

#### Interaction 5: Control: right-drag a footprint in free space from board cell 30,4 to 32,6, read the status bar, then press Undo and return to Select mode

Expected: A legal build succeeds and shows its own notice; Undo removes it

Observed: Legal build: board {"name":"Outpost / Sector 07","size":"36x36","structures":9}; status bar {"text":"Building 04 placed · 3 × 3″","title":"Building 04 placed · 3 × 3″"}. After Undo {"name":"Outpost / Sector 07","size":"36x36","structures":8}.

Action error: None

[before screenshot](M23-04-0005-before.png)

[after screenshot](M23-04-0005-after.png)

[Accessible browser state](M23-04-0005-state.yml)

#### Interaction 6: Recorded setup: open the Library panel, open "Test content" and press "Add test content"

Expected: The library gains the example teams

Observed: Add test content pressed; status bar "Test board examples added. Undo available.".

Action error: None

[before screenshot](M23-04-0006-before.png)

[after screenshot](M23-04-0006-after.png)

[Accessible browser state](M23-04-0006-state.yml)

#### Interaction 7: Recorded setup: open the Battle panel, keep Team Alpha + Team Bravo selected, name the battle "QA R1 setup" and press Begin setup

Expected: An 8-unit setup opens

Observed: Begin setup pressed: {"brand":"BATTLE SETUP","status":"Deployment ready. Select a unit to place.","nav":["Deploy · 0/8","Rules & play"],"roster":["Alpha Leader · Reserve","Alpha Trooper · Reserve","Alpha Trooper · Reserve","Alpha Scout · Reserve","Bravo Leader · Reserve","Bravo Trooper · Reserve","Bravo Trooper · Reserve","Bravo Scout · Reserve"],"resume":false,"pausedText":false}.

Action error: None

[before screenshot](M23-04-0007-before.png)

[after screenshot](M23-04-0007-after.png)

[Accessible browser state](M23-04-0007-state.yml)

#### Interaction 8: Recorded setup: deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5)

Expected: Deploy · 8/8, readiness Ready

Observed: Deployed: {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready"}; state {"brand":"BATTLE SETUP","status":"Unit placed.","nav":["Deploy · 8/8","Rules & play"],"roster":["Alpha Leader · Placed · 22.5, 19.5″","Alpha Trooper · Placed · 24.5, 19.5″","Alpha Trooper · Placed · 26.5, 19.5″","Alpha Scout · Placed · 28.5, 19.5″","Bravo Leader · Placed · 22.5, 21.5″","Bravo Trooper · Placed · 24.5, 21.5″","Bravo Trooper · Placed · 26.5, 21.5″","Bravo Scout · Placed · 28.5, 21.5″"],"resume":false,"pausedText":false}.

Action error: None

[before screenshot](M23-04-0008-before.png)

[after screenshot](M23-04-0008-after.png)

[Accessible browser state](M23-04-0008-state.yml)

#### Interaction 9: Press "Back to board editor" while the setup is in progress, and read the status bar

Expected: A visible cue says the setup is paused and can be resumed (D4 check 1)

Observed: After Back to board editor: brand "BOARD EDITOR", status bar "Test board examples added. Undo available.", "Battle paused" anywhere in the page false.

Action error: None

[before screenshot](M23-04-0009-before.png)

[after screenshot](M23-04-0009-after.png)

[Accessible browser state](M23-04-0009-state.yml)

#### Interaction 10: Open the Battle panel and press "Resume current setup"

Expected: The setup returns exactly as it was left (D4 check 2)

Observed: After Resume: brand "BATTLE SETUP", nav ["Deploy · 8/8","Rules & play"], status "Deployment resumed."; roster identical to before leaving: true.

Action error: None

[before screenshot](M23-04-0010-before.png)

[after screenshot](M23-04-0010-after.png)

[Accessible browser state](M23-04-0010-state.yml)

#### Interaction 11: Open "Rules & play" and press "Start battle", then read the status bar

Expected: A live battle starts

Observed: Start battle pressed: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","status":"Initiative determined."}.

Action error: None

[before screenshot](M23-04-0011-before.png)

[after screenshot](M23-04-0011-after.png)

[Accessible browser state](M23-04-0011-state.yml)

#### Interaction 12: Press "Back to board editor" to leave the live battle, and read the status bar

Expected: Leaving the battle shows a cue and returns the editor board

Observed: After leaving the live battle: {"brand":"BOARD EDITOR","status":"Battle paused. Original editor board restored.","paused":true}.

Action error: None

[before screenshot](M23-04-0012-before.png)

[after screenshot](M23-04-0012-after.png)

[Accessible browser state](M23-04-0012-state.yml)

#### Interaction 13: Press "Save board" in the toolbar and read the status bar

Expected: The editor notice for the save is shown, not the last battle line

Observed: After Save board (following a battle): status bar "Board saved in this browser. Export JSON for a portable copy."; named save "Outpost / Sector 07".

Action error: None

[before screenshot](M23-04-0013-before.png)

[after screenshot](M23-04-0013-after.png)

[Accessible browser state](M23-04-0013-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-19T23:26:16.538Z",
    "mission": "M23-04"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at first load — the known library deprecation, not an application error.
