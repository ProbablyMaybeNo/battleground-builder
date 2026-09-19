# Recorded interactions — D5 (M14-05)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M14-05 interaction 6 — 2026-09-18T22:01:41.001Z

**Step:** Press Start battle with everything valid

**Expected:** LIVE BATTLE starts

**Observed:** Start disabled beforehand: false. After Start: brand "BATTLE SETUP", badge "BATTLE SETUP", combat header null, messages [], status "Unit placed.".

**Files:** `screenshots/M14-05-0006-after.png`, `M14-05-0006-state.yml`


## M14-05 interaction 7 — 2026-09-18T22:02:45.905Z

**Step:** Investigation of the refusal: on the Deploy tab move the two units standing in the river (Alpha Trooper 15.5, 5.5 and Bravo Trooper 13.5, 5.5) to open ground at 12,22 and 12,25, then return to Rules & play and press Start battle

**Expected:** Record whether the setup starts once no unit stands in water

**Observed:** Moved: Deploy · 8/8, roster ["Alpha Trooper · Placed · 12.5, 22.5″","Bravo Trooper · Placed · 12.5, 25.5″"]. Rules still {"Health stat":"Health","Armor stat":"Armor","Movement stat":"Move","Turn structure":"Whole team","Attack mechanic":"Summed roll-over","Hacking mechanic":"Roll-under check","Objective":"Objective","Demo turn structure":"Whole team"} / {"Move allowance":"6","Ranged range":"24","Melee range":"1.5","Interaction range":"1","Damage":"1","Dangerous terrain damage":"1","Penetration":"0","Round limit":"8","Points to win":"3","Seed":"7"}. After Start: brand "LIVE BATTLE", badge "LIVE BATTLE", combat "BATTLE / ROUND 1", messages ["paused · 0 steps · Decision owner: example.bravo.team. Choose which teams to automate.","1 of 1 events","Battle started. Select a unit from the active team."], start messages null.

**Files:** `screenshots/M14-05-0007-after.png`, `M14-05-0007-state.yml`
