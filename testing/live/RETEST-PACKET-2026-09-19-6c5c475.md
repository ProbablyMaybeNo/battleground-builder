# Live retest — D1–D15 on `6c5c475`

**Status: COMPLETE.** Run 2026-09-19T21-18-02-338Z, sealed 2026-09-19T22:31:01Z.

Created 2026-09-19 by the QA agent. This packet retests the 15 defects that the live acceptance
campaign (`MISSION-PACKET-2026-09-15.md`, tested at `7abdfb7`) handed to the development agent.
The fix is `6c5c475` ("fix: resolve live acceptance defects D1-D15"). `main`, `Build` and
`Testing` all point at that commit.

## How the run works

| Item | Setting |
| --- | --- |
| Build under test | A frozen worktree, `D:\AI-Workstation\Battleground-builder-retest-6c5c475`, detached at `6c5c475`. `npm run build` (including `tsc --noEmit`) passed there. |
| Server | Production preview at `http://127.0.0.1:5231`, started from the worktree (the Python bridge resolves from its cwd). The second origin for import checks is `http://localhost:5231`. |
| Browser | Visible Chrome, driven by the project harness (`testing/live/session.mjs` in the worktree, via `testing/live/driver/`), with a **fresh isolated profile**, at 1440×900. **Tracing is stopped and discarded straight after launch.** The previous campaign's trace buffer filled drive C:. Video, per-interaction screenshots, accessibility snapshots, console, network and page errors are all still captured. |
| Fixtures | Built through the UI: "Add test content", the "Reference battles", `verification/phase2-first-battle.json`, and Build mode for water. Stores are never seeded silently. |
| Mission IDs | One mission per defect, in batch B22: **M22-NN retests DNN**. |
| Criteria | Each mission's checks are the **Retest** section of that defect's `testing/bugs/…/bug.md`, followed by regression checks on the behaviour next to the fix. |

**Statuses and rules** are as in `MISSION-PACKET-2026-09-15.md`:
- PASSED needs every check evidenced.
- A failure is ruled out as a harness problem before it is blamed on the app (⚠️ HOLD → ✅ CLEARED / 🔴 CONFIRMED).
- There are no app code edits, and no retrying until green.

---

## B22 — Defect retest on 6c5c475

### M22-01 — D1 retest: step-0.1 number precision
- **Tests:** `BUG-20260917-1114-D1-number-field-float-noise`.
- **Precondition:** The Library has a unit profile, added in this mission through "Add test content".
- **Related:** D1, M12-01
- **Checks:**
  1. Typing 1.4, 0.3, 0.7 and 2.3 into a step-0.1 field (Base diameter) and saving stores and displays each value exactly
  2. An off-step 1.25 still rounds to 1.3
- **Status:** BLOCKED
- **Result:** Operator harness error: interaction 2 clicked the hidden "Add test content" button (inside the closed "Test content" disclosure) without pre-checking the locator, so the interaction errored and the mission cannot be passed. Interaction 1 loaded the app normally. Re-run as M22-01A with the same checks.
  - **Check 1:** not assessed (mission blocked).
  - **Check 2:** not assessed (mission blocked).
  - Evidence: `2026-09-19T21-18-02-338Z/M22-01-*` (2 recorded interactions).
  - Diagnostics: No browser diagnostics were recorded; the only error is the operator's own click timeout.

### M22-01A — D1 retest: step-0.1 number precision (re-run of M22-01)
- **Tests:** `BUG-20260917-1114-D1-number-field-float-noise`.
- **Precondition:** M22-01 blocked by an operator locator error. The Library gains a unit profile through "Add test content" (inside the "Test content" disclosure) in this mission.
- **Checks:**
  1. Typing 1.4, 0.3, 0.7 and 2.3 into a step-0.1 field (Base diameter) and saving stores and displays each value exactly
  2. An off-step 1.25 still rounds to 1.3
- **Status:** PASSED
- **Result:** D1 FIXED. Step-0.1 Base diameter stores and shows 1.4, 0.3, 0.7 and 2.3 exactly (all four produced IEEE noise at 7abdfb7), and off-step 1.25 still rounds to 1.3. Fixture: "Add test content" (6 profiles, 2 teams, 3 equipment). Carried forward: Alpha Scout base diameter 1.3.
  - **Check 1 (PASSED):** Each on-step value was typed key by key into the step-0.1 Base diameter field of Edit Unit (Alpha Scout), committed with Tab and saved; the dialog was then reopened. 1.4 → field "1.4", stored 1.4, reopened "1.4" (screenshot M22-01A-0006-after.png shows "1.4 in"); 0.3 → "0.3", stored 0.3, reopened "0.3"; 0.7 → "0.7", 0.7, "0.7"; 2.3 → "2.3", 2.3, "2.3". No floating-point noise in the field, in storage (IndexedDB nexus.content.v1 profile baseDiameter) or on reopen. At 7abdfb7 the same 1.4 gave 1.4000000000000001.
  - **Check 2 (PASSED):** Typing the off-step 1.25 committed as "1.3" on Tab, stored 1.3 and reopened as "1.3", so step rounding still applies (interactions 13–14).
  - Evidence: `2026-09-19T21-18-02-338Z/M22-01A-*` (15 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-02 — D2 retest: Library validation alert visibility
- **Tests:** `BUG-20260918-1404-D2-form-error-clipped-by-nowrap`.
- **Precondition:** The Library has equipment and a unit profile. Viewport 1440×900.
- **Related:** D2, M12-06
- **Checks:**
  1. In the Equipment dialog, Save with a blank Item name shows the whole alert message, and the dialog body does not scroll horizontally
  2. The same holds in the Unit dialog
  3. The alert still takes focus, and the invalid draft is kept for correction (regression of M12-06 check 2)
- **Status:** PASSED
- **Result:** D2 FIXED. The Library validation alert now wraps on a full-width row below Save/Close (1036 px, text fits, no horizontal scroll) in both the Equipment and Unit dialogs, and still takes focus while keeping the invalid draft. Unchanged observation (product-decision list, not D2): the message is a raw data path ("$.equipment[2].name"). Separate note for M22-04: the status bar read "No active battle." throughout these editor-only missions.
  - **Check 1 (PASSED):** Equipment dialog (Edit Field kit), blank Item name, Save at 1440x900 (interaction 3): the role=alert "$.equipment[2].name: expected a non-empty string" renders on its own full-width row below Save/Close, 1036 px wide with scrollWidth 1036 (text fits), white-space normal, entirely inside the dialog (193–1232 within 180–1260). No element inside the dialog scrolls horizontally, and the dialog itself does not. Screenshot M22-02-0003-after.png shows the whole message. At 7abdfb7 the same alert was 285 px wide with 384 px of text, clipped at "…expected a non-emp", and the body scrolled horizontally (1150 vs 1063).
  - **Check 2 (PASSED):** Unit dialog (Edit Alpha Scout), blank Profile name, Save (interaction 7): the alert "$.profiles[2].name: expected a non-empty string" is 1036 px wide with scrollWidth 1036, white-space normal, inside the dialog, and fully visible below Save/Close in M22-02-0007-after.png. No horizontal scrolling anywhere in the dialog.
  - **Check 3 (PASSED):** In both dialogs the alert held keyboard focus (document.activeElement is the alert), the dialog stayed open, and the invalid draft was kept exactly as typed: Equipment name "" with cost "7" (stored item unchanged: Field kit, cost 5); Unit name "" with Base point cost "12" (stored profile unchanged: Alpha Scout, 10). Closing after retyping the name discarded the drafts; nothing was stored.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-02-*` (8 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-03 — D3 retest: empty-ground click during setup
- **Tests:** `BUG-20260918-1453-D3-empty-click-selects-first-unit`.
- **Precondition:** A two-team setup with at least two placed units, and the Battle panel open.
- **Related:** D3, M14-03A
- **Checks:**
  1. With a unit selected, clicking empty ground at three different cells clears the selection each time
  2. Clicking a token still selects that token's unit
  3. In a live battle, unit selection is unchanged: a unit is selected when the battle starts, and clicking a token selects it
- **Status:** FAILED
- **Result:** D3 STILL FAILS on 6c5c475: during setup with the Battle panel open, clicking empty ground selects the first placed unit (Alpha Leader) instead of clearing the selection, exactly as at 7abdfb7; the panel-closed control still clears. The fix's guard uses useBattle().active, which is true during setup. Token clicks and live-battle selection are fine. Carried forward: LIVE BATTLE round 1 of QA Retest Battle (whole team, Round limit default), Active unit Alpha Scout #4.
  - **Check 1 (FAILED):** 🔴 CONFIRMED — D3 is NOT fixed. During setup (QA Retest Battle, 8/8, Battle panel open), every empty-ground click selected the first placed unit, Alpha Leader, instead of clearing the selection: after Bravo Scout → empty 32,8 (interaction 2); after Alpha Trooper → empty 31,26 (interaction 4, screenshot M22-03-0004-after.png shows the cursor on empty ground and Alpha Leader highlighted); after Bravo Leader → empty 30,14 (interaction 8). It persisted 800 ms later each time. ⚠️ HOLD → 🔴 CONFIRMED: the calibrated mapping put all three empty cells on bare canvas far from any token (elementFromPoint CANVAS; cells 32,8 / 31,26 / 30,14), and the original control reproduces exactly — with the Battle panel closed (CombatPanel unmounted) an empty click cleared the selection and it stayed clear (M22-03-0009/0010 screenshots: Bravo Scout highlighted, then nothing), and reopening the panel immediately selected Alpha Leader (interaction 11). Source: the fix changed CombatPanel.tsx:123 to `if (battleActive && first && !selectedId) select(first.id)`, but battleActive is useBattle(s => s.active) (CombatPanel.tsx:71), which is already true during setup (battle.ts begin() sets active: true), so the guard does not exclude setup.
  - **Check 2 (PASSED):** Token clicks select their own unit: Bravo Scout (interaction 1), Alpha Trooper (interaction 3) and Bravo Leader (interaction 7, aimed at the drawn token centre). Disclosed: interaction 5 aimed at the ground-cell mapping, about 7 px from Bravo Leader's drawn centre (tokens render ~6 px right / 4 px up because of their height; radius ~9 px), missed the token and so behaved as an empty click; the re-aimed click selected Bravo Leader.
  - **Check 3 (PASSED):** Start battle (interaction 13) opened LIVE BATTLE / ROUND 1 with Active unit already "Alpha Leader #1 / Team Alpha", and clicking Alpha Scout's token (interaction 14) switched Active unit to "Alpha Scout #4 / Team Alpha". Live-battle selection is unchanged.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-03-*` (14 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-04 — D4 retest: pause cue when leaving setup
- **Tests:** `BUG-20260918-1456-D4-pause-message-never-shown`.
- **Precondition:** A setup in progress with at least one unit placed.
- **Related:** D4, M14-04
- **Checks:**
  1. After Back to board editor, a visible cue says the setup is paused and can be resumed
  2. "Resume current setup" restores the setup exactly
  3. After leaving, the notice from a later editor action is shown in the status bar; the pause text does not mask editor notices
- **Status:** FAILED
- **Result:** D4 criteria met: the pause cue now shows in the status bar after Back to board editor, and Resume current setup restores the setup exactly. Mission FAILED on check 3 because of 🔴 new regression R1 from the same fix: the status bar now always shows the battle store message ("No active battle." / "Battle paused…") in the editor, so editor notices such as the Save board confirmation are never shown. Carried forward: QA Retest Battle setup active at 8/8 (Team Alpha y 19.5, Team Bravo y 21.5, x 22.5–28.5), Top down camera, calibration ctx.vars.cal (worst error 0).
  - **Check 1 (PASSED):** Interaction 12: right after "Back to board editor" (setup 8/8), the status bar reads "Battle paused. Resume to continue deployment." (also its title attribute; screenshot M22-04-0012-after.png), so the pause cue is now visible. Reopening the Battle panel (interaction 13) still shows the status-bar text, and the panel offers "Resume current setup". At 7abdfb7 the text appeared nowhere. Residual, unchanged, not part of the D4 criterion: the inactive panel's progress line still reads "Select teams below to begin."
  - **Check 2 (PASSED):** Interaction 14: "Resume current setup" returned "BATTLE SETUP", "Deploy · 8/8", status "Deployment resumed.", and a roster identical entry-for-entry to the one before leaving (8 units at 22.5/24.5/26.5/28.5 × 19.5 and × 21.5). Interaction 16 resumed identically a second time.
  - **Check 3 (FAILED):** 🔴 CONFIRMED NEW REGRESSION (R1), introduced by the D4 fix. Interaction 15: after leaving the setup, pressing the toolbar "Save board" left the status bar reading "Battle paused. Resume to continue deployment." (screenshot M22-04-0015-after.png); the editor notice for the save never appeared. Interaction 1 shows the same masking before any battle: Save board wrote the named save (nexus.board.saved.v1 was created: "Outpost / Sector 07", 14 structures) but the status bar stayed "No active battle.". ⚠️ HOLD → 🔴 CONFIRMED: the save demonstrably ran, and source explains it: App.tsx now renders text = battle.active ? battle.message : battle.message || notice, and battle.message is never empty (initial "No active battle.", src/state/battle.ts:50; "Battle paused…" after stop()), so the editor notice is unreachable. At 7abdfb7 the status bar showed editor notices whenever no battle was active (M14-04 recorded "Board saved in this browser. Export JSON for a portable copy." there; M21-04 recorded "Workspace ready…").
  - Evidence: `2026-09-19T21-18-02-338Z/M22-04-*` (16 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-05 — D5 retest: deployment versus Start battle
- **Tests:** `BUG-20260918-1502-D5-deployment-accepts-unstartable-positions`.
- **Precondition:** A two-team setup on a board with a water feature (built in Build mode) and a building corner.
- **Related:** D5, M14-05, M15-08A
- **Checks:**
  1. A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there
  2. A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts
  3. No setup that deployment reports as Ready is refused at Start battle
- **Status:** BLOCKED
- **Result:** Operator harness error at interaction 5 (a hidden inspector field was clicked without checking visibility), which makes the mission unpassable. Interactions 1–4 were recorded setup only (left the reference battle — the editor board was restored to "Outpost / Sector 07" with 14 structures; opened Structures > On board; selected "Test Rivers / lakes"). Re-run as M22-05A.
  - **Check 1:** not assessed (mission blocked).
  - **Check 2:** not assessed (mission blocked).
  - **Check 3:** not assessed (mission blocked).
  - Evidence: `2026-09-19T21-18-02-338Z/M22-05-*` (5 recorded interactions).
  - Diagnostics: No browser diagnostics were recorded; the only error is the operator's own click timeout.

### M22-05A — D5 retest: deployment versus Start battle (re-run of M22-05)
- **Tests:** `BUG-20260918-1502-D5-deployment-accepts-unstartable-positions`.
- **Precondition:** M22-05 blocked by an operator locator error. Board editor with "Test Rivers / lakes" selected in Structures > On board; the water is moved into view through the inspector's "Dimensions & appearance" Position fields in this mission, then a new two-team setup is begun.
- **Checks:**
  1. A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there
  2. A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts
  3. No setup that deployment reports as Ready is refused at Start battle
- **Status:** FAILED
- **Result:** D5 PARTIALLY FIXED — retest criterion not met. The contradiction is resolved (readiness no longer says Ready for positions Start rejects; both readiness and the Start refusal name the unit instead of a JSON path), but water and wall-clearance positions are still accepted at placement ("CLICK TO DEPLOY") and then block Start, so checks 1–2 (refuse at placement with a unit-named reason, or start) fail as written. If Ross accepts readiness-time flagging instead of placement-time refusal, this can be cleared as a product decision. Carried forward: board "Test Rivers / lakes" moved to 31,23 (editor draft); LIVE BATTLE of setup "QA Retest D5" (Alpha Leader 26.5,19.5; Alpha Scout 28.5,19.5).
  - **Check 1 (FAILED):** Criterion not met (partial fix). Alpha Leader hovered over the water at 31.5, 23.5 showed the ghost "Alpha Leader / CLICK TO DEPLOY" and the click placed it ("Unit placed.", interaction 4) — so the position is still ACCEPTED at placement — and the battle does NOT start with it there: Start battle was refused (interaction 14). What changed since 7abdfb7: Deployment readiness now lists "Alpha Leader: The model base overlaps blocked geometry." (readiness "2 to check", not Ready), and the Start refusal names the units ("Alpha Leader: The model base overlaps blocked geometry. Alpha Scout: …", screenshot M22-05A-0014-after.png) instead of "$.units[1].position". Source: placeUnit now refuses only positionErrors matching /inside|surface/ (deployment.ts:306), so the water error "overlaps blocked geometry" is not refused at placement; deploymentReadiness adds it per unit.
  - **Check 2 (FAILED):** Criterion not met (partial fix), same pattern. Alpha Scout (1.3 in base) at 28.5, 17.5 — 0.707 in from the Operations corner (28,17), inside radius 0.65 + 0.06 clearance but not overlapping — showed "Alpha Scout / CLICK TO DEPLOY" and was placed (interaction 7); readiness then listed "Alpha Scout: The model base overlaps blocked geometry." and Start refused naming it. Neither refused at placement nor startable.
  - **Check 3 (PASSED):** With the water and corner positions, deployment reported "Deployment readiness · 2 to check" (not Ready) and Start refused with the unit names. Control (interactions 15–18): moving Alpha Leader to 26.5, 19.5 and Alpha Scout to 28.5, 19.5 turned readiness to "Ready" with no items, and Start battle opened LIVE BATTLE. No setup reported as Ready was refused at Start — the Ready/Start contradiction of 7abdfb7 is gone.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-05A-*` (18 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-06 — D6 retest: actions during a reaction window
- **Tests:** `BUG-20260918-1551-D6-milestone-actions-during-reaction`.
- **Precondition:** A whole-team UI battle with reactions configured ("1 per unit / round", After enemy movement on) and opposing teams in reaction range.
- **Related:** D6, M15-07, M21-11
- **Checks:**
  1. While a reaction window is pending, every milestone action is disabled or refused with "Resolve the pending reaction window first.", and pressing Rest / recover changes nothing
  2. Pass reaction and Return fire still resolve the window
  3. The reference battle's authored Overwatch interrupt still opens and resolves
- **Status:** PASSED
- **Result:** D6 FIXED. While a rules-level reaction window is pending, every milestone action (13 tested) is refused with "Resolve the pending reaction window first." and changes nothing; Pass reaction / Return fire still resolve the window; the reference battle's authored Overwatch interrupt still opens and resolves. Residual UX note: those controls remain enabled rather than disabled. Carried forward: live Summed roll-over reference battle (Scout #1 jumped to 10,4); the QA Retest Battle setup keeps reactions 1 per unit / round, Round limit 6, no objective.
  - **Check 1 (PASSED):** Whole-team QA Retest Battle with reactions "1 per unit / round" (After being attacked + After enemy movement). Bravo Scout moved 1.50 in, opening "REACTION / 1 OF 4 — Team Alpha chooses: Alpha Leader may return fire at Bravo Scout after movement. Other actions are waiting." With it pending, all 13 milestone actions that are still ENABLED in the UI were pressed, one interaction each (interactions 7–19): Rest / recover, Grant, Drain, Transfer, Execute Support, Use item, Reload, Select, Start sequence against selected target, Trigger morale, Fail morale, Rally, Complete retreat. Every one was refused with "Resolve the pending reaction window first."; the Full event log stayed at 2 entries, Latest event stayed "move resolved." and the window stayed "REACTION / 1 OF 4" throughout, so Rest / recover changed nothing (at 7abdfb7 it was accepted and logged "recover processed."). Standard actions and End turn were disabled. Residual UX note (criterion allows "disabled or refused"): the milestone controls stay enabled and are refused only at runtime, with a status line rather than an alert.
  - **Check 2 (PASSED):** Pass reaction (interaction 20): "Reaction passed." — "Alpha Leader declined to react.", window → 2 OF 4. Return fire (interaction 21): "Reaction attack resolved." — "Alpha Trooper uses its reaction; normal AP is unchanged.", range 4.85 in, check failed; window → 3 OF 4. Two further passes (interactions 22–23) closed the window and re-enabled End turn.
  - **Check 3 (PASSED):** Summed roll-over reference battle (interaction 24, "Battle restored with its original state."). Scout #1 / Cyan Jump 5,7 → 10,4 ("landing valid") opened the authored Overwatch: "Overwatch opened at movement-path; 2 responder(s)." (interaction 25). With Scout #3 / Amber as Active unit, "Resolve reaction" processed ("Service rifle supplied the reaction; 2 ammunition remains.", "Overwatch check failed."); with Scout #4 / Amber, "Pass" processed and "Original movement revalidated and resumed from the saved path point" (interactions 26–27). No pending interrupt remained. The new reaction guard does not block authored interrupts.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-06-*` (26 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-07 — D7 retest: Round limit
- **Tests:** `BUG-20260918-1627-D7-round-limit-ignored`.
- **Precondition:** A two-team UI battle.
- **Related:** D7, M15-11A
- **Checks:**
  1. With Round limit 2 in a whole-team battle, pressing End turn through round 2 finishes the battle at the limit with an outcome
  2. Points to win still ends the battle
- **Status:** PASSED
- **Result:** D7 FIXED. A UI-started whole-team battle with Round limit 2 now ends when round 2 completes ("Battle finished in a draw."), and Points to win 1 still ends a battle on capture ("Winner: Team Alpha"). Unchanged product-decision observation: event details name teams by raw id ("example.alpha.team"). Carried forward: finished battle; setup QA Retest Battle 8/8 with rules Round limit 2, Interaction range 3, Objective Uplink, Points to win 1, seed 7.
  - **Check 1 (PASSED):** Round limit 2, whole team, no objective, seed 7 (interaction 3; rules read back Round limit "2"). End turn 1: R1 Team Alpha; 2: R2 Team Bravo; 3: R2 Team Alpha; 4 (completing round 2): the battle FINISHED — outcome "Battle finished in a draw." (scores 0/0), live status "finished", End turn disabled (interaction 7, screenshot M22-07-0007-after.png: "Battle finished / Round 3 / Team Bravo"). At 7abdfb7 the same setting ran on to round 8 with no outcome. Cosmetic observation: the header counter shows ROUND 3 at the finish, i.e. the counter advances before the limit check ends the battle.
  - **Check 2 (PASSED):** Objective "Uplink", Points to win 1, Round limit 2, Interaction range 3 (interaction 9). After Team Bravo's End turn, Alpha Leader pressed Capture (interaction 11): "Objective interaction resolved." — "Uplink: capture by Alpha Leader.", "example.alpha.team scores 1 point(s).", scores Bravo 0 / Alpha 1 — and the battle ended "Winner: Team Alpha" in round 1. Points to win still ends the battle.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-07-*` (11 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-08 — D8 retest: objective manual dice
- **Tests:** `BUG-20260918-1641-D8-objective-manual-dice-ignored`.
- **Precondition:** `verification/phase2-first-battle.json` imported and started, with the objective check pending and saved as a portable battle.
- **Related:** D8, M16-03, M15-05
- **Checks:**
  1. With the combat Rolls field empty, objective dice 1 fails the check using [1]
  2. With combat Rolls "1" and objective dice 6, the check succeeds using [6]
  3. The PHASE2-QUICKSTART flow (enter 6, Resolve objective check) still ends "Winner: Cyan"
- **Status:** FAILED
- **Result:** D8 STILL FAILS on 6c5c475, by a new route: Objective manual dice are ignored in every case. The fix stopped the combat Rolls field overriding the objective check, but the same wrapper now overwrites the objective check's own manualRolls with undefined, so every objective check uses seeded dice (entered 1 still succeeded with seeded [6]). The quickstart flow still ends "Winner: Cyan" only because seed 42 rolls a 6. Carried forward: first-battle fixture finished (Winner: Cyan); its pending-check portable save remains in IndexedDB.
  - **Check 1 (FAILED):** 🔴 CONFIRMED — D8 NOT fixed. From the pending portable save (Scout #1 capture, "Objective check awaits dice."), combat Rolls EMPTY and Objective manual dice "1" (the field read back "1" before Resolve): the check SUCCEEDED — "cyan scores 1 point(s).", "Winner: Cyan" — and the resolving event in the saved battle records seeded rolls [6] (seed 42) with NO manualRolls in the audit (interaction 4). The entered 1 was ignored. ⚠️ HOLD → 🔴 CONFIRMED in source: the fixed wrapper (CombatPanel.tsx:209-216) computes manualRolls = ("manualRolls" in action && action.type !== 'objectiveInteract') ? parseRolls(manual) : undefined and then spreads { manualRolls } into every action that carries the key — so for objectiveInteract the entered dice from Phase2BattleControls.tsx:22 are overwritten with undefined (seeded). The runtime would use them (battleRuntime.ts:422 passes objectiveAction.manualRolls to the resolver).
  - **Check 2 (FAILED):** Combat Rolls "1" and Objective manual dice "6" (interaction 5): the check succeeded with rolls [6], but the audit again has NO manualRolls and seed 42 — the 6 is the seeded die, not the entered one. Improvement since 7abdfb7: the combat Rolls "1" no longer overrides the objective check (at 7abdfb7 it produced manualRolls [1] and a failure). But the criterion — success "using [6]" from the entered dice — is not met: entered objective dice are still discarded.
  - **Check 3 (PASSED):** PHASE2-QUICKSTART step 5 (interaction 6): combat Rolls cleared, Objective manual dice 6, Resolve objective check → "Objective interaction resolved.", "cyan scores 1 point(s).", "Objective payment: 1 AP", outcome "Winner: Cyan". Note: as at 7abdfb7, the documented flow only appears to work because seed 42's first die is a 6 (the audit shows seeded [6], no manualRolls).
  - Evidence: `2026-09-19T21-18-02-338Z/M22-08-*` (6 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-09 — D9 retest: saved game system isolation
- **Tests:** `BUG-20260918-1716-D9-saved-system-breaks-other-setups`.
- **Precondition:** A reference battle's setup (setup A), and Library teams for a second setup (setup B).
- **Related:** D9, M16-07A, M17-01A
- **Checks:**
  1. The scripted repro (`npx tsx …/repro.ts …/D9-saved-system-and-setup.json`) is run and its output recorded. It passes if the saved system starts the setup, or if the refusal is no longer reachable through the UI (check 2)
  2. After Save system on setup A, setup B (different stats) starts; otherwise the UI explains and offers a reset
  3. Setup A still uses its saved system after leaving and returning
- **Status:** PASSED
- **Result:** D9 FIXED: a saved game system no longer breaks Start for other setups (setup B with different stats started and used the default package), and the saving setup keeps its system across leave/resume. Observations for Ross (not D9 criteria): (1) the saved system is keyed to a per-load random setup id, so a system saved while working in a reference battle is silently not applied the next time that reference is loaded; (2) only one saved system is stored — saving for another setup replaces it; (3) there is still no "Reset to default system" control. Separate finding recorded here, outside D1–D15 (reproduced 3×): "Resume current setup" on a reference-battle setup loads that 18 × 18 board into the editor draft without an editor backup, and "Back to board editor" leaves it there — the user's edited board is gone from the draft (here the water move to 31,23 was lost; recovered only the older named save). Carried forward: editor = named save "Outpost / Sector 07" (water back at 1,1); stored system "QA Retest system A2" for setup 9953c0b2.
  - **Check 1 (PASSED):** Scripted repro run exactly as specified from the repository root at 6c5c475 (2026-09-19T21:17:31Z, node v24.6.0): "npx tsx testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/repro.ts …/D9-saved-system-and-setup.json" → "saved system (M16-07A) -> refused: Invalid battle setup: $.units[0].stats.armor: references a missing stat" / "default system for this setup -> started playing round 1" (exit 0) — identical to 7abdfb7, as expected: the script passes the foreign system to the engine directly, and the fix is in the UI's choice of system. Per this check's condition, it passes because the refusal is no longer reachable through the UI (check 2). Output saved as retest evidence.
  - **Check 2 (PASSED):** Save system on setup A (Summed roll-over reference setup, stats health/armor/move; package renamed "QA Retest system A", stored with nexus.manual-mechanics.setup = cc6ed412…, interactions 3–5). Setup B = Team Alpha + Team Bravo (stats example.stat.*), redone on the restored 36 × 36 board (interactions 11–14; the first attempt, interactions 6–9, was misplaced by the harness on the 18 × 18 board and is disclosed in interaction 10): 8/8 Ready, its authoring dialog shows the default "Manual mechanics package", and Start battle opened LIVE BATTLE / ROUND 1 with no "references a missing stat" refusal. At 7abdfb7 the same sequence refused Start.
  - **Check 3 (PASSED):** Literal path (interactions 17–18): on a reference setup instance, Save system with package "QA Retest system A2" (stored for setup 9953c0b2…); "Back to board editor" then "Resume current setup" and reopening the dialog shows "QA Retest system A2" — the same setup keeps its saved system after leaving and returning. Disclosed context (interaction 15): reloading the reference battle creates a NEW setup id every time (setupFromTeams → crypto.randomUUID(), deployment.ts:232), so the system saved for the previous instance was not applied (dialog showed the default).
  - Evidence: `2026-09-19T21-18-02-338Z/M22-09-*` (18 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-10 — D10 retest: mid-battle reload and editor board
- **Tests:** `BUG-20260918-1725-D10-mid-battle-reload-loses-editor-edits`.
- **Precondition:** A distinctive editor board R (renamed), and a reference battle available.
- **Related:** D10, M17-03, S7
- **Checks:**
  1. Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored
  2. After that, edit the board and do a battle round trip: the edit survives
  3. Without a reload, entering and leaving a battle restores R exactly, and an edit survives a round trip
- **Status:** PASSED
- **Result:** D10 FIXED (the campaign's only HIGH defect). A mid-battle reload now restores the pre-battle editor board and clears the backup, edits made after the reload survive later battle round trips, and the normal enter/leave path is still exact. Note: this retest covers the reload path; the separate "Resume current setup of a reference setup replaces the editor board without a backup" path recorded in M22-09 is not covered by D10 and still loses board edits. The reload reset the camera to ISO. Carried forward: editor board "QA Retest D10 after-reload edit" (36 × 36).
  - **Check 1 (PASSED):** Interaction 4: with the Summed roll-over reference battle live (editor draft = "Summed roll-over" 18 × 18, backup = "QA Retest D10 edited" 36 × 36), a page reload opened BOARD EDITOR showing "QA Retest D10 edited" (36 × 36, 14 structures, 6 elements, 5 markers) — key-for-key identical to the pre-battle board — and the backup key was cleared (screenshot M22-10-0004-after.png, header "QA Retest D10 edited"). At 7abdfb7 the reload left the 18 × 18 battle board in the editor with the real board only in the backup.
  - **Check 2 (PASSED):** Interaction 5: after that reload, renaming the board "QA Retest D10 after-reload edit", loading the reference battle and pressing "Back to board editor" returned exactly the after-reload edit (identical JSON), backup cleared. At 7abdfb7 the equivalent edit was silently replaced by a stale backup.
  - **Check 3 (PASSED):** Interactions 2–3 (no reload): loading the reference battle and leaving restored R ("QA Retest D10 reference") key-for-key with the backup removed; then the rename "QA Retest D10 edited" survived a further battle round trip exactly.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-10-*` (5 recorded interactions).
  - Diagnostics: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation seen throughout the campaign, not an application error. No page errors or network failures.

### M22-11 — D11 retest: occupied Flight destinations
- **Tests:** `BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination`.
- **Precondition:** The Summed roll-over reference battle, loaded with "Configure both teams for automation" ticked.
- **Related:** D11, M19-02
- **Checks:**
  1. The scripted repro (`npx tsx …/repro.ts …/D11-seed13-run.json`) reports 9,9 and 7.75,9 as illegal with a reason, and 5,5 still legal
  2. In the UI, a Flight preview onto another model's base is refused with a reason
  3. An automated batch on the Summed roll-over reference battle has no run that fails with the overlap error
- **Status:** PASSED
- **Result:** D11 FIXED. The Flight preview now rejects a destination occupied by another model, in the engine (scripted repro), in the UI (Commit Flight disabled with a reason) and in automation (the seed that used to fail now finishes). Carried forward: automated Summed roll-over reference battle live; saved batch "QA Retest D11" with 4 completed runs in IndexedDB.
  - **Check 1 (PASSED):** Scripted repro run exactly as specified from the repository root at 6c5c475 (2026-09-19T21:17:33Z, node v24.6.0): "npx tsx testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/repro.ts …/D11-seed13-run.json" printed: flight to {"x":9,"y":9,"z":0} -> legal FALSE, errors ["Destination overlaps another model (amber:unit:1:amber-scout)."]; flight to {"x":7.75,"y":9,"z":0} -> legal FALSE, errors ["Destination overlaps another model (amber:unit:2:amber-scout)."]; flight to {"x":5,"y":5,"z":0} -> legal true, errors [] (exit 0). At 7abdfb7 the first two were legal with no errors. Source: clearanceErrors now runs footprintOverlaps against every other model at the same elevation (advancedMovement.ts:19).
  - **Check 2 (PASSED):** In the UI (Summed roll-over reference, Scout #1 / Cyan moved to 11,4, unengaged): Flight to 16 / 4 / 0 — the base of Amber Scout #4 — previews "FLIGHT PATH PREVIEW Destination overlaps another model (amber:unit:2:amber-scout). Movement enters contact with amber:unit:2:amber-scout, amber:unit:1:amber-scout." with "Commit Flight" DISABLED (interaction 5). Control: Flight to free ground 13 / 6 / 0 previews "(11.0, 4.0, 0.0) → (13.0, 6.0, 0.0) · 2.83″ · 3 AP · landing valid" with Commit Flight enabled (interaction 6). Disclosed: interaction 3 previewed from 14,4 where Scout #1 was engaged, which also blocks Flight ("The unit is engaged and this movement mode does not allow departure"), so the check was redone from an unengaged position. Unchanged product-decision observation: the reason names raw unit ids.
  - **Check 3 (PASSED):** Automated batch "QA Retest D11" (seeds 11, 12, 13, 14; 1 worker; 120 s limit) on the Summed roll-over reference battle with both teams automated: "Queue finished. Review each outcome below." — seed 13 FINISHED with 146 actions, seeds 11, 12 and 14 stalled with "No legal candidate is available within this policy and destination search." No run failed, and no run message mentions "The model base overlaps blocked geometry". At 7abdfb7 seed 13 ended "failed" with "Action could not resolve: Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry."
  - Evidence: `2026-09-19T21-18-02-338Z/M22-11-*` (10 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-12 — D12 retest: experiment Variant value
- **Tests:** `BUG-20260918-1819-D12-variant-value-rewrites-input`.
- **Precondition:** A live automated battle (the Summed roll-over reference battle with automation).
- **Related:** D12, M19-06B
- **Checks:**
  1. Saving with "1e999", "-" or an empty Variant value is refused with a message each time, and nothing is stored
  2. "2.5" and "-1" store exactly what was typed, or are refused by a stated rule
- **Status:** PASSED
- **Result:** D12 FIXED. The experiment "Variant value" no longer rewrites partial or invalid input: invalid entries are refused with "Variant value must be a finite number." and nothing is stored, valid values save exactly as typed (2.5), and a rule-invalid value (-1) is kept as typed and refused with a stated reason. Not covered by this retest: the same Number(e.target.value) pattern still exists in the automation, batch, inspector, display and replay number fields (only ExperimentPanel was changed in 6c5c475). Carried forward: one stored experiment "QA D12 decimal" (rule damage → 2.5).
  - **Check 1 (PASSED):** Three refusals, one interaction each, on the automated Summed roll-over reference battle. "1e999" typed key by key left the field "" (the number input rejects the overflowing entry; keystroke trail 1→"1", e→"", 9→"1e9", 9→"1e99", 9→"") and Save gave "Variant value must be a finite number." with nothing stored. "-" left the field "" and was refused the same way. An empty field was refused the same way. The IndexedDB experiments store stayed empty across all three (0 entries). At 7abdfb7 each transiently invalid entry became "0" and typing continued after it, so "1e999" silently saved 999.
  - **Check 2 (PASSED):** "2.5" was kept exactly as typed and saved: "Both frozen versions saved. Run each version, then compare.", stored as {name: "QA D12 decimal", kind: "rule", value: 2.5}. "-1" was also kept exactly as typed ("-" left the field empty, then "1" produced "-1" — at 7abdfb7 this sequence produced "0" then "01" and saved 1) and was refused by a stated rule: "Invalid battle mechanics or damage rules." (negative damage), with nothing stored.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-12-*` (5 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded. The status line read back with each message also contains the unrelated "Queue finished. Review each outcome below." from the M22-11 batch section.

### M22-13 — D13 retest: heatmap trace seeking
- **Tests:** `BUG-20260918-1827-D13-heatmap-trace-does-not-seek`.
- **Precondition:** A saved damage 1 → 2 experiment on the automated Summed roll-over reference battle, with both versions run (12 matched seeds, built in this mission).
- **Related:** D13, M19-07, S6
- **Checks:**
  1. A trace button labelled "action N" (N > 0) opens the replay at "Action N / total"
- **Status:** BLOCKED
- **Result:** Operator harness error at interaction 2 (page.evaluate called with two arguments in the run-polling helper), which makes the mission unpassable. Interaction 1 (recorded setup) saved the experiment "QA Retest D13" — Battle rule damage 1 → 2, seeds 1–12, "3 matched seeds"-style summary recorded. Re-run as M22-13A, continuing from the baseline run that is already in flight.
  - **Check 1:** not assessed (mission blocked).
  - Evidence: `2026-09-19T21-18-02-338Z/M22-13-*` (2 recorded interactions).
  - Diagnostics: No browser diagnostics were recorded; the only error is the operator's own script bug.

### M22-13A — D13 retest: heatmap trace seeking (re-run of M22-13)
- **Tests:** `BUG-20260918-1827-D13-heatmap-trace-does-not-seek`.
- **Precondition:** M22-13 blocked by an operator script bug. The experiment "QA Retest D13" (Battle rule damage 1 → 2, seeds 1–12) is already saved on the automated Summed roll-over reference battle and its baseline run was started; this mission waits for the baseline, runs the variant, compares and traces.
- **Checks:**
  1. A trace button labelled "action N" (N > 0) opens the replay at "Action N / total"
- **Status:** PASSED
- **Result:** D13 FIXED: a heatmap trace button labelled "action N" now opens the replay seeked to that action (action 75 of 84), as PHASE3-QUICKSTART line 37 describes. Carried forward: experiment "QA Retest D13" with both sides run (3 completed pairs) — the precondition for M22-14; the Experiment results and Battle replay dialogs are open.
  - **Check 1 (PASSED):** Experiment "QA Retest D13" (Battle rule damage 1 → 2, seeds 1–12) on the automated Summed roll-over reference battle: baseline finished in 117 s (5 finished, 7 stalled), variant in 102 s (3 finished, 9 stalled); "Compare saved results" reported "3 completed pairs · 9 excluded pairs". In the heatmap's "Trace activity to recorded runs", cell 9:9 was opened and the trace button "Run 98338e9d-…:1 · action 75 · height 0" pressed (interaction 6): the Battle replay dialog opened at "Action 75 / 84" — slider value 75, max 84, "Round 1 · playing · Scores Cyan: 0, Amber: 0", event "move · Cyan" (screenshot M22-13A-0006-after.png). At 7abdfb7 the same kind of button opened the replay at "Action 0 / 84". Disclosed: the first attempt to press a trace button (interaction 5) reported "hidden" because the cell disclosure was still closed; nothing was clicked, and the cell was opened before the successful press. Unchanged product-decision observation: trace buttons label runs by raw id.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-13A-*` (6 recorded interactions).
  - Diagnostics: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js when the replay dialog mounted its board view — the known library deprecation, not an application error.

### M22-14 — D14 retest: experiment export and import size
- **Tests:** `BUG-20260918-1829-D14-experiment-export-exceeds-import-limit`.
- **Precondition:** M22-13's 12-seed experiment.
- **Related:** D14, M19-07
- **Checks:**
  1. "Export reproducible experiment" for the 12-seed experiment downloads a file of at most 50 MB
  2. Importing that file on a second local origin (`http://localhost:5231`) succeeds
  3. A batch export imports on the second origin as well
- **Status:** PASSED
- **Result:** D14 FIXED. The reproducible experiment now exports as compact JSON (26.29 MB for 12 seeds) and imports successfully on a second local origin, and a batch export imports there too. Observations for Ross (not D14 criteria): (1) re-importing an archive that is already stored reports "Simulation storage failed; last committed checkpoint retained." rather than the duplicate-identity refusal PHASE3-QUICKSTART describes; (2) after importing an experiment archive the "Saved experiment" select stayed empty until the page was reloaded. Carried forward: second-origin tab closed; the main tab still holds the automated Summed roll-over battle and experiment "QA Retest D13".
  - **Check 1 (PASSED):** "Export reproducible experiment" for "QA Retest D13" (12 seeds, both sides run, 3 completed pairs) downloaded 1789856302765-experiment-archive.json at 26,288,752 bytes = 26.29 MB, well under the 50 MB import limit (interaction 2). At 7abdfb7 the equivalent 12-seed export was 68.2 MB because it was pretty-printed while the limit was checked on compact JSON; runStorage.ts now returns JSON.stringify(result) for exportExperiment and JSON.stringify(archive) for exportBatch.
  - **Check 2 (PASSED):** On a second local origin (http://localhost:5231, IndexedDB empty at the start: 0 batches, 0 experiments), "Import simulation archive" with that 26.29 MB file reported "Archive imported. Choose the saved batch or reopen experiments." and stored the experiment plus its two batches (interaction 4; later listing shows experiment "QA Retest D13" and batches "QA Retest D13 · baseline" and "· variant", 12 seeds each). At 7abdfb7 the import was refused with "Archive exceeds 50 MB." and nothing was stored.
  - **Check 3 (PASSED):** "Export batch records" produced 1789856308157-simulation-4766454d-….json at 5.59 MB (schema nexus.simulation_archive v2, batch "QA Retest D11", interaction 3). Importing it on the second origin reported "Archive imported. Choose the saved batch or reopen experiments." (interaction 5) and the batch is stored there: the later listing shows batch 4766454d "QA Retest D11" with seeds [11,12,13,14] and the Saved batch select offers "QA Retest D11 · 4 runs" (interaction 7). Disclosed: the counts read immediately after interaction 5 still showed 2 batches because the write had not settled; the verification interaction re-read them.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-14-*` (7 recorded interactions).
  - Diagnostics: Three "THREE.Clock: This module has been deprecated" warnings from three.js, logged when the second-origin tab loaded the app and when it was reloaded — the known library deprecation, not application errors. No page errors or failed requests.

### M22-15 — D15 retest: WebGL fallback
- **Tests:** `BUG-20260918-1922-D15-no-webgl-fallback`.
- **Precondition:** A separate visible Chrome launched with `--disable-webgl --disable-webgl2 --disable-3d-apis` and a fresh profile.
- **Related:** D15, M21-04
- **Checks:**
  1. "The 3D workspace could not start" and "Reload workspace" appear
  2. The rest of the UI stays usable
  3. With WebGL available (the main test browser), the board renders and no fallback is shown
- **Status:** PASSED
- **Result:** D15 FIXED. Without WebGL the app now shows "The 3D workspace could not start" with a working "Reload workspace" button instead of a blank workspace, the rest of the UI stays usable, and a WebGL-capable browser is unaffected. The fault browser has been closed.
  - **Check 1 (PASSED):** A separate Chrome launched with --disable-webgl --disable-webgl2 --disable-3d-apis (getContext("webgl") and ("webgl2") both false) opened http://127.0.0.1:5231/ and rendered the fallback: heading "The 3D workspace could not start", hint "Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser." and a "Reload workspace" button, with 0 canvas elements (screenshot M22-15-webgl-off.png). No console errors or page errors were logged — the boundary now detects the missing context before mounting the renderer (App.tsx componentDidMount probes webgl2/webgl). At 7abdfb7 the 3D area was blank black, the status bar said "Workspace ready…", no fallback appeared, and the console carried "THREE.WebGLRenderer: Error creating WebGL context." as an uncaught page error.
  - **Check 2 (PASSED):** "Reload workspace" was present exactly once and worked: pressing it reloaded the page, which (WebGL still disabled) showed the same fallback. The rest of the UI stayed usable in that browser — the rail opened "Board settings" (11 buttons, "Board name / New board · dimensions / Clear board …") and "Game library" (15 buttons, category counts) — screenshot M22-15-webgl-off-panels.png.
  - **Check 3 (PASSED):** Control in the main test browser, where WebGL is available: no fallback element, one canvas of 1365 × 788 with a live WebGL context, brand "LIVE BATTLE" — the board renders normally and the new detection does not trigger a false fallback.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-15-*` (3 recorded interactions).
  - Diagnostics: No diagnostics were recorded in the harness browser for this mission, and the fault browser logged no console errors or page errors at all.

### M22-17 — Board-safety probe: resuming a reference-battle setup replaces the editor board
- **Tests:** The board loss observed three times during M22-09, outside the D1–D15 scope: "Resume current setup" on a reference-battle setup loads that board into the editor draft with no editor backup.
- **Precondition:** Board editor with a distinctive board; a reference battle available.
- **Checks:**
  1. After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  2. Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged
- **Status:** FAILED
- **Result:** Board-safety probe: "Resume current setup" on a reference-battle setup replaces the editor draft with that battle's board and writes no editor backup, so leaving the setup strips the user board from the draft (recoverable only if it was saved by name). Reproduced 3× during M22-09 and once here, with a clean control. Verified as PRE-EXISTING at 7abdfb7 by an out-of-session probe, so it is not a regression from the D1–D15 fixes and is not covered by D10, whose retest (M22-10) passes. Recommend a new defect for the builder. Carried forward: editor board "QA Retest D17 user board" (36 × 36, 14 structures) restored; setup "QA Retest D17 control" paused.
  - **Check 1 (FAILED):** 🔴 CONFIRMED (pre-existing, outside D1–D15). User board "QA Retest D17 user board" (36 × 36, 14 structures), also stored as the named save. Loading the Summed roll-over reference battle put the user board in the backup key and the 18 × 18 board in the draft; "Back to board editor" correctly restored it (the D10 path, interaction 2). Then "Resume current setup" — which resumes the REFERENCE battle's setup — loaded "Summed roll-over 18x18 s1" into the editor draft with backup = null, and "Back to board editor" left it there (interaction 3): the user board is gone from the draft with no backup, recoverable only from the named save ("Load browser save" restored it, interaction 4). NOT A REGRESSION: an out-of-session comparison probe against the 7abdfb7 build (preview on port 5232, fresh profile, same click path) reproduced it exactly — draft "Summed roll-over 18x18 s1", backup null after resuming and leaving — so the behaviour predates 6c5c475 and is the likely cause of the campaign's B16 / M17-01A board incident that D10 was thought to explain.
  - **Check 2 (PASSED):** Control (interaction 5): a setup begun from the editor board ("QA Retest D17 control", Team Alpha + Team Bravo) kept the editor board at "QA Retest D17 user board 36x36 s14" in the setup, after "Back to board editor", after "Resume current setup" and after leaving again, with no backup written. The board switch only happens when the resumed setup belongs to a battle that carries its own board.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-17-*` (5 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M22-16 — Regression probe R1: editor notices in the status bar
- **Tests:** Scope of the regression found in M22-04 check 3 (the D4 fix makes the status bar always show the battle message).
- **Precondition:** Board editor, no battle active, on the retest board.
- **Checks:**
  1. A successful editor action (Save board) shows its notice in the status bar
  2. A refused editor action (an overlapping structure build) shows its reason in the status bar
  3. The reason for a refused build is visible somewhere else in the UI if not in the status bar
- **Status:** FAILED
- **Result:** Regression R1 confirmed with wider scope than M22-04 showed: because App.tsx now renders battle.message whenever it is non-empty, the status bar in the board editor shows a stale battle line ("No active battle." before any battle, later "Initiative determined.", "Battle paused…"), and EVERY editor notice is masked — successful saves, successful builds, and refusals such as an overlapping build, which now give the user no feedback at all. Carried forward: board "QA Retest D10 after-reload edit" with 14 structures (control build undone), camera Top down, calibration refreshed.
  - **Check 1 (FAILED):** 🔴 R1 confirmed and widened. In the board editor after the retest battles, the status bar shows the last battle message "Initiative determined." Pressing "Save board" (interaction 2) left it unchanged even though the save ran (the named save became "QA Retest D10 after-reload edit"), and no other element carried the notice (no role=alert; the only role=status is the same battle text).
  - **Check 2 (FAILED):** A refused build gives no feedback at all. In Build mode, a right-drag from cell 22,10 to 24,12 over the "Operations" building was refused — the board stayed at 14 structures — and the status bar still read "Initiative determined." (interaction 5). At 7abdfb7 this refusal was reported as "Structures cannot overlap. Place them edge to edge to join." (M07-04A).
  - **Check 3 (FAILED):** The reason appears nowhere else: after the refused build there were no role=alert elements and the only role=status element was the stale battle message. Control (interactions 7–8): the same drag mechanism in free space (cell 30,4 → 32,6) DID build — "Building 04@30,4", 15 structures — so the refusal in check 2 was a genuine app refusal, and even that successful build's notice was masked (status bar unchanged). Undo restored 14 structures.
  - Evidence: `2026-09-19T21-18-02-338Z/M22-16-*` (7 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

---

## Retest report

**Run:**
- `test-results/live/2026-09-19T21-18-02-338Z` in the frozen worktree `Battleground-builder-retest-6c5c475` (567 MB:
  video, per-interaction screenshots, accessibility snapshots, downloads). Sealed at 2026-09-19T22:31:01Z.
- Tested commit **`6c5c475`** ("fix: resolve live acceptance defects D1-D15"), which `main`, `Build` and `Testing` all
  point at. `npm run build` (with `tsc --noEmit`) passed in the worktree.
- Visible Google Chrome, fresh profile, 1440×900, production preview `127.0.0.1:5231`; second origin `localhost:5231`
  for the import checks; a separate WebGL-disabled Chrome for M22-15.
- Tracing was stopped and discarded at launch (the campaign's trace filled drive C:); everything else was recorded.
- The ledger is copied to `testing/acceptance/2026-09-19-retest/`.

**Mission counts (20 missions in B22):**

| PASSED | FAILED | BLOCKED | NOT RUN |
| --- | --- | --- | --- |
| **11** | **6** | **3** | **0** |

- **BLOCKED:** M22-01, M22-05 and M22-13 were all **operator harness errors** (a hidden button clicked without a
  visibility check, twice; a `page.evaluate` called with two arguments). Each has an executed re-run — M22-01A, M22-05A
  and M22-13A — and each error is disclosed in its mission record.
- **FAILED:** M22-03 (D3), M22-08 (D8), M22-05A (D5, partial), M22-04 (D4's own checks pass; failed on regression R1),
  M22-16 (the R1 probe) and M22-17 (the D16 probe).

**Defect outcomes:**

| # | Severity | Verdict on `6c5c475` | Mission |
| --- | --- | --- | --- |
| D1 | low | ✅ FIXED | M22-01A |
| D2 | low | ✅ FIXED | M22-02 |
| D3 | medium-low | 🔴 **STILL FAILING** — the new guard uses `useBattle().active`, which is already true during setup | M22-03 |
| D4 | low | ✅ FIXED, but its fix introduced regression **R1** | M22-04 |
| D5 | medium | 🟠 **PARTIAL** — the Ready/Start contradiction is gone and messages name units, but water and wall-clearance positions are still accepted at placement | M22-05A |
| D6 | medium | ✅ FIXED (13 milestone actions refused during a pending reaction; authored interrupts unaffected) | M22-06 |
| D7 | medium | ✅ FIXED | M22-07 |
| D8 | medium | 🔴 **STILL FAILING** — objective manual dice are now discarded in every case (overwritten with `undefined`) | M22-08 |
| D9 | medium | ✅ FIXED | M22-09 |
| D10 | **high** | ✅ FIXED | M22-10 |
| D11 | medium | ✅ FIXED (engine, UI and automation) | M22-11 |
| D12 | medium | ✅ FIXED | M22-12 |
| D13 | low | ✅ FIXED | M22-13A |
| D14 | medium | ✅ FIXED | M22-14 |
| D15 | medium | ✅ FIXED | M22-15 |

**12 fixed · 2 still failing (D3, D8) · 1 partial (D5).**

**New findings:**

| # | Kind | Severity | What | Where |
| --- | --- | --- | --- | --- |
| R1 | **regression from `6c5c475`** | medium | Every editor notice is masked by the battle message in the status bar; a refused build now gives no reason at all | M22-04 check 3, M22-16, and automated RUN-0011 (BLD-002, PER-001…003) |
| D16 | pre-existing (also at `7abdfb7`) | high | Resuming a reference battle's setup replaces the editor board with no backup, so leaving strips the user's board | M22-09 (3×), M22-17 (with control) |

**Automated suites on `6c5c475`:**

| Suite | Result |
| --- | --- |
| Vitest (`npm test`) | **426 passed** in 55 files |
| Python (`py -3.13 -m unittest discover -s simulation`) | **16 passed** |
| QA core tier (`node testing/scripts/run.mjs --tier core`) | **18 passed, 4 failed** — BLD-002, PER-001, PER-002, PER-003, all previously PASS, all failing on the R1 status-bar masking (`testing/reports/RUN-0011.md`) |

**Not covered by this retest:** the full 149-mission acceptance campaign was not re-run; only the defect retests above,
their adjacent regression checks and the automated suites. The `Number(e.target.value)` pattern behind D12 still exists
in five other components, and `exportBatch`'s size behaviour was checked only through the 5.59 MB file used here.

**Recommendation:** not ready for release acceptance. R1 affects every editor action's feedback and is a regression from
this commit; D3 and D8 are unfixed; D5 needs a product decision; D16 (pre-existing) is a data-safety defect.
