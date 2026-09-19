# Retest interactions — D3 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-03 — D3 retest: empty-ground click during setup — **FAILED**

**Outcome:** D3 STILL FAILS on 6c5c475: during setup with the Battle panel open, clicking empty ground selects the first placed unit (Alpha Leader) instead of clearing the selection, exactly as at 7abdfb7; the panel-closed control still clears. The fix's guard uses useBattle().active, which is true during setup. Token clicks and live-battle selection are fine. Carried forward: LIVE BATTLE round 1 of QA Retest Battle (whole team, Round limit default), Active unit Alpha Scout #4.


**Check 1 — FAILED:** With a unit selected, clicking empty ground at three different cells clears the selection each time

🔴 CONFIRMED — D3 is NOT fixed. During setup (QA Retest Battle, 8/8, Battle panel open), every empty-ground click selected the first placed unit, Alpha Leader, instead of clearing the selection: after Bravo Scout → empty 32,8 (interaction 2); after Alpha Trooper → empty 31,26 (interaction 4, screenshot M22-03-0004-after.png shows the cursor on empty ground and Alpha Leader highlighted); after Bravo Leader → empty 30,14 (interaction 8). It persisted 800 ms later each time. ⚠️ HOLD → 🔴 CONFIRMED: the calibrated mapping put all three empty cells on bare canvas far from any token (elementFromPoint CANVAS; cells 32,8 / 31,26 / 30,14), and the original control reproduces exactly — with the Battle panel closed (CombatPanel unmounted) an empty click cleared the selection and it stayed clear (M22-03-0009/0010 screenshots: Bravo Scout highlighted, then nothing), and reopening the panel immediately selected Alpha Leader (interaction 11). Source: the fix changed CombatPanel.tsx:123 to `if (battleActive && first && !selectedId) select(first.id)`, but battleActive is useBattle(s => s.active) (CombatPanel.tsx:71), which is already true during setup (battle.ts begin() sets active: true), so the guard does not exclude setup.


**Check 2 — PASSED:** Clicking a token still selects that token's unit

Token clicks select their own unit: Bravo Scout (interaction 1), Alpha Trooper (interaction 3) and Bravo Leader (interaction 7, aimed at the drawn token centre). Disclosed: interaction 5 aimed at the ground-cell mapping, about 7 px from Bravo Leader's drawn centre (tokens render ~6 px right / 4 px up because of their height; radius ~9 px), missed the token and so behaved as an empty click; the re-aimed click selected Bravo Leader.


**Check 3 — PASSED:** In a live battle, unit selection is unchanged: a unit is selected when the battle starts, and clicking a token selects it

Start battle (interaction 13) opened LIVE BATTLE / ROUND 1 with Active unit already "Alpha Leader #1 / Team Alpha", and clicking Alpha Scout's token (interaction 14) switched Active unit to "Alpha Scout #4 / Team Alpha". Live-battle selection is unchanged.


### M22-03 interaction 1 — 2026-09-19T21:30:22.174Z

**Step:** Click Bravo Scout's token at board 28.5, 21.5

**Expected:** Bravo Scout becomes the selected unit

**Observed:** After clicking Bravo Scout's token: selected unit "Bravo Scout", roster selection ["Team Bravo"].


### M22-03 interaction 2 — 2026-09-19T21:30:25.570Z

**Step:** With Bravo Scout selected, click empty ground at board cell 32,8 and wait

**Expected:** The selection clears and stays clear

**Observed:** After the empty-ground click at 32,8: selected unit "Alpha Leader", roster selection ["Team Alpha"]; 800 ms later "Alpha Leader" / ["Team Alpha"].


### M22-03 interaction 3 — 2026-09-19T21:30:29.776Z

**Step:** Click Alpha Trooper's token at board 24.5, 19.5

**Expected:** Alpha Trooper becomes the selected unit

**Observed:** After clicking Alpha Trooper's token: selected unit "Alpha Trooper", roster selection ["Team Alpha"].


### M22-03 interaction 4 — 2026-09-19T21:30:33.183Z

**Step:** With Alpha Trooper selected, click empty ground at board cell 31,26 and wait

**Expected:** The selection clears and stays clear

**Observed:** After the empty-ground click at 31,26: selected unit "Alpha Leader", roster selection ["Team Alpha"]; 800 ms later "Alpha Leader" / ["Team Alpha"].


### M22-03 interaction 5 — 2026-09-19T21:30:37.421Z

**Step:** Click Bravo Leader's token at board 22.5, 21.5

**Expected:** Bravo Leader becomes the selected unit

**Observed:** After clicking Bravo Leader's token: selected unit "Alpha Leader", roster selection ["Team Alpha"].


### M22-03 interaction 6 — 2026-09-19T21:30:40.849Z

**Step:** With Bravo Leader selected, click empty ground at board cell 30,14 and wait

**Expected:** The selection clears and stays clear

**Observed:** After the empty-ground click at 30,14: selected unit "Alpha Leader", roster selection ["Team Alpha"]; 800 ms later "Alpha Leader" / ["Team Alpha"].


### M22-03 interaction 7 — 2026-09-19T21:32:06.597Z

**Step:** Re-aim at the drawn centre of Bravo Leader's token (cell 22,21 mapping + 6 px right, 4 px up for token height) and click

**Expected:** Bravo Leader becomes the selected unit

**Observed:** Clicked at screen 836,531: selected unit "Bravo Leader"; canvas labels [].


### M22-03 interaction 8 — 2026-09-19T21:32:10.029Z

**Step:** With Bravo Leader selected, click empty ground at board cell 30,14 again

**Expected:** The selection clears

**Observed:** After the empty click: selected unit "Alpha Leader", 800 ms later "Alpha Leader"; canvas labels [].


### M22-03 interaction 9 — 2026-09-19T21:32:14.269Z

**Step:** Control: click Bravo Scout's token (drawn centre), then close the Battle panel with its close button

**Expected:** Bravo Scout is selected; the panel closes

**Observed:** Before closing: selected "Bravo Scout", labels []. Panel closed: panel null, canvas labels [].


### M22-03 interaction 10 — 2026-09-19T21:32:19.545Z

**Step:** Control, panel closed: click empty ground at board cell 32,8 and wait

**Expected:** With CombatPanel unmounted, the selection clears and stays clear

**Observed:** Panel closed, after the empty click: panel null, canvas labels []; 800 ms later [].


### M22-03 interaction 11 — 2026-09-19T21:32:23.761Z

**Step:** Control: reopen the Battle panel

**Expected:** Records which unit, if any, is selected on reopening

**Observed:** Reopened: panel "Battle setup", selected unit "Alpha Leader", canvas labels [].


### M22-03 interaction 12 — 2026-09-19T21:32:59.390Z

**Step:** Open the "Rules & play" setup view

**Expected:** The rules form with Start battle is shown

**Observed:** Rules & play shown; Start battle {"count":1,"visible":true,"enabled":true}; selects ["Health stat=Health","Armor stat=No armor stat","Movement stat=No movement stat","Turn structure=Whole team","Attack mechanic=Use default attack","Hacking mechanic=Use default hack","Objective=No objective selected","Demo turn structure=Whole team"].


### M22-03 interaction 13 — 2026-09-19T21:33:02.520Z

**Step:** Press "Start battle"

**Expected:** LIVE BATTLE starts with a unit already selected in the combat controls

**Observed:** After Start battle: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","activeUnit":"Alpha Leader #1 / Team Alpha","activeLabel":"Active unit","status":"Initiative determined.","message":[]}.


### M22-03 interaction 14 — 2026-09-19T21:33:19.229Z

**Step:** In the live battle, click Alpha Scout's token (drawn centre of cell 28,19)

**Expected:** Alpha Scout becomes the selected unit

**Observed:** Before: {"activeUnit":"Alpha Leader #1 / Team Alpha","selectedSection":null,"panel":"Battle controls"}. After clicking Alpha Scout's token: {"activeUnit":"Alpha Scout #4 / Team Alpha","selectedSection":null,"panel":"Battle controls"}.
