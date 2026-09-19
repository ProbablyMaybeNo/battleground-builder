# Recorded interactions — D13 (M19-07)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M19-07 interaction 3 — 2026-09-19T01:27:31.134Z

**Step:** Heatmap (Baseline, Movement arrivals, All elevations): open "Trace activity to recorded runs", open the first cell, press a trace button whose listed action is above 1 and read the replay position; close the replay; then Export analysis JSON, Export analysis CSV, close the results, and Export reproducible experiment; read the downloaded files

**Expected:** A heatmap trace button opens replay at the listed action per PHASE3-QUICKSTART (record the actual position); Export analysis JSON and CSV and Export reproducible experiment download

**Observed:** Trace cells 3; Cell 8:8: 3 events; buttons ["Run 30ee1e4b-2059-43b7-b509-44e1600f0e9c:1 · action 2 · height 0","Run 30ee1e4b-2059-43b7-b509-44e1600f0e9c:3 · action 2 · height 0","Run 30ee1e4b-2059-43b7-b509-44e1600f0e9c:9 · action 2 · height 0"]; pressed "Run 30ee1e4b-2059-43b7-b509-44e1600f0e9c:1 · action 2 · height 0" (pressed); listed {"runId":"30ee1e4b-2059-43b7-b509-44e1600f0e9c:1","step":2}; replay opened at {"action":"Action 0 / 84","status":"Round 1 · playing · Scores Cyan: 0, Amber: 0","alert":null,"h3":null} (run has 84 steps); close pressed. Export JSON pressed, CSV pressed; close results pressed; Export reproducible experiment pressed. New files [{"f":"1789781260771-comparison.json","bytes":29757,"keys":["experiment","pairs","excluded","summary","wins","notes"],"schema":null,"pairs":3,"excluded":9},{"f":"1789781264486-comparison.csv","rows":25,"header":"\"experiment\",\"seed\",\"version\",\"run\",\"status\",\"winner\",\"rounds\",\"actions\",\"damage\",\"casualties\",\"score\",\"apSpent\",\"poolSpent\",\"unitResourcesSpent\",\"ammunitionSpent\",\"chargesSpent\",\"checks\",\"successes\"","first":"\"86232f97-fdb9-4c3b-ab88-843761c4ec48\",\"2\",\"baseline\",\"30ee1e4b-2059-43b7-b509-44e1600f0e9c:1\",\"finished\",\"cyan\",\"2\",\"84\",\"7\",\"2\",\"1\",\"28\",\"0\",\"0\",\"0\",\"2\",\"23\",\"6\""},{"f":"1789781271840-experiment-archive.json","bytes":68220869,"keys":["schema","version","experiment","archives"],"schema":"nexus.experiment_archive","archives":2,"archiveRuns":[12,12]}]. Status "Comparison loaded from saved records. Queue finished. Review each outcome below.".

**Files:** `screenshots/M19-07-0003-before.png`, `screenshots/M19-07-0003-after.png`, `M19-07-0003-state.yml`
