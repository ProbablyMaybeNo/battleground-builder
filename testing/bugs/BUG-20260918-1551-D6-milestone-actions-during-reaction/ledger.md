# Recorded interactions — D6 (M15-07)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M15-07 interaction 3 — 2026-09-18T22:49:46.087Z

**Step:** With the reaction pending, read the Combat controls; try Preview move to 18.25 / 20 / 0 and press "Rest / recover" if it is visible and enabled

**Expected:** Normal actions are disabled or refused until the window closes

**Observed:** Visible Combat controls buttons: ["Ranged attack 1 AP:disabled","Melee attack 1 AP:disabled","Pick on board:disabled","Preview move:disabled","Commit move 1 AP:disabled","Hack 1 AP:disabled","Interact 1 AP:disabled","Capture 1 AP:disabled","Damage terrain 1 AP:disabled","Grant:enabled","Drain:enabled","Transfer:enabled","Rest / recover:enabled","Execute Support:enabled","Show path on board:enabled","Commit Climb:enabled","Apply Push:disabled","Use item:enabled","Reload:enabled","Select:enabled","Start sequence against selected target:enabled","Trigger morale:enabled","Fail morale:enabled","Rally:enabled","Complete retreat:enabled","Run automation:disabled","Pause automation:disabled","capture objective:disabled","Reset scenario snapshot:enabled","End battle with current scores:enabled","End turn:disabled","Pause:enabled","Save:enabled","Export:enabled","Save portable battle:enabled","Load portable battle:enabled","Recover previous portable save:enabled","Recover previous quick save:enabled","Export portable battle:enabled","Export scenario template:enabled","Load Summed roll-over:enabled","Load Success pool:enabled","Load Opposed roll-under:enabled","Load saved battle:enabled","Run demo battle:enabled","Import battle:enabled"]. Preview move enabled false (clicked false); hint "". Rest / recover hidden (clicked false). Messages ["STATUS: move resolved."]. State {"unit":"QA Ranger Copy / HP 3 / actions 1/2 AP","latest":"Latest event / move resolved.","window":"REACTION / 1 OF 4"} -> {"unit":"QA Ranger Copy / HP 3 / actions 1/2 AP","latest":"Latest event / move resolved.","window":"REACTION / 1 OF 4"}.

**Files:** `screenshots/M15-07-0003-after.png`, `M15-07-0003-state.yml`


## M15-07 interaction 9 — 2026-09-18T22:51:42.260Z

**Step:** With REACTION / 3 OF 4 still pending, select QA Ranger #5 (the acting team) in Active unit, open "Resource operations and recovery" and press "Rest / recover" (enabled while the window is open)

**Expected:** The runtime refuses the action while the reaction is pending, e.g. "Resolve the pending reaction window first."

**Observed:** Window "REACTION / 3 OF 4 | Team Bravo chooses: Bravo Trooper may return fire at QA Ranger Copy after movement. Other actions are waiting.". QA Ranger #5 before {"unit":"QA Ranger / HP 7 / actions 2/2 AP","latest":"Latest event / Reaction attack resolved.","details":["Bravo Trooper uses its reaction; normal AP is unchanged.","Range 5.23 inches; cover 0%.","Distance 5.23 inches (euclidean measurement).","Target is within range.","At least one measured sight line is clear.","Range modifier 0.","Target: QA Ranger Copy / QA Squad Team.","The attack check failed."],"rest":"enabled"}. "Resource operations and recovery" summaries 1; Rest / recover visible true, enabled true, clicked true. After {"unit":"QA Ranger / HP 7 / actions 2/2 AP","latest":"Latest event / recover processed.","details":["3 shared pools initialized.","Recovery \"rest:command:team-85a48ea0-6817-43e0-a380-03c07afc81d5\" applied.","Recovery \"rest:squad:squad-14de998c-8c40-40ea-890a-cb893cd05a26\" applied."],"messages":["STATUS: recover processed."],"window":"REACTION / 3 OF 4 | Team Bravo chooses: Bravo Trooper may return fire at QA Ranger Copy after movement. Other actions are waiting."}.

**Files:** `screenshots/M15-07-0009-before.png`, `screenshots/M15-07-0009-after.png`, `M15-07-0009-state.yml`
