# Retest interactions — D13 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-13 — D13 retest: heatmap trace seeking — **BLOCKED**

**Outcome:** Operator harness error at interaction 2 (page.evaluate called with two arguments in the run-polling helper), which makes the mission unpassable. Interaction 1 (recorded setup) saved the experiment "QA Retest D13" — Battle rule damage 1 → 2, seeds 1–12, "3 matched seeds"-style summary recorded. Re-run as M22-13A, continuing from the baseline run that is already in flight.


**Check 1 — NOT ASSESSED:** A trace button labelled "action N" (N > 0) opens the replay at "Action N / total"


### M22-13 interaction 1 — 2026-09-19T22:09:56.332Z

**Step:** Recorded setup: in "Controlled experiments" > "Create an experiment" save "QA Retest D13" — Battle rule, field damage, Variant value 2, seeds 1–12

**Expected:** A damage 1 → 2 experiment with 12 matched seeds is saved

**Observed:** Fields ["set","set","chosen Battle rule","chosen damage","set"]; Save pressed; experiment state {"saved":"QA Retest D13","summary":"rule change: 1 → 2 · 12 matched seeds","buttons":{"Run baseline":"enabled","Run variant":"enabled","Stop runs":"disabled","Compare saved results":"enabled","Export reproducible experiment":"enabled"},"status":"Both frozen versions saved. Run each version, then compare. Queue finished. Review each outcome below."}.


### M22-13 interaction 2 — 2026-09-19T22:10:07.861Z

**Step:** Press "Run baseline" and wait for all 12 baseline runs to reach a terminal state (up to 7 minutes)

**Expected:** The baseline side completes

**Observed:** Harness error, not an application fault: the operator's IndexedDB polling helper called page.evaluate with two arguments ("Too many arguments. If you need to pass more than 1 argument to the function wrap them in an object."), so interaction 2 errored after "Run baseline" had already been pressed. The baseline runs continue in the background; the experiment "QA Retest D13" (damage 1 → 2, seeds 1–12) is saved.

**Action error:** Error: Too many arguments. If you need to pass more than 1 argument to the function wrap them in an object.


## M22-13A — D13 retest: heatmap trace seeking (re-run of M22-13) — **PASSED**

**Outcome:** D13 FIXED: a heatmap trace button labelled "action N" now opens the replay seeked to that action (action 75 of 84), as PHASE3-QUICKSTART line 37 describes. Carried forward: experiment "QA Retest D13" with both sides run (3 completed pairs) — the precondition for M22-14; the Experiment results and Battle replay dialogs are open.


**Check 1 — PASSED:** A trace button labelled "action N" (N > 0) opens the replay at "Action N / total"

Experiment "QA Retest D13" (Battle rule damage 1 → 2, seeds 1–12) on the automated Summed roll-over reference battle: baseline finished in 117 s (5 finished, 7 stalled), variant in 102 s (3 finished, 9 stalled); "Compare saved results" reported "3 completed pairs · 9 excluded pairs". In the heatmap's "Trace activity to recorded runs", cell 9:9 was opened and the trace button "Run 98338e9d-…:1 · action 75 · height 0" pressed (interaction 6): the Battle replay dialog opened at "Action 75 / 84" — slider value 75, max 84, "Round 1 · playing · Scores Cyan: 0, Amber: 0", event "move · Cyan" (screenshot M22-13A-0006-after.png). At 7abdfb7 the same kind of button opened the replay at "Action 0 / 84". Disclosed: the first attempt to press a trace button (interaction 5) reported "hidden" because the cell disclosure was still closed; nothing was clicked, and the cell was opened before the successful press. Unchanged product-decision observation: trace buttons label runs by raw id.


### M22-13A interaction 1 — 2026-09-19T22:11:06.934Z

**Step:** Recorded setup: wait for the baseline runs started in the blocked attempt to reach a terminal state (up to 7 minutes)

**Expected:** All 12 baseline runs finish or stall

**Observed:** Baseline after 117 s: 1:stalled 2:finished 3:stalled 4:finished 5:stalled 6:finished 7:finished 8:stalled 9:stalled 10:finished 11:stalled 12:stalled; experiment state {"saved":"QA Retest D13","summary":"rule change: 1 → 2 · 12 matched seeds","buttons":{"Run baseline":"enabled","Run variant":"enabled","Stop runs":"disabled","Compare saved results":"enabled","Export reproducible experiment":"enabled"},"status":"Both frozen versions saved. Run each version, then compare. Queue finished. Review each outcome below."}.


### M22-13A interaction 2 — 2026-09-19T22:13:04.698Z

**Step:** Press "Run variant" and wait for all 12 variant runs to reach a terminal state (up to 7 minutes)

**Expected:** The variant side completes

**Observed:** Run variant pressed; finished in 102 s; runs 1:stalled 2:finished 3:stalled 4:finished 5:stalled 6:stalled 7:stalled 8:stalled 9:stalled 10:finished 11:stalled 12:stalled; state {"saved":"QA Retest D13","summary":"rule change: 1 → 2 · 12 matched seeds","buttons":{"Run baseline":"enabled","Run variant":"enabled","Stop runs":"disabled","Compare saved results":"enabled","Export reproducible experiment":"enabled"},"status":"Both frozen versions saved. Run each version, then compare. Queue finished. Review each outcome below."}.


### M22-13A interaction 3 — 2026-09-19T22:15:19.597Z

**Step:** Press "Compare saved results" and read the results dialog

**Expected:** The dialog shows completed and excluded pairs and the heatmap controls

**Observed:** Compare pressed: null.


### M22-13A interaction 4 — 2026-09-19T22:16:00.774Z

**Step:** In the results dialog open "Trace activity to recorded runs" and expand the first cell

**Expected:** The cell lists trace buttons labelled "Run … · action N · height Z"

**Observed:** Trace section: {"open":true,"cells":[{"summary":"Cell 8:8: 3 events","open":false,"buttons":["Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 2 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:3 · action 2 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:9 · action 2 · height 0"]},{"summary":"Cell 8:10: 3 events","open":false,"buttons":["Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 4 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:3 · action 4 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:9 · action 4 · height 0"]},{"summary":"Cell 9:9: 3 events","open":false,"buttons":["Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 75 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:3 · action 69 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:9 · action 60 · height 0"]}]}.


### M22-13A interaction 5 — 2026-09-19T22:16:03.358Z

**Step:** Press the trace button "Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 2 · height 0" (listed action 2)

**Expected:** The replay opens at action 2, not at 0

**Observed:** Pressed hidden; replay dialog: null (expected action 2).


### M22-13A interaction 6 — 2026-09-19T22:16:26.735Z

**Step:** Open heatmap cell "Cell 9:9: 3 events" and press the trace button "Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 75 · height 0"

**Expected:** The replay opens at action 75, not at action 0

**Observed:** Cell opened true; button {"count":1,"visible":true}; press pressed; replay dialog {"actionLabel":"Action 75 / 84","value":"75","max":"84","status":"Round 1 · playing · Scores Cyan: 0, Amber: 0","h3":"move · Cyan"} (the button lists action 75).


**Diagnostics:**

- 2026-09-19T22:16:29.585Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js when the replay dialog mounted its board view — the known library deprecation, not an application error.
