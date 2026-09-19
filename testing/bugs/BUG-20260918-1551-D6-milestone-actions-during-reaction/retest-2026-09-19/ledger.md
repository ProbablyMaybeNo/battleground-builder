# Retest interactions — D6 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-06 — D6 retest: actions during a reaction window — **PASSED**

**Outcome:** D6 FIXED. While a rules-level reaction window is pending, every milestone action (13 tested) is refused with "Resolve the pending reaction window first." and changes nothing; Pass reaction / Return fire still resolve the window; the reference battle's authored Overwatch interrupt still opens and resolves. Residual UX note: those controls remain enabled rather than disabled. Carried forward: live Summed roll-over reference battle (Scout #1 jumped to 10,4); the QA Retest Battle setup keeps reactions 1 per unit / round, Round limit 6, no objective.


**Check 1 — PASSED:** While a reaction window is pending, every milestone action is disabled or refused with "Resolve the pending reaction window first.", and pressing Rest / recover changes nothing

Whole-team QA Retest Battle with reactions "1 per unit / round" (After being attacked + After enemy movement). Bravo Scout moved 1.50 in, opening "REACTION / 1 OF 4 — Team Alpha chooses: Alpha Leader may return fire at Bravo Scout after movement. Other actions are waiting." With it pending, all 13 milestone actions that are still ENABLED in the UI were pressed, one interaction each (interactions 7–19): Rest / recover, Grant, Drain, Transfer, Execute Support, Use item, Reload, Select, Start sequence against selected target, Trigger morale, Fail morale, Rally, Complete retreat. Every one was refused with "Resolve the pending reaction window first."; the Full event log stayed at 2 entries, Latest event stayed "move resolved." and the window stayed "REACTION / 1 OF 4" throughout, so Rest / recover changed nothing (at 7abdfb7 it was accepted and logged "recover processed."). Standard actions and End turn were disabled. Residual UX note (criterion allows "disabled or refused"): the milestone controls stay enabled and are refused only at runtime, with a status line rather than an alert.


**Check 2 — PASSED:** Pass reaction and Return fire still resolve the window

Pass reaction (interaction 20): "Reaction passed." — "Alpha Leader declined to react.", window → 2 OF 4. Return fire (interaction 21): "Reaction attack resolved." — "Alpha Trooper uses its reaction; normal AP is unchanged.", range 4.85 in, check failed; window → 3 OF 4. Two further passes (interactions 22–23) closed the window and re-enabled End turn.


**Check 3 — PASSED:** The reference battle's authored Overwatch interrupt still opens and resolves

Summed roll-over reference battle (interaction 24, "Battle restored with its original state."). Scout #1 / Cyan Jump 5,7 → 10,4 ("landing valid") opened the authored Overwatch: "Overwatch opened at movement-path; 2 responder(s)." (interaction 25). With Scout #3 / Amber as Active unit, "Resolve reaction" processed ("Service rifle supplied the reaction; 2 ammunition remains.", "Overwatch check failed."); with Scout #4 / Amber, "Pass" processed and "Original movement revalidated and resumed from the saved path point" (interactions 26–27). No pending interrupt remained. The new reaction guard does not block authored interrupts.


### M22-06 interaction 1 — 2026-09-19T21:37:47.841Z

**Step:** Recorded setup: "Back to board editor", open the Battle panel, "Resume current setup", then open "Rules & play"

**Expected:** The QA Retest Battle setup is on the rules view

**Observed:** Brand "BATTLE SETUP". Reaction settings section {"count":1,"line":"ReactionsOff","configure":1}.


### M22-06 interaction 2 — 2026-09-19T21:38:06.410Z

**Step:** Recorded setup: press "Configure reactions"

**Expected:** The reaction settings dialog opens

**Observed:** Reaction dialog: {"title":"Reaction rules","switches":["After being attacked=false","After enemy movement=false"],"inputs":["Reactions per unit per round=1"],"buttons":["","Save reactions","Cancel"]}.


### M22-06 interaction 3 — 2026-09-19T21:38:25.205Z

**Step:** Recorded setup: switch on "After being attacked" and "After enemy movement", keep 1 reaction per unit per round, press "Save reactions"

**Expected:** Reaction settings read 1 per unit / round

**Observed:** Switches before save ["After being attacked=true","After enemy movement=true"]; Reaction settings now "Reactions1 per unit / round".


### M22-06 interaction 4 — 2026-09-19T21:38:32.562Z

**Step:** Recorded setup: Turn structure "Whole team", Round limit 6, Objective "No objective selected", Seed 7, then press "Start battle"

**Expected:** A whole-team battle with reactions is live

**Observed:** After Start battle: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Team Bravo","playing"]}.


### M22-06 interaction 5 — 2026-09-19T21:38:42.545Z

**Step:** Active unit Bravo Scout #8 / Team Bravo: Movement destination 30 / 21.5 / 0, Preview move, Commit move

**Expected:** The move resolves and opens "Pending reaction" for an enemy responder

**Observed:** Picked chosen Bravo Scout #8 / Team Bravo. Move {"preview":"pressed","hint":"Legal path / cost 1.50 / ","commit":"pressed","unit":"Bravo Scout / HP 3 / actions 1/2 AP","latest":"Latest event / move resolved.","details":["Bravo Scout spends 1 AP; 1 remaining.","Moved 1.50 inches; cost 1.50."]}. Reaction window {"label":"REACTION / 1 OF 4","hint":"Team Alpha chooses: Alpha Leader may return fire at Bravo Scout after movement. Other actions are waiting.","lines":["Remaining this round1"],"weapon":"Default ranged attack","buttons":["Return fire:enabled","Pass reaction:enabled"]}.


### M22-06 interaction 6 — 2026-09-19T21:39:30.311Z

**Step:** With REACTION pending, press the milestone action "Rest / recover" (in "Resource operations and recovery")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Rest / recover": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 7 — 2026-09-19T21:39:35.375Z

**Step:** With REACTION pending, press the milestone action "Grant" (in "Resource operations and recovery")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Grant": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 8 — 2026-09-19T21:39:38.979Z

**Step:** With REACTION pending, press the milestone action "Drain" (in "Resource operations and recovery")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Drain": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 9 — 2026-09-19T21:39:42.587Z

**Step:** With REACTION pending, press the milestone action "Transfer" (in "Resource operations and recovery")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Transfer": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 10 — 2026-09-19T21:39:46.210Z

**Step:** With REACTION pending, press the milestone action "Execute Support"

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Execute Support": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 11 — 2026-09-19T21:39:49.818Z

**Step:** With REACTION pending, press the milestone action "Use item" (in "Equipment and ammunition")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Use item": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 12 — 2026-09-19T21:39:54.883Z

**Step:** With REACTION pending, press the milestone action "Reload" (in "Equipment and ammunition")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Reload": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 13 — 2026-09-19T21:39:58.485Z

**Step:** With REACTION pending, press the milestone action "Select" (in "Equipment and ammunition")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Select": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 14 — 2026-09-19T21:40:02.218Z

**Step:** With REACTION pending, press the milestone action "Start sequence against selected target" (in "Resolution sequence and morale")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Start sequence against selected target": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 15 — 2026-09-19T21:40:07.290Z

**Step:** With REACTION pending, press the milestone action "Trigger morale" (in "Resolution sequence and morale")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Trigger morale": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 16 — 2026-09-19T21:40:10.868Z

**Step:** With REACTION pending, press the milestone action "Fail morale" (in "Resolution sequence and morale")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Fail morale": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 17 — 2026-09-19T21:40:14.434Z

**Step:** With REACTION pending, press the milestone action "Rally" (in "Resolution sequence and morale")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Rally": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 18 — 2026-09-19T21:40:18.001Z

**Step:** With REACTION pending, press the milestone action "Complete retreat" (in "Resolution sequence and morale")

**Expected:** The action is refused with "Resolve the pending reaction window first." and nothing changes

**Observed:** "Complete retreat": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".


### M22-06 interaction 19 — 2026-09-19T21:40:38.381Z

**Step:** Press "Pass reaction" for the first responder

**Expected:** The runtime logs "Reaction passed." and the window moves to the next responder

**Observed:** Window before {"label":"REACTION / 1 OF 4","hint":"Team Alpha chooses: Alpha Leader may return fire at Bravo Scout after movement. Other actions are waiting."}. Pass reaction pressed: {"latest":"Latest event / Reaction passed.","details":["Alpha Leader declined to react."],"msgs":["Reaction passed."],"endTurn":"disabled"}; window now {"label":"REACTION / 2 OF 4","hint":"Team Alpha chooses: Alpha Trooper may return fire at Bravo Scout after movement. Other actions are waiting."}.


### M22-06 interaction 20 — 2026-09-19T21:40:41.666Z

**Step:** Press "Return fire" with the default reaction weapon for the next responder

**Expected:** The runtime logs "Reaction attack resolved." and the window advances

**Observed:** Return fire pressed: {"latest":"Latest event / Reaction attack resolved.","details":["Alpha Trooper uses its reaction; normal AP is unchanged.","Range 4.85 inches; cover 0%.","Distance 4.85 inches (euclidean measurement).","Target is within range.","At least one measured sight line is clear.","Range modifier 0.","Target: Bravo Scout / Team Bravo.","The attack check failed."],"msgs":["Reaction attack resolved."],"endTurn":"disabled"}; window now {"label":"REACTION / 3 OF 4","hint":"Team Alpha chooses: Alpha Trooper may return fire at Bravo Scout after movement. Other actions are waiting."}.


### M22-06 interaction 21 — 2026-09-19T21:40:44.933Z

**Step:** Press "Pass reaction" for the remaining responder (REACTION / 3 OF 4)

**Expected:** The window advances or closes

**Observed:** Pass reaction pressed: latest "Latest event / Reaction passed." ["Alpha Trooper declined to react."]; window now {"label":"REACTION / 4 OF 4","hint":"Team Alpha chooses: Alpha Scout may return fire at Bravo Scout after movement. Other actions are waiting."}; End turn disabled.


### M22-06 interaction 22 — 2026-09-19T21:40:48.216Z

**Step:** Press "Pass reaction" for the remaining responder (REACTION / 4 OF 4)

**Expected:** The window advances or closes

**Observed:** Pass reaction pressed: latest "Latest event / Reaction passed." ["Alpha Scout declined to react."]; window now null; End turn enabled.


### M22-06 interaction 23 — 2026-09-19T21:41:11.043Z

**Step:** Load the Summed roll-over reference battle (automation box unticked) from Battle files and examples > Portable saves and recovery > Reference battles

**Expected:** The reference battle is live with Cyan to act

**Observed:** Load: {"load":"pressed","brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"mode":"MODE: WHOLE TEAM","msgs":["STATUS: Battle restored with its original state."]}.


### M22-06 interaction 24 — 2026-09-19T21:41:20.283Z

**Step:** Scout #1 / Cyan: Movement destination 10 / 4 / 0, Advanced movement mode "Jump", press "Commit Jump"

**Expected:** The Jump triggers the authored Overwatch interrupt ("Pending interrupt")

**Observed:** Actor chosen Scout #1 / Cyan; mode chosen Jump; preview "JUMP PATH PREVIEW(5.0, 7.0, 0.0) → (10.0, 4.0, 0.0) · 5.83″ · 6 AP · landing valid"; Commit Jump pressed; latest {"latest":"Latest event / Advanced movement jump processed.","details":["Overwatch opened at movement-path; 2 responder(s).","Original movement is paused at path point 1 of 1; 6 AP and any submitted manual dice are reserved and refunded if interruption invalidates it. 1 reaction resource is reserved for the current responder."],"msgs":["Advanced movement jump processed."],"unit":"Scout / HP 3 / actions 14/14 AP"}; Pending interrupt {"text":"INTERRUPT / movement-pathOriginal movement paused for Scout. 6 AP are reserved until revalidation.Resolve reactionPass","buttons":["Resolve reaction:disabled","Pass:disabled"]}.


### M22-06 interaction 25 — 2026-09-19T21:41:49.744Z

**Step:** Pending interrupt: choose each Amber unit as Active unit until "Resolve reaction"/"Pass" enable, then press "Resolve reaction"

**Expected:** The current Overwatch responder resolves or passes and the interrupt advances or closes

**Observed:** Responder "Scout #3 / Amber"; Resolve reaction pressed; latest {"latest":"Latest event / interruptChoice processed.","details":["Service rifle supplied the reaction; 2 ammunition remains.","Overwatch check failed.","amber:unit:1:amber-scout spent 1 from Amber command.","Movement remains paused for amber:unit:2:amber-scout."],"msgs":["interruptChoice processed."]}; pending interrupt now {"text":"INTERRUPT / movement-pathOriginal movement paused for Scout. 6 AP are reserved until revalidation.Resolve reactionPass","buttons":["Resolve reaction:disabled","Pass:disabled"]}.


### M22-06 interaction 26 — 2026-09-19T21:41:53.701Z

**Step:** Pending interrupt: choose each Amber unit as Active unit until "Resolve reaction"/"Pass" enable, then press "Pass"

**Expected:** The current Overwatch responder resolves or passes and the interrupt advances or closes

**Observed:** Responder "Scout #4 / Amber"; Pass pressed; latest {"latest":"Latest event / interruptChoice processed.","details":["Original movement revalidated and resumed from the saved path point; its saved manual dice were used once."],"msgs":["interruptChoice processed."]}; pending interrupt now null.
