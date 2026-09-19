# Recorded interactions — D7 (M15-11A)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M15-11A interaction 2 — 2026-09-18T23:27:16.494Z

**Step:** Battle A: press End turn for each team until the battle finishes or round 8 is reached, reading the header after each; then read the Scenario panel

**Expected:** Record whether the battle ends at Round limit 2 (after round 2)

**Observed:** Trail ["BATTLE / ROUND 1 / Team Bravo / playing","BATTLE / ROUND 2 / QA Squad Team / playing","BATTLE / ROUND 2 / Team Bravo / playing","BATTLE / ROUND 3 / QA Squad Team / playing","BATTLE / ROUND 3 / Team Bravo / playing","BATTLE / ROUND 4 / QA Squad Team / playing","BATTLE / ROUND 4 / Team Bravo / playing","BATTLE / ROUND 5 / QA Squad Team / playing","BATTLE / ROUND 5 / Team Bravo / playing","BATTLE / ROUND 6 / QA Squad Team / playing","BATTLE / ROUND 6 / Team Bravo / playing","BATTLE / ROUND 7 / QA Squad Team / playing","BATTLE / ROUND 7 / Team Bravo / playing","BATTLE / ROUND 8 / QA Squad Team / playing"]. Final {"header":"BATTLE / ROUND 8","live":["QA Squad Team","playing"],"outcome":null,"scores":"Scores: QA Squad Team: 0 / Team Bravo: 0","latest":"Latest event / Turn ended.","details":["Team example.bravo.team ended its turn.","Team team-85a48ea0-6817-43e0-a380-03c07afc81d5 began its turn."],"msgs":["STATUS: Turn ended."]}. Scenario panel "SCENARIO / TERRAIN / OBJECTIVES Phase 2 scenario package · Standard manual scenario · terrain links 1 · hazards 0 TERRAIN / ENVIRONMENT Terrain links / 1 Objective 0 Points At the source marker. Interaction range: 2″. 0 AP · payment attempt · scoring interaction. capture objective capture: Select a unit from the active team. No units waiting in reserve. Reset scenario snapshot End battle with current scores Phase 2 event log / 2".

**Files:** `screenshots/M15-11A-0002-before.png`, `screenshots/M15-11A-0002-after.png`, `M15-11A-0002-state.yml`
