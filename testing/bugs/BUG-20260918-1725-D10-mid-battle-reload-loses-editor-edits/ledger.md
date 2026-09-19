# Recorded interactions — D10 (M17-03)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M17-03 interaction 3 — 2026-09-19T00:25:16.767Z

**Step:** Load the Summed roll-over reference battle again; reload the page mid-battle; read the editor board and backup; then re-enter a battle by loading the reference battle again and press "Back to board editor"

**Expected:** Record whether the editor board after reload and after leaving matches the pre-battle reference

**Observed:** Load {"load":"pressed","brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"mode":"MODE: WHOLE TEAM","msgs":["STATUS: Battle restored with its original state."]}; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA M17-03 reference","size":"36x36","s":23,"e":11,"m":8},"brand":"LIVE BATTLE","sector":"Summed roll-over"}. After reload: {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA M17-03 reference","size":"36x36","s":23,"e":11,"m":8},"brand":"BOARD EDITOR","sector":"Summed roll-over"}; matches reference false. Re-entered {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA M17-03 reference","size":"36x36","s":23,"e":11,"m":8},"brand":"LIVE BATTLE","sector":"Summed roll-over"}; leave pressed: {"draft":{"name":"QA M17-03 reference","size":"36x36","s":23,"e":11,"m":8},"backup":null,"brand":"BOARD EDITOR","sector":"QA M17-03 reference"}; matches reference true.

**Files:** `screenshots/M17-03-0003-after.png`, `M17-03-0003-state.yml`


## M17-03 interaction 5 — 2026-09-19T00:25:57.884Z

**Step:** S7 probe: load the Summed roll-over reference battle; reload mid-battle; in the editor (as shown after the reload) rename the board "QA M17-03 after-reload edit"; load the reference battle again and press "Back to board editor"; read the board

**Expected:** Record whether an edit made after a mid-battle reload survives the next battle round trip

**Observed:** Load {"load":"pressed","brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"mode":"MODE: WHOLE TEAM","msgs":["STATUS: Battle restored with its original state."]}. After reload {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA M17-03 edited","size":"36x36","s":23,"e":11,"m":8},"brand":"BOARD EDITOR","sector":"Summed roll-over"}. Rename renamed: {"draft":{"name":"QA M17-03 after-reload edit","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA M17-03 edited","size":"36x36","s":23,"e":11,"m":8},"brand":"BOARD EDITOR","sector":"QA M17-03 after-reload edit"}. Re-entered {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA M17-03 edited","size":"36x36","s":23,"e":11,"m":8},"brand":"LIVE BATTLE","sector":"Summed roll-over"}; leave pressed: {"draft":{"name":"QA M17-03 edited","size":"36x36","s":23,"e":11,"m":8},"backup":null,"brand":"BOARD EDITOR","sector":"QA M17-03 edited"}; after-reload edit survived false; board equals the pre-reload "QA M17-03 edited" board true.

**Files:** `screenshots/M17-03-0005-before.png`, `screenshots/M17-03-0005-after.png`, `M17-03-0005-state.yml`
