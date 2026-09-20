# Round-2 retest interactions — D5 (run 2026-09-19T23-25-20-543Z, commit 2a7714a)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M23-02 — D5 retest: deployment versus Start battle — **PASSED**

**Outcome:** D5 FIXED on 2a7714a. previewPlacementChecked now runs positionErrors, so water and wall-clearance positions are refused at placement with the reason on the unit's ghost and in the status bar, nothing is placed, and a legal Ready setup still starts. This closes the gap left by 6c5c475, where those positions were accepted at placement and only flagged in readiness. Note for the campaign record: missions M14-03/M14-03A expected water deployment to succeed — that expectation is now superseded by this fix, not a regression. Carried forward: Alpha Scout has a 1.4 in base; water sits at 31,23; LIVE BATTLE of "QA D5 round2".


**Check 1 — PASSED:** A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there

Water is now refused AT PLACEMENT. With the 2 × 2 "Test Rivers / lakes" moved to 31,23, hovering Alpha Leader over 31.5, 23.5 showed the ghost "Alpha Leader · The model base overlaps blocked geometry." instead of "CLICK TO DEPLOY", the click placed nothing (roster entry stayed "Alpha Leader · Reserve", Deploy · 0/8) and the status bar read "The model base overlaps blocked geometry." (interaction 5, screenshot M23-02-0005-after.png). The reason is carried on the unit's own ghost, so it names the unit. At 7abdfb7 and 6c5c475 this position was accepted at placement.


**Check 2 — PASSED:** A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts

The wall-clearance case behaves the same way. Alpha Scout was given a 1.4 in base (radius 0.7 + 0.06 clearance > the 0.707 in corner distance, the original D5 geometry); hovering 28.5, 17.5 beside the Operations corner (28,17) showed "Alpha Scout · The model base overlaps blocked geometry.", the click placed nothing and the roster stayed "Alpha Scout · Reserve" at 0/8 (interaction 6).


**Check 3 — PASSED:** No setup that deployment reports as Ready is refused at Start battle

No Ready setup is refused at Start. Deploying all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5) gave "Deploy · 8/8" with "Deployment readiness · Ready" and no readiness items, and "Start battle" opened LIVE BATTLE / ROUND 1 with no refusal message (interactions 7–8).


### M23-02 interaction 1 — 2026-09-19T23:37:38.236Z

**Step:** Recorded setup: press "Back to board editor" to leave the live battle

**Expected:** The board editor is shown

**Observed:** After leaving: brand "BOARD EDITOR".


### M23-02 interaction 2 — 2026-09-19T23:37:41.829Z

**Step:** Recorded setup: Library > Units > Edit Alpha Scout, set Base diameter 1.4 (so base radius 0.7 + 0.06 clearance exceeds the 0.707 in corner distance) and Save

**Expected:** Alpha Scout has a 1.4 in base, as in the original D5 case

**Observed:** Alpha Scout base diameter is now 1.4 (Save pressed).


### M23-02 interaction 3 — 2026-09-19T23:37:58.310Z

**Step:** Recorded setup: Structures > On board, select "Test Rivers / lakes", open "Dimensions & appearance" and set Position X 31, Y 23

**Expected:** The 2 × 2 water feature sits at 31,23, in view beside the Battle panel

**Observed:** Position fields {"x":{"count":1,"visible":true,"enabled":true},"y":{"count":1,"visible":true,"enabled":true}}; water now ["Test Rivers / lakes@31,23 2x2"].


### M23-02 interaction 4 — 2026-09-19T23:38:42.824Z

**Step:** Recorded setup: open the Battle panel and begin a new setup "QA D5 round2" with Team Alpha + Team Bravo

**Expected:** A fresh 8-unit setup on the board with the water at 31,23

**Observed:** Begin setup pressed: {"nav":"Deploy · 0/8","readiness":"Deployment readiness · 1 to check"}.


### M23-02 interaction 5 — 2026-09-19T23:38:51.194Z

**Step:** Select Alpha Leader, press "Arm placement", hover the water at board cell 31,23 and read the ghost, then click

**Expected:** The water position is refused at placement with a readable, unit-named reason, or it is accepted

**Observed:** Water (31.5, 23.5): ghost "Alpha LeaderThe model base overlaps blocked geometry."; after the click roster entry 1 is "Alpha Leader · Reserve", Deploy · 0/8, status "The model base overlaps blocked geometry.", readiness "Deployment readiness · 1 to check".


### M23-02 interaction 6 — 2026-09-19T23:38:58.761Z

**Step:** Select Alpha Scout (1.4 in base), press "Arm placement", hover board cell 28,17 — 0.707 in from the Operations building corner — read the ghost, then click

**Expected:** The wall-clearance position is refused at placement with a readable, unit-named reason, or it is accepted

**Observed:** Corner (28.5, 17.5): ghost "Alpha ScoutThe model base overlaps blocked geometry."; after the click roster entry 4 is "Alpha Scout · Reserve", Deploy · 0/8, status "The model base overlaps blocked geometry.", readiness "Deployment readiness · 1 to check".


### M23-02 interaction 7 — 2026-09-19T23:39:59.290Z

**Step:** Deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5)

**Expected:** Deploy · 8/8 with readiness Ready

**Observed:** After deploying legally: {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready","items":[]}; roster ["Alpha Leader · Placed · 22.5, 19.5″","Alpha Trooper · Placed · 24.5, 19.5″","Alpha Trooper · Placed · 26.5, 19.5″","Alpha Scout · Placed · 28.5, 19.5″","Bravo Leader · Placed · 22.5, 21.5″","Bravo Trooper · Placed · 24.5, 21.5″","Bravo Trooper · Placed · 26.5, 21.5″","Bravo Scout · Placed · 28.5, 21.5″"].


### M23-02 interaction 8 — 2026-09-19T23:40:48.511Z

**Step:** Open "Rules & play" and press "Start battle"

**Expected:** The Ready setup starts (no refusal)

**Observed:** Start battle pressed: {"brand":"LIVE BATTLE","msgs":[]} {"header":"BATTLE / ROUND 1","live":["Team Bravo","playing"]}.
