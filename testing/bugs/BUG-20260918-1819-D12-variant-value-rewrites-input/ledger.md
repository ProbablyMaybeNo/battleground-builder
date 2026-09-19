# Recorded interactions — D12 (M19-06B)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M19-06B interaction 3 — 2026-09-19T01:17:49.548Z

**Step:** On the portable battle, try to save: (a) Weapon QA Blaster damage 3 (no change); (b) Battle rule damage with "1e999" typed into Variant value (non-finite); (c) Unit profile stat with profile "Choose profile", stat Move, value 2 (missing profile); (d) Weapon with "Choose weapon" (missing weapon); read each message and the stored experiment count

**Expected:** No change, a non-finite value, or a missing profile or weapon is refused with its message

**Observed:** Attempts: [{"label":"no change: Weapon QA Blaster damage 3","setup":["set","chosen \"weapon\"","chosen \"damage\"","chosen \"equipment-d040737f-a1eb-4a12-be36-cedf43058bee\"","set"],"save":"pressed","status":"The variant must change the selected value. A simulation batch is running in another tab.","saved":"QA Exp weapon B","summary":"weapon change: 3 → 4 · 3 matched seeds","value":"3","stored":0},{"label":"non-finite: Battle rule damage \"1e999\"","setup":["set","chosen \"rule\"","chosen \"damage\"","typed 1e999 one key at a time: 1→\"1\" e→\"0\" 9→\"09\" 9→\"099\" 9→\"0999\"",{"value":"0999","badInput":false,"valid":true}],"save":"pressed","status":"Both frozen versions saved. Run each version, then compare. A simulation batch is running in another tab.","saved":"QA Exp non-finite B","summary":"rule change: 1 → 999 · 3 matched seeds","value":"0999","stored":1},{"label":"missing profile: Unit profile stat, \"Choose profile\", Move, 2","setup":["set","chosen \"unit\"","chosen \"\"","chosen \"example.stat.move\"","set"],"save":"pressed","status":"Choose a deployed profile and a value within the stat limits. A simulation batch is running in another tab.","saved":"QA Exp non-finite B","summary":"rule change: 1 → 999 · 3 matched seeds","value":"2","stored":0},{"label":"missing weapon: Weapon, \"Choose weapon\", damage 5","setup":["set","chosen \"weapon\"","chosen \"damage\"","chosen \"\"","set"],"save":"pressed","status":"Choose an existing weapon and supported field. A simulation batch is running in another tab.","saved":"QA Exp non-finite B","summary":"rule change: 1 → 999 · 3 matched seeds","value":"5","stored":0}]. Stored experiments 8 -> 9. Names ["QA Exp weapon {\"kind\":\"weapon\",\"equipmentId\":\"equipment-d040737f-a1eb-4a12-be36-cedf43058bee\",\"field\":\"damage\",\"value\":4} before 3","QA Exp unit move {\"kind\":\"unit\",\"profileId\":\"relay-scout\",\"statId\":\"move\",\"value\":8} before 6","QA Exp damage A {\"kind\":\"rule\",\"field\":\"damage\",\"value\":2} before 1","QA Exp damage {\"kind\":\"rule\",\"field\":\"damage\",\"value\":2} before 1","QA Exp weapon B {\"kind\":\"weapon\",\"equipmentId\":\"equipment-d040737f-a1eb-4a12-be36-cedf43058bee\",\"field\":\"damage\",\"value\":4} before 3","QA Exp unit move B {\"kind\":\"unit\",\"profileId\":\"relay-scout\",\"statId\":\"move\",\"value\":8} before 6","QA Exp non-finite {\"kind\":\"rule\",\"field\":\"damage\",\"value\":999} before 1","QA Exp non-finite B {\"kind\":\"rule\",\"field\":\"damage\",\"value\":999} before 1","QA Exp damage B {\"kind\":\"rule\",\"field\":\"damage\",\"value\":2} before 1"].

**Files:** `screenshots/M19-06B-0003-after.png`, `M19-06B-0003-state.yml`


## M19-06B interaction 4 — 2026-09-19T01:19:18.709Z

**Step:** HOLD verification, no save: in Create an experiment (Battle rule, damage) select the Variant value text and (a) paste "1e999" in one input, (b) type "12.5" one key at a time, (c) type "-1" one key at a time, (d) clear the field with Backspace; read the field after each key; finally type 2

**Expected:** Show whether the field keeps a non-finite or partial entry for validation, or rewrites it

**Observed:** Guard true. paste 1e999: "0" (final {"value":"0","badInput":false}); type 12.5: 1→"1" 2→"12" .→"12" 5→"12.5" (final {"value":"12.5","badInput":false}); type -1: -→"0" 1→"01" (final {"value":"01","badInput":false}); clear: "0" (final {"value":"0","badInput":false}); type 2: 2→"2" (final {"value":"2","badInput":false}). Stored experiments 9 -> 9 (nothing saved).

**Files:** `screenshots/M19-06B-0004-after.png`, `M19-06B-0004-state.yml`
