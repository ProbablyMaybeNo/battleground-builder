# Visible browser acceptance

Source: 6c5c4759d9d38b5c6163d6d115bdce6524e047e3 · 

NOT RUN and IN PROGRESS are bookkeeping states, not test outcomes. Missing work never counts as a pass.

## B22 — Defect retest on 6c5c475

### M22-01 — D1 retest: step-0.1 number precision — BLOCKED

Precondition: The Library has a unit profile, added in this mission through "Add test content".

Operator harness error: interaction 2 clicked the hidden "Add test content" button (inside the closed "Test content" disclosure) without pre-checking the locator, so the interaction errored and the mission cannot be passed. Interaction 1 loaded the app normally. Re-run as M22-01A with the same checks.

- 1. **NOT RUN** Typing 1.4, 0.3, 0.7 and 2.3 into a step-0.1 field (Base diameter) and saving stores and displays each value exactly
  - Observed: Not assessed.
- 2. **NOT RUN** An off-step 1.25 still rounds to 1.3
  - Observed: Not assessed.

#### Interaction 1: Open the production app at http://127.0.0.1:5231 in the fresh test profile

Expected: The editor loads with the sample board

Observed: Loaded "NEXUS — Skirmish Board Builder", brand "BOARD EDITOR". Header: "NEXUS BOARD EDITOR Outpost / Sector 07 Select V Build B Place P Save board". localStorage keys at start: []. User agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36.

Action error: None

[before screenshot](M22-01-0001-before.png)

[after screenshot](M22-01-0001-after.png)

[Accessible browser state](M22-01-0001-state.yml)

#### Interaction 2: Open the Library panel and press "Add test content"

Expected: The library gains example stats, factions, units, equipment and teams

Observed: Harness error, not an application fault: the operator clicked "Add test content" without first opening its collapsed "Test content" disclosure in the Game library panel, so the click timed out on a hidden button. A read-only probe afterwards confirmed the button sits inside <details> "Test content" (closed).

Action error: TimeoutError: locator.click: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for locator('button').filter({ hasText: /^Add test content$/ })[22m
[2m    - locator resolved to <button class="action " data-tone="neutral">Add test content</button>[22m
[2m  - attempting click action[22m
[2m    2 × waiting for element to be visible, enabled and stable[22m
[2m      - element is not visible[22m
[2m    - retrying click action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and stable[22m
[2m      - element is not visible[22m
[2m    - retrying click action[22m
[2m      - waiting 100ms[22m
[2m    17 × waiting for element to be visible, enabled and stable[22m
[2m       - element is not visible[22m
[2m     - retrying click action[22m
[2m       - waiting 500ms[22m


[before screenshot](M22-01-0002-before.png)

[after screenshot](M22-01-0002-after.png)

[Accessible browser state](M22-01-0002-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-19T21:18:41.300Z",
    "mission": "M22-01"
  }
]
```

Review: No browser diagnostics were recorded; the only error is the operator's own click timeout.

### M22-02 — D2 retest: Library validation alert visibility — PASSED

Precondition: The Library has equipment and a unit profile. Viewport 1440×900.

D2 FIXED. The Library validation alert now wraps on a full-width row below Save/Close (1036 px, text fits, no horizontal scroll) in both the Equipment and Unit dialogs, and still takes focus while keeping the invalid draft. Unchanged observation (product-decision list, not D2): the message is a raw data path ("$.equipment[2].name"). Separate note for M22-04: the status bar read "No active battle." throughout these editor-only missions.

- 1. **PASSED** In the Equipment dialog, Save with a blank Item name shows the whole alert message, and the dialog body does not scroll horizontally
  - Observed: Equipment dialog (Edit Field kit), blank Item name, Save at 1440x900 (interaction 3): the role=alert "$.equipment[2].name: expected a non-empty string" renders on its own full-width row below Save/Close, 1036 px wide with scrollWidth 1036 (text fits), white-space normal, entirely inside the dialog (193–1232 within 180–1260). No element inside the dialog scrolls horizontally, and the dialog itself does not. Screenshot M22-02-0003-after.png shows the whole message. At 7abdfb7 the same alert was 285 px wide with 384 px of text, clipped at "…expected a non-emp", and the body scrolled horizontally (1150 vs 1063). (interaction 8)
- 2. **PASSED** The same holds in the Unit dialog
  - Observed: Unit dialog (Edit Alpha Scout), blank Profile name, Save (interaction 7): the alert "$.profiles[2].name: expected a non-empty string" is 1036 px wide with scrollWidth 1036, white-space normal, inside the dialog, and fully visible below Save/Close in M22-02-0007-after.png. No horizontal scrolling anywhere in the dialog. (interaction 8)
- 3. **PASSED** The alert still takes focus, and the invalid draft is kept for correction (regression of M12-06 check 2)
  - Observed: In both dialogs the alert held keyboard focus (document.activeElement is the alert), the dialog stayed open, and the invalid draft was kept exactly as typed: Equipment name "" with cost "7" (stored item unchanged: Field kit, cost 5); Unit name "" with Base point cost "12" (stored profile unchanged: Alpha Scout, 10). Closing after retyping the name discarded the drafts; nothing was stored. (interaction 8)

#### Interaction 1: Select the Equipment library category

Expected: The Equipment list shows the three example items

Observed: Equipment selected; rows ["Training rifle","Light armor","Field kit"].

Action error: None

[before screenshot](M22-02-0001-before.png)

[after screenshot](M22-02-0001-after.png)

[Accessible browser state](M22-02-0001-state.yml)

#### Interaction 2: Press "Edit Field kit"

Expected: The Edit Equipment dialog opens

Observed: Dialog "Edit Equipment" opened with fields ["Item name","Item point cost","Catalog kind","Slot name","Slot cost","Required unit tags","Item tags","Health modifier","Armor modifier","Move modifier","Equipment notes"].

Action error: None

[before screenshot](M22-02-0002-before.png)

[after screenshot](M22-02-0002-after.png)

[Accessible browser state](M22-02-0002-state.yml)

#### Interaction 3: Edit Field kit: change Item point cost from 5 to 7, clear Item name, then press Save

Expected: A focused alert shows the whole validation message; the dialog body does not scroll horizontally; the draft is kept

Observed: Equipment alert: {"text":"$.equipment[2].name: expected a non-empty string","clientWidth":1036,"scrollWidth":1036,"clientHeight":41,"scrollHeight":41,"rect":[193,666,1232,708],"whiteSpace":"normal","focused":true,"insideDialog":true}; dialog [180,1260]; horizontally scrolling elements inside the dialog []; dialog itself null; active element P:$.equipment[2].name: expected a non-empty string. Draft kept: name "", cost "7". Stored item unchanged: {"name":"Field kit","cost":5} (before {"name":"Field kit","cost":5}).

Action error: None

[before screenshot](M22-02-0003-before.png)

[after screenshot](M22-02-0003-after.png)

[Accessible browser state](M22-02-0003-state.yml)

#### Interaction 4: Type the name "Field kit" back into Item name, then press Close

Expected: The dialog closes without saving; the stored cost stays 5

Observed: Closed: open dialogs 0; stored item {"name":"Field kit","cost":5}.

Action error: None

[before screenshot](M22-02-0004-before.png)

[after screenshot](M22-02-0004-after.png)

[Accessible browser state](M22-02-0004-state.yml)

#### Interaction 5: Select the Units library category

Expected: The Units list shows six profiles

Observed: Units rows ["Alpha Leader","Alpha Trooper","Alpha Scout","Bravo Leader","Bravo Trooper","Bravo Scout"].

Action error: None

[before screenshot](M22-02-0005-before.png)

[after screenshot](M22-02-0005-after.png)

[Accessible browser state](M22-02-0005-state.yml)

#### Interaction 6: Press "Edit Alpha Scout"

Expected: The Edit Unit dialog opens

Observed: Edit Unit open; Profile name field 1, Base point cost field 1.

Action error: None

[before screenshot](M22-02-0006-before.png)

[after screenshot](M22-02-0006-after.png)

[Accessible browser state](M22-02-0006-state.yml)

#### Interaction 7: Change Base point cost from 10 to 12, clear Profile name, then press Save

Expected: A focused alert shows the whole validation message; no horizontal scroll; the draft is kept

Observed: Unit alert: {"text":"$.profiles[2].name: expected a non-empty string","clientWidth":1036,"scrollWidth":1036,"rect":[193,829,1232,871],"whiteSpace":"normal","focused":true,"insideDialog":true}; dialog [180,1260]; horizontally scrolling elements []. Draft kept: name "", cost "12". Stored profile {"id":"example.alpha.scout","name":"Alpha Scout","baseCost":10} (before {"id":"example.alpha.scout","name":"Alpha Scout","baseCost":10}).

Action error: None

[before screenshot](M22-02-0007-before.png)

[after screenshot](M22-02-0007-after.png)

[Accessible browser state](M22-02-0007-state.yml)

#### Interaction 8: Type "Alpha Scout" back into Profile name, then press Close

Expected: The dialog closes without saving

Observed: Closed: open dialogs 0; stored profile {"id":"example.alpha.scout","name":"Alpha Scout","baseCost":10}.

Action error: None

[before screenshot](M22-02-0008-before.png)

[after screenshot](M22-02-0008-after.png)

[Accessible browser state](M22-02-0008-state.yml)

### M22-03 — D3 retest: empty-ground click during setup — FAILED

Precondition: A two-team setup with at least two placed units, and the Battle panel open.

D3 STILL FAILS on 6c5c475: during setup with the Battle panel open, clicking empty ground selects the first placed unit (Alpha Leader) instead of clearing the selection, exactly as at 7abdfb7; the panel-closed control still clears. The fix's guard uses useBattle().active, which is true during setup. Token clicks and live-battle selection are fine. Carried forward: LIVE BATTLE round 1 of QA Retest Battle (whole team, Round limit default), Active unit Alpha Scout #4.

- 1. **FAILED** With a unit selected, clicking empty ground at three different cells clears the selection each time
  - Observed: 🔴 CONFIRMED — D3 is NOT fixed. During setup (QA Retest Battle, 8/8, Battle panel open), every empty-ground click selected the first placed unit, Alpha Leader, instead of clearing the selection: after Bravo Scout → empty 32,8 (interaction 2); after Alpha Trooper → empty 31,26 (interaction 4, screenshot M22-03-0004-after.png shows the cursor on empty ground and Alpha Leader highlighted); after Bravo Leader → empty 30,14 (interaction 8). It persisted 800 ms later each time. ⚠️ HOLD → 🔴 CONFIRMED: the calibrated mapping put all three empty cells on bare canvas far from any token (elementFromPoint CANVAS; cells 32,8 / 31,26 / 30,14), and the original control reproduces exactly — with the Battle panel closed (CombatPanel unmounted) an empty click cleared the selection and it stayed clear (M22-03-0009/0010 screenshots: Bravo Scout highlighted, then nothing), and reopening the panel immediately selected Alpha Leader (interaction 11). Source: the fix changed CombatPanel.tsx:123 to `if (battleActive && first && !selectedId) select(first.id)`, but battleActive is useBattle(s => s.active) (CombatPanel.tsx:71), which is already true during setup (battle.ts begin() sets active: true), so the guard does not exclude setup. (interaction 14)
- 2. **PASSED** Clicking a token still selects that token's unit
  - Observed: Token clicks select their own unit: Bravo Scout (interaction 1), Alpha Trooper (interaction 3) and Bravo Leader (interaction 7, aimed at the drawn token centre). Disclosed: interaction 5 aimed at the ground-cell mapping, about 7 px from Bravo Leader's drawn centre (tokens render ~6 px right / 4 px up because of their height; radius ~9 px), missed the token and so behaved as an empty click; the re-aimed click selected Bravo Leader. (interaction 14)
- 3. **PASSED** In a live battle, unit selection is unchanged: a unit is selected when the battle starts, and clicking a token selects it
  - Observed: Start battle (interaction 13) opened LIVE BATTLE / ROUND 1 with Active unit already "Alpha Leader #1 / Team Alpha", and clicking Alpha Scout's token (interaction 14) switched Active unit to "Alpha Scout #4 / Team Alpha". Live-battle selection is unchanged. (interaction 14)

#### Interaction 1: Click Bravo Scout's token at board 28.5, 21.5

Expected: Bravo Scout becomes the selected unit

Observed: After clicking Bravo Scout's token: selected unit "Bravo Scout", roster selection ["Team Bravo"].

Action error: None

[before screenshot](M22-03-0001-before.png)

[after screenshot](M22-03-0001-after.png)

[Accessible browser state](M22-03-0001-state.yml)

#### Interaction 2: With Bravo Scout selected, click empty ground at board cell 32,8 and wait

Expected: The selection clears and stays clear

Observed: After the empty-ground click at 32,8: selected unit "Alpha Leader", roster selection ["Team Alpha"]; 800 ms later "Alpha Leader" / ["Team Alpha"].

Action error: None

[before screenshot](M22-03-0002-before.png)

[after screenshot](M22-03-0002-after.png)

[Accessible browser state](M22-03-0002-state.yml)

#### Interaction 3: Click Alpha Trooper's token at board 24.5, 19.5

Expected: Alpha Trooper becomes the selected unit

Observed: After clicking Alpha Trooper's token: selected unit "Alpha Trooper", roster selection ["Team Alpha"].

Action error: None

[before screenshot](M22-03-0003-before.png)

[after screenshot](M22-03-0003-after.png)

[Accessible browser state](M22-03-0003-state.yml)

#### Interaction 4: With Alpha Trooper selected, click empty ground at board cell 31,26 and wait

Expected: The selection clears and stays clear

Observed: After the empty-ground click at 31,26: selected unit "Alpha Leader", roster selection ["Team Alpha"]; 800 ms later "Alpha Leader" / ["Team Alpha"].

Action error: None

[before screenshot](M22-03-0004-before.png)

[after screenshot](M22-03-0004-after.png)

[Accessible browser state](M22-03-0004-state.yml)

#### Interaction 5: Click Bravo Leader's token at board 22.5, 21.5

Expected: Bravo Leader becomes the selected unit

Observed: After clicking Bravo Leader's token: selected unit "Alpha Leader", roster selection ["Team Alpha"].

Action error: None

[before screenshot](M22-03-0005-before.png)

[after screenshot](M22-03-0005-after.png)

[Accessible browser state](M22-03-0005-state.yml)

#### Interaction 6: With Bravo Leader selected, click empty ground at board cell 30,14 and wait

Expected: The selection clears and stays clear

Observed: After the empty-ground click at 30,14: selected unit "Alpha Leader", roster selection ["Team Alpha"]; 800 ms later "Alpha Leader" / ["Team Alpha"].

Action error: None

[before screenshot](M22-03-0006-before.png)

[after screenshot](M22-03-0006-after.png)

[Accessible browser state](M22-03-0006-state.yml)

#### Interaction 7: Re-aim at the drawn centre of Bravo Leader's token (cell 22,21 mapping + 6 px right, 4 px up for token height) and click

Expected: Bravo Leader becomes the selected unit

Observed: Clicked at screen 836,531: selected unit "Bravo Leader"; canvas labels [].

Action error: None

[before screenshot](M22-03-0007-before.png)

[after screenshot](M22-03-0007-after.png)

[Accessible browser state](M22-03-0007-state.yml)

#### Interaction 8: With Bravo Leader selected, click empty ground at board cell 30,14 again

Expected: The selection clears

Observed: After the empty click: selected unit "Alpha Leader", 800 ms later "Alpha Leader"; canvas labels [].

Action error: None

[before screenshot](M22-03-0008-before.png)

[after screenshot](M22-03-0008-after.png)

[Accessible browser state](M22-03-0008-state.yml)

#### Interaction 9: Control: click Bravo Scout's token (drawn centre), then close the Battle panel with its close button

Expected: Bravo Scout is selected; the panel closes

Observed: Before closing: selected "Bravo Scout", labels []. Panel closed: panel null, canvas labels [].

Action error: None

[before screenshot](M22-03-0009-before.png)

[after screenshot](M22-03-0009-after.png)

[Accessible browser state](M22-03-0009-state.yml)

#### Interaction 10: Control, panel closed: click empty ground at board cell 32,8 and wait

Expected: With CombatPanel unmounted, the selection clears and stays clear

Observed: Panel closed, after the empty click: panel null, canvas labels []; 800 ms later [].

Action error: None

[before screenshot](M22-03-0010-before.png)

[after screenshot](M22-03-0010-after.png)

[Accessible browser state](M22-03-0010-state.yml)

#### Interaction 11: Control: reopen the Battle panel

Expected: Records which unit, if any, is selected on reopening

Observed: Reopened: panel "Battle setup", selected unit "Alpha Leader", canvas labels [].

Action error: None

[before screenshot](M22-03-0011-before.png)

[after screenshot](M22-03-0011-after.png)

[Accessible browser state](M22-03-0011-state.yml)

#### Interaction 12: Open the "Rules & play" setup view

Expected: The rules form with Start battle is shown

Observed: Rules & play shown; Start battle {"count":1,"visible":true,"enabled":true}; selects ["Health stat=Health","Armor stat=No armor stat","Movement stat=No movement stat","Turn structure=Whole team","Attack mechanic=Use default attack","Hacking mechanic=Use default hack","Objective=No objective selected","Demo turn structure=Whole team"].

Action error: None

[before screenshot](M22-03-0012-before.png)

[after screenshot](M22-03-0012-after.png)

[Accessible browser state](M22-03-0012-state.yml)

#### Interaction 13: Press "Start battle"

Expected: LIVE BATTLE starts with a unit already selected in the combat controls

Observed: After Start battle: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","activeUnit":"Alpha Leader #1 / Team Alpha","activeLabel":"Active unit","status":"Initiative determined.","message":[]}.

Action error: None

[before screenshot](M22-03-0013-before.png)

[after screenshot](M22-03-0013-after.png)

[Accessible browser state](M22-03-0013-state.yml)

#### Interaction 14: In the live battle, click Alpha Scout's token (drawn centre of cell 28,19)

Expected: Alpha Scout becomes the selected unit

Observed: Before: {"activeUnit":"Alpha Leader #1 / Team Alpha","selectedSection":null,"panel":"Battle controls"}. After clicking Alpha Scout's token: {"activeUnit":"Alpha Scout #4 / Team Alpha","selectedSection":null,"panel":"Battle controls"}.

Action error: None

[before screenshot](M22-03-0014-before.png)

[after screenshot](M22-03-0014-after.png)

[Accessible browser state](M22-03-0014-state.yml)

### M22-04 — D4 retest: pause cue when leaving setup — FAILED

Precondition: A setup in progress with at least one unit placed.

D4 criteria met: the pause cue now shows in the status bar after Back to board editor, and Resume current setup restores the setup exactly. Mission FAILED on check 3 because of 🔴 new regression R1 from the same fix: the status bar now always shows the battle store message ("No active battle." / "Battle paused…") in the editor, so editor notices such as the Save board confirmation are never shown. Carried forward: QA Retest Battle setup active at 8/8 (Team Alpha y 19.5, Team Bravo y 21.5, x 22.5–28.5), Top down camera, calibration ctx.vars.cal (worst error 0).

- 1. **PASSED** After Back to board editor, a visible cue says the setup is paused and can be resumed
  - Observed: Interaction 12: right after "Back to board editor" (setup 8/8), the status bar reads "Battle paused. Resume to continue deployment." (also its title attribute; screenshot M22-04-0012-after.png), so the pause cue is now visible. Reopening the Battle panel (interaction 13) still shows the status-bar text, and the panel offers "Resume current setup". At 7abdfb7 the text appeared nowhere. Residual, unchanged, not part of the D4 criterion: the inactive panel's progress line still reads "Select teams below to begin." (interaction 16)
- 2. **PASSED** "Resume current setup" restores the setup exactly
  - Observed: Interaction 14: "Resume current setup" returned "BATTLE SETUP", "Deploy · 8/8", status "Deployment resumed.", and a roster identical entry-for-entry to the one before leaving (8 units at 22.5/24.5/26.5/28.5 × 19.5 and × 21.5). Interaction 16 resumed identically a second time. (interaction 16)
- 3. **FAILED** After leaving, the notice from a later editor action is shown in the status bar; the pause text does not mask editor notices
  - Observed: 🔴 CONFIRMED NEW REGRESSION (R1), introduced by the D4 fix. Interaction 15: after leaving the setup, pressing the toolbar "Save board" left the status bar reading "Battle paused. Resume to continue deployment." (screenshot M22-04-0015-after.png); the editor notice for the save never appeared. Interaction 1 shows the same masking before any battle: Save board wrote the named save (nexus.board.saved.v1 was created: "Outpost / Sector 07", 14 structures) but the status bar stayed "No active battle.". ⚠️ HOLD → 🔴 CONFIRMED: the save demonstrably ran, and source explains it: App.tsx now renders text = battle.active ? battle.message : battle.message || notice, and battle.message is never empty (initial "No active battle.", src/state/battle.ts:50; "Battle paused…" after stop()), so the editor notice is unreachable. At 7abdfb7 the status bar showed editor notices whenever no battle was active (M14-04 recorded "Board saved in this browser. Export JSON for a portable copy." there; M21-04 recorded "Workspace ready…"). (interaction 16)

#### Interaction 1: Baseline before any battle: press "Save board" in the toolbar and read the status bar

Expected: The status bar shows the editor notice for the save ("Board saved in this browser…")

Observed: Status bar before Save board: {"text":"No active battle.","title":"No active battle."}; after: {"text":"No active battle.","title":"No active battle."}. The named save now holds "Outpost / Sector 07 s14", so the save itself happened.

Action error: None

[before screenshot](M22-04-0001-before.png)

[after screenshot](M22-04-0001-after.png)

[Accessible browser state](M22-04-0001-state.yml)

#### Interaction 2: Open the Camera panel and choose "Top down", then close the panel

Expected: The CAMERA readout reads TOP

Observed: Readouts after Top down: "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".

Action error: None

[before screenshot](M22-04-0002-before.png)

[after screenshot](M22-04-0002-after.png)

[Accessible browser state](M22-04-0002-state.yml)

#### Interaction 3: Recorded setup: in the Battle panel make sure Team Alpha and Team Bravo are selected, name the battle "QA Retest Battle" and press Begin setup

Expected: An 8-unit setup opens with every unit in reserve

Observed: Teams before: ["Team Alpha4 units · 90 points / 100 pressed=true","Team Bravo4 units · 90 points / 100 pressed=true"]. After Begin setup: {"nav":["Deploy · 0/8","Rules & play"],"readiness":"Deployment readiness · 1 to check","roster":["Team Alpha / Alpha Leader · Reserve","Team Alpha / Alpha Trooper · Reserve","Team Alpha / Alpha Trooper · Reserve","Team Alpha / Alpha Scout · Reserve","Team Bravo / Bravo Leader · Reserve","Team Bravo / Bravo Trooper · Reserve","Team Bravo / Bravo Trooper · Reserve","Team Bravo / Bravo Scout · Reserve"],"selectedUnit":null,"ghost":null,"status":"Deployment ready. Select a unit to place.","panelRight":572,"brand":"BATTLE SETUP"}.

Action error: None

[before screenshot](M22-04-0003-before.png)

[after screenshot](M22-04-0003-after.png)

[Accessible browser state](M22-04-0003-state.yml)

#### Interaction 4: Select roster entry 1, press "Arm placement", hover board cell 22,19 and click it

Expected: The ghost reads CLICK TO DEPLOY and the click deploys the unit

Observed: Ghost at 22,19: "Alpha LeaderCLICK TO DEPLOY". After click: roster entry 1 "*Team Alpha / Alpha Leader · Placed · 22.5, 19.5″", Deploy · 1/8, status "Unit placed.".

Action error: None

[before screenshot](M22-04-0004-before.png)

[after screenshot](M22-04-0004-after.png)

[Accessible browser state](M22-04-0004-state.yml)

#### Interaction 5: Select roster entry 2, press "Arm placement", hover board cell 24,19 and click it

Expected: The ghost reads CLICK TO DEPLOY and the click deploys the unit

Observed: Ghost at 24,19: "Alpha TrooperCLICK TO DEPLOY". After click: roster entry 2 "*Team Alpha / Alpha Trooper · Placed · 24.5, 19.5″", Deploy · 2/8, status "Unit placed.".

Action error: None

[before screenshot](M22-04-0005-before.png)

[after screenshot](M22-04-0005-after.png)

[Accessible browser state](M22-04-0005-state.yml)

#### Interaction 6: Select roster entry 3, press "Arm placement", hover board cell 26,19 and click it

Expected: The ghost reads CLICK TO DEPLOY and the click deploys the unit

Observed: Ghost at 26,19: "Alpha TrooperCLICK TO DEPLOY". After click: roster entry 3 "*Team Alpha / Alpha Trooper · Placed · 26.5, 19.5″", Deploy · 3/8, status "Unit placed.".

Action error: None

[before screenshot](M22-04-0006-before.png)

[after screenshot](M22-04-0006-after.png)

[Accessible browser state](M22-04-0006-state.yml)

#### Interaction 7: Select roster entry 4, press "Arm placement", hover board cell 28,19 and click it

Expected: The ghost reads CLICK TO DEPLOY and the click deploys the unit

Observed: Ghost at 28,19: "Alpha ScoutCLICK TO DEPLOY". After click: roster entry 4 "*Team Alpha / Alpha Scout · Placed · 28.5, 19.5″", Deploy · 4/8, status "Unit placed.".

Action error: None

[before screenshot](M22-04-0007-before.png)

[after screenshot](M22-04-0007-after.png)

[Accessible browser state](M22-04-0007-state.yml)

#### Interaction 8: Select roster entry 5, press "Arm placement", hover board cell 22,21 and click it

Expected: The ghost reads CLICK TO DEPLOY and the click deploys the unit

Observed: Ghost at 22,21: "Bravo LeaderCLICK TO DEPLOY". After click: roster entry 5 "*Team Bravo / Bravo Leader · Placed · 22.5, 21.5″", Deploy · 5/8, status "Unit placed.".

Action error: None

[before screenshot](M22-04-0008-before.png)

[after screenshot](M22-04-0008-after.png)

[Accessible browser state](M22-04-0008-state.yml)

#### Interaction 9: Select roster entry 6, press "Arm placement", hover board cell 24,21 and click it

Expected: The ghost reads CLICK TO DEPLOY and the click deploys the unit

Observed: Ghost at 24,21: "Bravo TrooperCLICK TO DEPLOY". After click: roster entry 6 "*Team Bravo / Bravo Trooper · Placed · 24.5, 21.5″", Deploy · 6/8, status "Unit placed.".

Action error: None

[before screenshot](M22-04-0009-before.png)

[after screenshot](M22-04-0009-after.png)

[Accessible browser state](M22-04-0009-state.yml)

#### Interaction 10: Select roster entry 7, press "Arm placement", hover board cell 26,21 and click it

Expected: The ghost reads CLICK TO DEPLOY and the click deploys the unit

Observed: Ghost at 26,21: "Bravo TrooperCLICK TO DEPLOY". After click: roster entry 7 "*Team Bravo / Bravo Trooper · Placed · 26.5, 21.5″", Deploy · 7/8, status "Unit placed.".

Action error: None

[before screenshot](M22-04-0010-before.png)

[after screenshot](M22-04-0010-after.png)

[Accessible browser state](M22-04-0010-state.yml)

#### Interaction 11: Select roster entry 8, press "Arm placement", hover board cell 28,21 and click it

Expected: The ghost reads CLICK TO DEPLOY and the click deploys the unit

Observed: Ghost at 28,21: "Bravo ScoutCLICK TO DEPLOY". After click: roster entry 8 "*Team Bravo / Bravo Scout · Placed · 28.5, 21.5″", Deploy · 8/8, status "Unit placed.".

Action error: None

[before screenshot](M22-04-0011-before.png)

[after screenshot](M22-04-0011-after.png)

[Accessible browser state](M22-04-0011-state.yml)

#### Interaction 12: Press "Back to board editor" while the setup is in progress (8/8 deployed)

Expected: A visible cue says the setup is paused and can be resumed

Observed: Before leaving: {"brand":"BATTLE SETUP","status":"Unit placed.","nav":["Deploy · 8/8","Rules & play"]}. After Back to board editor: brand "BOARD EDITOR", status bar "Battle paused. Resume to continue deployment.", open panel null, "Battle paused" in page text true, in a title true.

Action error: None

[before screenshot](M22-04-0012-before.png)

[after screenshot](M22-04-0012-after.png)

[Accessible browser state](M22-04-0012-state.yml)

#### Interaction 13: Open the Battle panel and read its progress line

Expected: The panel offers Resume current setup

Observed: Reopened Battle panel: hints ["Select teams below to begin.","All actions cost 1 AP.","Portable saves include the board, content, frozen system and scenario, dice and pending decisions. Local database saves support up to 50 MB and retain one previous copy.","Import a portable file using Import battle. Recovery opens the older copy without overwriting your saves.","Saved setups appear here after you save a deployment.","Each seed starts a fresh copy of this battle’s frozen scenario and team policies. Runs save after every action and continue while you edit the board. Closing the app stops work; reopen and resume explicitly."], Resume current setup present true, status bar "Battle paused. Resume to continue deployment.", "Battle paused" in page text true.

Action error: None

[before screenshot](M22-04-0013-before.png)

[after screenshot](M22-04-0013-after.png)

[Accessible browser state](M22-04-0013-state.yml)

#### Interaction 14: Press "Resume current setup"

Expected: The setup returns exactly as it was left (8/8, same positions)

Observed: After Resume: brand "BATTLE SETUP", nav ["Deploy · 8/8","Rules & play"], status "Deployment resumed."; roster identical to before leaving: true (["Team Alpha / Alpha Leader · Placed · 22.5, 19.5″","Team Alpha / Alpha Trooper · Placed · 24.5, 19.5″","Team Alpha / Alpha Trooper · Placed · 26.5, 19.5″","Team Alpha / Alpha Scout · Placed · 28.5, 19.5″","Team Bravo / Bravo Leader · Placed · 22.5, 21.5″","Team Bravo / Bravo Trooper · Placed · 24.5, 21.5″","Team Bravo / Bravo Trooper · Placed · 26.5, 21.5″","Team Bravo / Bravo Scout · Placed · 28.5, 21.5″"]).

Action error: None

[before screenshot](M22-04-0014-before.png)

[after screenshot](M22-04-0014-after.png)

[Accessible browser state](M22-04-0014-state.yml)

#### Interaction 15: Press "Back to board editor" again, then press "Save board" in the toolbar and read the status bar

Expected: After leaving, the Save board notice ("Board saved in this browser…") is shown in the status bar

Observed: After leaving the second time: status bar "Battle paused. Resume to continue deployment.". After Save board: status bar "Battle paused. Resume to continue deployment."; the named save holds {"name":"Outpost / Sector 07","structures":14}.

Action error: None

[before screenshot](M22-04-0015-before.png)

[after screenshot](M22-04-0015-after.png)

[Accessible browser state](M22-04-0015-state.yml)

#### Interaction 16: Open the Battle panel and press "Resume current setup" to continue the setup for M22-03

Expected: The 8/8 setup is active again

Observed: Resumed again: brand "BATTLE SETUP", nav ["Deploy · 8/8","Rules & play"], status "Deployment resumed.", roster identical to the original true.

Action error: None

[before screenshot](M22-04-0016-before.png)

[after screenshot](M22-04-0016-after.png)

[Accessible browser state](M22-04-0016-state.yml)

### M22-05 — D5 retest: deployment versus Start battle — BLOCKED

Precondition: A two-team setup on a board with a water feature (built in Build mode) and a building corner.

Operator harness error at interaction 5 (a hidden inspector field was clicked without checking visibility), which makes the mission unpassable. Interactions 1–4 were recorded setup only (left the reference battle — the editor board was restored to "Outpost / Sector 07" with 14 structures; opened Structures > On board; selected "Test Rivers / lakes"). Re-run as M22-05A.

- 1. **NOT RUN** A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there
  - Observed: Not assessed.
- 2. **NOT RUN** A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts
  - Observed: Not assessed.
- 3. **NOT RUN** No setup that deployment reports as Ready is refused at Start battle
  - Observed: Not assessed.

#### Interaction 1: Recorded setup: press "Back to board editor" to leave the reference battle

Expected: The board editor is shown

Observed: After leaving: {"brand":"BOARD EDITOR","board":"Outpost / Sector 07 36x36 s14","water":["Test Rivers / lakes@1,1"]}.

Action error: None

[before screenshot](M22-05-0001-before.png)

[after screenshot](M22-05-0001-after.png)

[Accessible browser state](M22-05-0001-state.yml)

#### Interaction 2: Recorded setup: open the Structures panel

Expected: The Structures panel opens

Observed: Structures panel: {"label":"Structures","tabs":[],"rows":["Rivers / lakes0.25″ default height01"]}.

Action error: None

[before screenshot](M22-05-0002-before.png)

[after screenshot](M22-05-0002-after.png)

[Accessible browser state](M22-05-0002-state.yml)

#### Interaction 3: Recorded setup: switch the Structures panel to "On board"

Expected: The list of the 14 structures on the board is shown

Observed: On board rows: ["Relay station2 floors · 6″ high","Operations1 floor · 3″ high","Test Ruins1 floor · 2″ high","Test Scatter1 floor · 0.75″ high","Test Obstacles1 floor · 1.5″ high","Test Roads1 floor · 0.25″ high","Test Rivers / lakes1 floor · 0.25″ high","Test Woods1 floor · 0.5″ high"].

Action error: None

[before screenshot](M22-05-0003-before.png)

[after screenshot](M22-05-0003-after.png)

[Accessible browser state](M22-05-0003-state.yml)

#### Interaction 4: Recorded setup: select "Test Rivers / lakes" in the On board list

Expected: The water feature is selected and the inspector shows its position

Observed: Inspector fields: ["Position X=1","Position Y=1"].

Action error: None

[before screenshot](M22-05-0004-before.png)

[after screenshot](M22-05-0004-after.png)

[Accessible browser state](M22-05-0004-state.yml)

#### Interaction 5: Recorded setup: type 31 into Position X and 23 into Position Y for "Test Rivers / lakes"

Expected: The 2 × 2 water feature moves to 31,23, in view beside the Battle panel

Observed: Harness error, not an application fault: the operator checked that input[aria-label="Position X"] existed but not that it was visible; it sits inside the closed "Dimensions & appearance" disclosure of the structure inspector, so the click timed out. Nothing was typed; the water feature is still at 1,1.

Action error: TimeoutError: locator.click: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for locator('input[aria-label="Position X"]')[22m
[2m    - locator resolved to <input min="0" max="36" step="1" value="1" type="number" aria-label="Position X"/>[22m
[2m  - attempting click action[22m
[2m    2 × waiting for element to be visible, enabled and stable[22m
[2m      - element is not visible[22m
[2m    - retrying click action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and stable[22m
[2m      - element is not visible[22m
[2m    - retrying click action[22m
[2m      - waiting 100ms[22m
[2m    19 × waiting for element to be visible, enabled and stable[22m
[2m       - element is not visible[22m
[2m     - retrying click action[22m
[2m       - waiting 500ms[22m


[before screenshot](M22-05-0005-before.png)

[after screenshot](M22-05-0005-after.png)

[Accessible browser state](M22-05-0005-state.yml)

### M22-06 — D6 retest: actions during a reaction window — PASSED

Precondition: A whole-team UI battle with reactions configured ("1 per unit / round", After enemy movement on) and opposing teams in reaction range.

D6 FIXED. While a rules-level reaction window is pending, every milestone action (13 tested) is refused with "Resolve the pending reaction window first." and changes nothing; Pass reaction / Return fire still resolve the window; the reference battle's authored Overwatch interrupt still opens and resolves. Residual UX note: those controls remain enabled rather than disabled. Carried forward: live Summed roll-over reference battle (Scout #1 jumped to 10,4); the QA Retest Battle setup keeps reactions 1 per unit / round, Round limit 6, no objective.

- 1. **PASSED** While a reaction window is pending, every milestone action is disabled or refused with "Resolve the pending reaction window first.", and pressing Rest / recover changes nothing
  - Observed: Whole-team QA Retest Battle with reactions "1 per unit / round" (After being attacked + After enemy movement). Bravo Scout moved 1.50 in, opening "REACTION / 1 OF 4 — Team Alpha chooses: Alpha Leader may return fire at Bravo Scout after movement. Other actions are waiting." With it pending, all 13 milestone actions that are still ENABLED in the UI were pressed, one interaction each (interactions 7–19): Rest / recover, Grant, Drain, Transfer, Execute Support, Use item, Reload, Select, Start sequence against selected target, Trigger morale, Fail morale, Rally, Complete retreat. Every one was refused with "Resolve the pending reaction window first."; the Full event log stayed at 2 entries, Latest event stayed "move resolved." and the window stayed "REACTION / 1 OF 4" throughout, so Rest / recover changed nothing (at 7abdfb7 it was accepted and logged "recover processed."). Standard actions and End turn were disabled. Residual UX note (criterion allows "disabled or refused"): the milestone controls stay enabled and are refused only at runtime, with a status line rather than an alert. (interaction 26)
- 2. **PASSED** Pass reaction and Return fire still resolve the window
  - Observed: Pass reaction (interaction 20): "Reaction passed." — "Alpha Leader declined to react.", window → 2 OF 4. Return fire (interaction 21): "Reaction attack resolved." — "Alpha Trooper uses its reaction; normal AP is unchanged.", range 4.85 in, check failed; window → 3 OF 4. Two further passes (interactions 22–23) closed the window and re-enabled End turn. (interaction 26)
- 3. **PASSED** The reference battle's authored Overwatch interrupt still opens and resolves
  - Observed: Summed roll-over reference battle (interaction 24, "Battle restored with its original state."). Scout #1 / Cyan Jump 5,7 → 10,4 ("landing valid") opened the authored Overwatch: "Overwatch opened at movement-path; 2 responder(s)." (interaction 25). With Scout #3 / Amber as Active unit, "Resolve reaction" processed ("Service rifle supplied the reaction; 2 ammunition remains.", "Overwatch check failed."); with Scout #4 / Amber, "Pass" processed and "Original movement revalidated and resumed from the saved path point" (interactions 26–27). No pending interrupt remained. The new reaction guard does not block authored interrupts. (interaction 26)

#### Interaction 1: Recorded setup: "Back to board editor", open the Battle panel, "Resume current setup", then open "Rules & play"

Expected: The QA Retest Battle setup is on the rules view

Observed: Brand "BATTLE SETUP". Reaction settings section {"count":1,"line":"ReactionsOff","configure":1}.

Action error: None

[before screenshot](M22-06-0001-before.png)

[after screenshot](M22-06-0001-after.png)

[Accessible browser state](M22-06-0001-state.yml)

#### Interaction 2: Recorded setup: press "Configure reactions"

Expected: The reaction settings dialog opens

Observed: Reaction dialog: {"title":"Reaction rules","switches":["After being attacked=false","After enemy movement=false"],"inputs":["Reactions per unit per round=1"],"buttons":["","Save reactions","Cancel"]}.

Action error: None

[before screenshot](M22-06-0002-before.png)

[after screenshot](M22-06-0002-after.png)

[Accessible browser state](M22-06-0002-state.yml)

#### Interaction 3: Recorded setup: switch on "After being attacked" and "After enemy movement", keep 1 reaction per unit per round, press "Save reactions"

Expected: Reaction settings read 1 per unit / round

Observed: Switches before save ["After being attacked=true","After enemy movement=true"]; Reaction settings now "Reactions1 per unit / round".

Action error: None

[before screenshot](M22-06-0003-before.png)

[after screenshot](M22-06-0003-after.png)

[Accessible browser state](M22-06-0003-state.yml)

#### Interaction 4: Recorded setup: Turn structure "Whole team", Round limit 6, Objective "No objective selected", Seed 7, then press "Start battle"

Expected: A whole-team battle with reactions is live

Observed: After Start battle: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Team Bravo","playing"]}.

Action error: None

[before screenshot](M22-06-0004-before.png)

[after screenshot](M22-06-0004-after.png)

[Accessible browser state](M22-06-0004-state.yml)

#### Interaction 5: Active unit Bravo Scout #8 / Team Bravo: Movement destination 30 / 21.5 / 0, Preview move, Commit move

Expected: The move resolves and opens "Pending reaction" for an enemy responder

Observed: Picked chosen Bravo Scout #8 / Team Bravo. Move {"preview":"pressed","hint":"Legal path / cost 1.50 / ","commit":"pressed","unit":"Bravo Scout / HP 3 / actions 1/2 AP","latest":"Latest event / move resolved.","details":["Bravo Scout spends 1 AP; 1 remaining.","Moved 1.50 inches; cost 1.50."]}. Reaction window {"label":"REACTION / 1 OF 4","hint":"Team Alpha chooses: Alpha Leader may return fire at Bravo Scout after movement. Other actions are waiting.","lines":["Remaining this round1"],"weapon":"Default ranged attack","buttons":["Return fire:enabled","Pass reaction:enabled"]}.

Action error: None

[before screenshot](M22-06-0005-before.png)

[after screenshot](M22-06-0005-after.png)

[Accessible browser state](M22-06-0005-state.yml)

#### Interaction 6: With REACTION pending, press the milestone action "Rest / recover" (in "Resource operations and recovery")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Rest / recover": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0006-before.png)

[after screenshot](M22-06-0006-after.png)

[Accessible browser state](M22-06-0006-state.yml)

#### Interaction 7: With REACTION pending, press the milestone action "Grant" (in "Resource operations and recovery")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Grant": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0007-before.png)

[after screenshot](M22-06-0007-after.png)

[Accessible browser state](M22-06-0007-state.yml)

#### Interaction 8: With REACTION pending, press the milestone action "Drain" (in "Resource operations and recovery")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Drain": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0008-before.png)

[after screenshot](M22-06-0008-after.png)

[Accessible browser state](M22-06-0008-state.yml)

#### Interaction 9: With REACTION pending, press the milestone action "Transfer" (in "Resource operations and recovery")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Transfer": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0009-before.png)

[after screenshot](M22-06-0009-after.png)

[Accessible browser state](M22-06-0009-state.yml)

#### Interaction 10: With REACTION pending, press the milestone action "Execute Support"

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Execute Support": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0010-before.png)

[after screenshot](M22-06-0010-after.png)

[Accessible browser state](M22-06-0010-state.yml)

#### Interaction 11: With REACTION pending, press the milestone action "Use item" (in "Equipment and ammunition")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Use item": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0011-before.png)

[after screenshot](M22-06-0011-after.png)

[Accessible browser state](M22-06-0011-state.yml)

#### Interaction 12: With REACTION pending, press the milestone action "Reload" (in "Equipment and ammunition")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Reload": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0012-before.png)

[after screenshot](M22-06-0012-after.png)

[Accessible browser state](M22-06-0012-state.yml)

#### Interaction 13: With REACTION pending, press the milestone action "Select" (in "Equipment and ammunition")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Select": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0013-before.png)

[after screenshot](M22-06-0013-after.png)

[Accessible browser state](M22-06-0013-state.yml)

#### Interaction 14: With REACTION pending, press the milestone action "Start sequence against selected target" (in "Resolution sequence and morale")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Start sequence against selected target": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0014-before.png)

[after screenshot](M22-06-0014-after.png)

[Accessible browser state](M22-06-0014-state.yml)

#### Interaction 15: With REACTION pending, press the milestone action "Trigger morale" (in "Resolution sequence and morale")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Trigger morale": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0015-before.png)

[after screenshot](M22-06-0015-after.png)

[Accessible browser state](M22-06-0015-state.yml)

#### Interaction 16: With REACTION pending, press the milestone action "Fail morale" (in "Resolution sequence and morale")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Fail morale": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0016-before.png)

[after screenshot](M22-06-0016-after.png)

[Accessible browser state](M22-06-0016-state.yml)

#### Interaction 17: With REACTION pending, press the milestone action "Rally" (in "Resolution sequence and morale")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Rally": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0017-before.png)

[after screenshot](M22-06-0017-after.png)

[Accessible browser state](M22-06-0017-state.yml)

#### Interaction 18: With REACTION pending, press the milestone action "Complete retreat" (in "Resolution sequence and morale")

Expected: The action is refused with "Resolve the pending reaction window first." and nothing changes

Observed: "Complete retreat": press pressed. Messages after: ["STATUS: Resolve the pending reaction window first."]. Event log Full event log / 2 -> Full event log / 2; Latest event "Latest event / move resolved." -> "Latest event / move resolved."; window "REACTION / 1 OF 4".

Action error: None

[before screenshot](M22-06-0018-before.png)

[after screenshot](M22-06-0018-after.png)

[Accessible browser state](M22-06-0018-state.yml)

#### Interaction 19: Press "Pass reaction" for the first responder

Expected: The runtime logs "Reaction passed." and the window moves to the next responder

Observed: Window before {"label":"REACTION / 1 OF 4","hint":"Team Alpha chooses: Alpha Leader may return fire at Bravo Scout after movement. Other actions are waiting."}. Pass reaction pressed: {"latest":"Latest event / Reaction passed.","details":["Alpha Leader declined to react."],"msgs":["Reaction passed."],"endTurn":"disabled"}; window now {"label":"REACTION / 2 OF 4","hint":"Team Alpha chooses: Alpha Trooper may return fire at Bravo Scout after movement. Other actions are waiting."}.

Action error: None

[before screenshot](M22-06-0019-before.png)

[after screenshot](M22-06-0019-after.png)

[Accessible browser state](M22-06-0019-state.yml)

#### Interaction 20: Press "Return fire" with the default reaction weapon for the next responder

Expected: The runtime logs "Reaction attack resolved." and the window advances

Observed: Return fire pressed: {"latest":"Latest event / Reaction attack resolved.","details":["Alpha Trooper uses its reaction; normal AP is unchanged.","Range 4.85 inches; cover 0%.","Distance 4.85 inches (euclidean measurement).","Target is within range.","At least one measured sight line is clear.","Range modifier 0.","Target: Bravo Scout / Team Bravo.","The attack check failed."],"msgs":["Reaction attack resolved."],"endTurn":"disabled"}; window now {"label":"REACTION / 3 OF 4","hint":"Team Alpha chooses: Alpha Trooper may return fire at Bravo Scout after movement. Other actions are waiting."}.

Action error: None

[before screenshot](M22-06-0020-before.png)

[after screenshot](M22-06-0020-after.png)

[Accessible browser state](M22-06-0020-state.yml)

#### Interaction 21: Press "Pass reaction" for the remaining responder (REACTION / 3 OF 4)

Expected: The window advances or closes

Observed: Pass reaction pressed: latest "Latest event / Reaction passed." ["Alpha Trooper declined to react."]; window now {"label":"REACTION / 4 OF 4","hint":"Team Alpha chooses: Alpha Scout may return fire at Bravo Scout after movement. Other actions are waiting."}; End turn disabled.

Action error: None

[before screenshot](M22-06-0021-before.png)

[after screenshot](M22-06-0021-after.png)

[Accessible browser state](M22-06-0021-state.yml)

#### Interaction 22: Press "Pass reaction" for the remaining responder (REACTION / 4 OF 4)

Expected: The window advances or closes

Observed: Pass reaction pressed: latest "Latest event / Reaction passed." ["Alpha Scout declined to react."]; window now null; End turn enabled.

Action error: None

[before screenshot](M22-06-0022-before.png)

[after screenshot](M22-06-0022-after.png)

[Accessible browser state](M22-06-0022-state.yml)

#### Interaction 23: Load the Summed roll-over reference battle (automation box unticked) from Battle files and examples > Portable saves and recovery > Reference battles

Expected: The reference battle is live with Cyan to act

Observed: Load: {"load":"pressed","brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"mode":"MODE: WHOLE TEAM","msgs":["STATUS: Battle restored with its original state."]}.

Action error: None

[before screenshot](M22-06-0023-before.png)

[after screenshot](M22-06-0023-after.png)

[Accessible browser state](M22-06-0023-state.yml)

#### Interaction 24: Scout #1 / Cyan: Movement destination 10 / 4 / 0, Advanced movement mode "Jump", press "Commit Jump"

Expected: The Jump triggers the authored Overwatch interrupt ("Pending interrupt")

Observed: Actor chosen Scout #1 / Cyan; mode chosen Jump; preview "JUMP PATH PREVIEW(5.0, 7.0, 0.0) → (10.0, 4.0, 0.0) · 5.83″ · 6 AP · landing valid"; Commit Jump pressed; latest {"latest":"Latest event / Advanced movement jump processed.","details":["Overwatch opened at movement-path; 2 responder(s).","Original movement is paused at path point 1 of 1; 6 AP and any submitted manual dice are reserved and refunded if interruption invalidates it. 1 reaction resource is reserved for the current responder."],"msgs":["Advanced movement jump processed."],"unit":"Scout / HP 3 / actions 14/14 AP"}; Pending interrupt {"text":"INTERRUPT / movement-pathOriginal movement paused for Scout. 6 AP are reserved until revalidation.Resolve reactionPass","buttons":["Resolve reaction:disabled","Pass:disabled"]}.

Action error: None

[before screenshot](M22-06-0024-before.png)

[after screenshot](M22-06-0024-after.png)

[Accessible browser state](M22-06-0024-state.yml)

#### Interaction 25: Pending interrupt: choose each Amber unit as Active unit until "Resolve reaction"/"Pass" enable, then press "Resolve reaction"

Expected: The current Overwatch responder resolves or passes and the interrupt advances or closes

Observed: Responder "Scout #3 / Amber"; Resolve reaction pressed; latest {"latest":"Latest event / interruptChoice processed.","details":["Service rifle supplied the reaction; 2 ammunition remains.","Overwatch check failed.","amber:unit:1:amber-scout spent 1 from Amber command.","Movement remains paused for amber:unit:2:amber-scout."],"msgs":["interruptChoice processed."]}; pending interrupt now {"text":"INTERRUPT / movement-pathOriginal movement paused for Scout. 6 AP are reserved until revalidation.Resolve reactionPass","buttons":["Resolve reaction:disabled","Pass:disabled"]}.

Action error: None

[before screenshot](M22-06-0025-before.png)

[after screenshot](M22-06-0025-after.png)

[Accessible browser state](M22-06-0025-state.yml)

#### Interaction 26: Pending interrupt: choose each Amber unit as Active unit until "Resolve reaction"/"Pass" enable, then press "Pass"

Expected: The current Overwatch responder resolves or passes and the interrupt advances or closes

Observed: Responder "Scout #4 / Amber"; Pass pressed; latest {"latest":"Latest event / interruptChoice processed.","details":["Original movement revalidated and resumed from the saved path point; its saved manual dice were used once."],"msgs":["interruptChoice processed."]}; pending interrupt now null.

Action error: None

[before screenshot](M22-06-0026-before.png)

[after screenshot](M22-06-0026-after.png)

[Accessible browser state](M22-06-0026-state.yml)

### M22-07 — D7 retest: Round limit — PASSED

Precondition: A two-team UI battle.

D7 FIXED. A UI-started whole-team battle with Round limit 2 now ends when round 2 completes ("Battle finished in a draw."), and Points to win 1 still ends a battle on capture ("Winner: Team Alpha"). Unchanged product-decision observation: event details name teams by raw id ("example.alpha.team"). Carried forward: finished battle; setup QA Retest Battle 8/8 with rules Round limit 2, Interaction range 3, Objective Uplink, Points to win 1, seed 7.

- 1. **PASSED** With Round limit 2 in a whole-team battle, pressing End turn through round 2 finishes the battle at the limit with an outcome
  - Observed: Round limit 2, whole team, no objective, seed 7 (interaction 3; rules read back Round limit "2"). End turn 1: R1 Team Alpha; 2: R2 Team Bravo; 3: R2 Team Alpha; 4 (completing round 2): the battle FINISHED — outcome "Battle finished in a draw." (scores 0/0), live status "finished", End turn disabled (interaction 7, screenshot M22-07-0007-after.png: "Battle finished / Round 3 / Team Bravo"). At 7abdfb7 the same setting ran on to round 8 with no outcome. Cosmetic observation: the header counter shows ROUND 3 at the finish, i.e. the counter advances before the limit check ends the battle. (interaction 11)
- 2. **PASSED** Points to win still ends the battle
  - Observed: Objective "Uplink", Points to win 1, Round limit 2, Interaction range 3 (interaction 9). After Team Bravo's End turn, Alpha Leader pressed Capture (interaction 11): "Objective interaction resolved." — "Uplink: capture by Alpha Leader.", "example.alpha.team scores 1 point(s).", scores Bravo 0 / Alpha 1 — and the battle ended "Winner: Team Alpha" in round 1. Points to win still ends the battle. (interaction 11)

#### Interaction 1: Recorded setup: press "Back to board editor" to leave the M22-03 battle, open the Battle panel and press "Resume current setup"

Expected: The 8/8 QA Retest Battle setup is active again

Observed: After leaving and resuming: {"brand":"BATTLE SETUP","nav":["Deploy · 8/8","Rules & play"]}.

Action error: None

[before screenshot](M22-07-0001-before.png)

[after screenshot](M22-07-0001-after.png)

[Accessible browser state](M22-07-0001-state.yml)

#### Interaction 2: Recorded setup: open "Rules & play"

Expected: The rules form is shown

Observed: Rules form fields: ["Turn structure=Whole team","Round limit=6","Objective=No objective selected","Points to win=1","Seed=1"].

Action error: None

[before screenshot](M22-07-0002-before.png)

[after screenshot](M22-07-0002-after.png)

[Accessible browser state](M22-07-0002-state.yml)

#### Interaction 3: Set Turn structure "Whole team", Round limit 2, Objective "No objective selected", Seed 7, then press "Start battle"

Expected: A whole-team battle is live with Round limit 2

Observed: Rules at Start: {"Turn structure":"Whole team","Round limit":"2","Objective":"No objective selected","Points to win":"1","Seed":"7"}. After Start battle: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Team Bravo","playing"],"outcome":null,"scores":["Scores: Team Bravo: 0 / Team Alpha: 0","MODE: WHOLE TEAM"],"latest":"Latest event / Initiative determined.","msgs":["Battle started. Select a unit from the active team."],"endTurn":"enabled"}.

Action error: None

[before screenshot](M22-07-0003-before.png)

[after screenshot](M22-07-0003-after.png)

[Accessible browser state](M22-07-0003-state.yml)

#### Interaction 4: Press "End turn" (press 1)

Expected: The turn passes; the battle finishes once round 2 is complete

Observed: After End turn 1: header "BATTLE / ROUND 1", live status ["Team Alpha","playing"], outcome null, latest event "Latest event / Turn ended.", End turn enabled.

Action error: None

[before screenshot](M22-07-0004-before.png)

[after screenshot](M22-07-0004-after.png)

[Accessible browser state](M22-07-0004-state.yml)

#### Interaction 5: Press "End turn" (press 2)

Expected: The turn passes; the battle finishes once round 2 is complete

Observed: After End turn 2: header "BATTLE / ROUND 2", live status ["Team Bravo","playing"], outcome null, latest event "Latest event / Turn ended.", End turn enabled.

Action error: None

[before screenshot](M22-07-0005-before.png)

[after screenshot](M22-07-0005-after.png)

[Accessible browser state](M22-07-0005-state.yml)

#### Interaction 6: Press "End turn" (press 3)

Expected: The turn passes; the battle finishes once round 2 is complete

Observed: After End turn 3: header "BATTLE / ROUND 2", live status ["Team Alpha","playing"], outcome null, latest event "Latest event / Turn ended.", End turn enabled.

Action error: None

[before screenshot](M22-07-0006-before.png)

[after screenshot](M22-07-0006-after.png)

[Accessible browser state](M22-07-0006-state.yml)

#### Interaction 7: Press "End turn" (press 4)

Expected: The turn passes; the battle finishes once round 2 is complete

Observed: After End turn 4: header "BATTLE / ROUND 3", live status ["Team Bravo","finished"], outcome "Battle finished in a draw.", latest event "Latest event / Turn ended.", End turn disabled.

Action error: None

[before screenshot](M22-07-0007-before.png)

[after screenshot](M22-07-0007-after.png)

[Accessible browser state](M22-07-0007-state.yml)

#### Interaction 8: Recorded setup: press "Back to board editor", open the Battle panel, press "Resume current setup" and open "Rules & play"

Expected: The setup is active on the rules view

Observed: Brand "BATTLE SETUP". Rules inputs ["Health stat","Armor stat","Movement stat","Turn structure","Move allowance","Ranged range","Melee range","Interaction range","Damage","Dangerous terrain damage","Penetration","Round limit","Attack mechanic","Hacking mechanic","Objective","Points to win","Seed","Demo turn structure","Import battle"]; Objective options [{"v":"","t":"No objective selected"},{"v":"23b7fd03-4b28-4673-873c-304593141f6b","t":"Uplink"}].

Action error: None

[before screenshot](M22-07-0008-before.png)

[after screenshot](M22-07-0008-after.png)

[Accessible browser state](M22-07-0008-state.yml)

#### Interaction 9: Set Round limit 2, Interaction range 3, Objective "Uplink", Points to win 1, Seed 7, then press "Start battle"

Expected: A whole-team battle is live with the Uplink objective and Points to win 1

Observed: Rules at Start: {"Turn structure":"Whole team","Round limit":"2","Interaction range":"3","Objective":"Uplink","Points to win":"1","Seed":"7"}. After Start: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Team Bravo","playing"],"outcome":null,"scores":["Scores: Team Bravo: 0 / Team Alpha: 0","MODE: WHOLE TEAM"],"latest":"Latest event / Initiative determined.","details":["Seed 7.","Team example.bravo.team begins."],"msgs":["Battle started. Select a unit from the active team."],"active":"Alpha Leader #1 / Team Alpha"}.

Action error: None

[before screenshot](M22-07-0009-before.png)

[after screenshot](M22-07-0009-after.png)

[Accessible browser state](M22-07-0009-state.yml)

#### Interaction 10: Team Bravo acts first: press "End turn" so Team Alpha is active

Expected: Team Alpha becomes the active team

Observed: After End turn: ["Team Alpha","playing"], header "BATTLE / ROUND 1".

Action error: None

[before screenshot](M22-07-0010-before.png)

[after screenshot](M22-07-0010-after.png)

[Accessible browser state](M22-07-0010-state.yml)

#### Interaction 11: Choose Active unit "Alpha Leader" and press "Capture"

Expected: Team Alpha scores 1 point and, with Points to win 1, the battle ends with Team Alpha winning

Observed: Capture button {"count":1,"enabled":true}. After Capture: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Team Alpha","finished"],"outcome":"Winner: Team Alpha","scores":["Scores: Team Bravo: 0 / Team Alpha: 1","MODE: WHOLE TEAM"],"latest":"Latest event / Objective interaction resolved.","details":["Uplink: capture by Alpha Leader.","example.alpha.team scores 1 point(s).","Objective payment: 0 AP (attempt policy)."],"msgs":["Winner: Team Alpha","Objective interaction resolved."],"active":"Alpha Leader #1 / Team Alpha"}.

Action error: None

[before screenshot](M22-07-0011-before.png)

[after screenshot](M22-07-0011-after.png)

[Accessible browser state](M22-07-0011-state.yml)

### M22-08 — D8 retest: objective manual dice — FAILED

Precondition: `verification/phase2-first-battle.json` imported and started, with the objective check pending and saved as a portable battle.

D8 STILL FAILS on 6c5c475, by a new route: Objective manual dice are ignored in every case. The fix stopped the combat Rolls field overriding the objective check, but the same wrapper now overwrites the objective check's own manualRolls with undefined, so every objective check uses seeded dice (entered 1 still succeeded with seeded [6]). The quickstart flow still ends "Winner: Cyan" only because seed 42 rolls a 6. Carried forward: first-battle fixture finished (Winner: Cyan); its pending-check portable save remains in IndexedDB.

- 1. **FAILED** With the combat Rolls field empty, objective dice 1 fails the check using [1]
  - Observed: 🔴 CONFIRMED — D8 NOT fixed. From the pending portable save (Scout #1 capture, "Objective check awaits dice."), combat Rolls EMPTY and Objective manual dice "1" (the field read back "1" before Resolve): the check SUCCEEDED — "cyan scores 1 point(s).", "Winner: Cyan" — and the resolving event in the saved battle records seeded rolls [6] (seed 42) with NO manualRolls in the audit (interaction 4). The entered 1 was ignored. ⚠️ HOLD → 🔴 CONFIRMED in source: the fixed wrapper (CombatPanel.tsx:209-216) computes manualRolls = ("manualRolls" in action && action.type !== 'objectiveInteract') ? parseRolls(manual) : undefined and then spreads { manualRolls } into every action that carries the key — so for objectiveInteract the entered dice from Phase2BattleControls.tsx:22 are overwritten with undefined (seeded). The runtime would use them (battleRuntime.ts:422 passes objectiveAction.manualRolls to the resolver). (interaction 6)
- 2. **FAILED** With combat Rolls "1" and objective dice 6, the check succeeds using [6]
  - Observed: Combat Rolls "1" and Objective manual dice "6" (interaction 5): the check succeeded with rolls [6], but the audit again has NO manualRolls and seed 42 — the 6 is the seeded die, not the entered one. Improvement since 7abdfb7: the combat Rolls "1" no longer overrides the objective check (at 7abdfb7 it produced manualRolls [1] and a failure). But the criterion — success "using [6]" from the entered dice — is not met: entered objective dice are still discarded. (interaction 6)
- 3. **PASSED** The PHASE2-QUICKSTART flow (enter 6, Resolve objective check) still ends "Winner: Cyan"
  - Observed: PHASE2-QUICKSTART step 5 (interaction 6): combat Rolls cleared, Objective manual dice 6, Resolve objective check → "Objective interaction resolved.", "cyan scores 1 point(s).", "Objective payment: 1 AP", outcome "Winner: Cyan". Note: as at 7abdfb7, the documented flow only appears to work because seed 42's first die is a 6 (the audit shows seeded [6], no manualRolls). (interaction 6)

#### Interaction 1: Recorded setup (PHASE2-QUICKSTART "First battle in five minutes", step 1): open "Battle files and examples", press "Import battle" and choose verification/phase2-first-battle.json

Expected: The first-battle fixture loads as a live battle

Observed: Import true: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"msgs":["STATUS: Battle restored with its original state."],"units":["Scout #1 / Cyan","Scout #2 / Cyan","Scout #3 / Amber","Scout #4 / Amber"]}.

Action error: None

[before screenshot](M22-08-0001-before.png)

[after screenshot](M22-08-0001-after.png)

[Accessible browser state](M22-08-0001-state.yml)

#### Interaction 2: Recorded setup (steps 2-3): choose Scout #1 as Active unit and press "capture objective"

Expected: A "Pending objective check" opens

Observed: capture objective pressed: {"group":true,"latest":"Latest event / Objective check awaits dice.","details":["Enter manual dice or resolve with seeded dice."],"unit":"Scout / HP 3 / actions 2/2 AP"}.

Action error: None

[before screenshot](M22-08-0002-before.png)

[after screenshot](M22-08-0002-after.png)

[Accessible browser state](M22-08-0002-state.yml)

#### Interaction 3: Recorded setup: with the check pending, open "Battle files and examples" > "Portable saves and recovery" and press "Save portable battle"

Expected: The pending state is saved so each variant can reload it

Observed: Save portable battle pressed: ["STATUS: Portable battle saved in the local database with its previous copy."].

Action error: None

[before screenshot](M22-08-0003-before.png)

[after screenshot](M22-08-0003-after.png)

[Accessible browser state](M22-08-0003-state.yml)

#### Interaction 4: Check 1: Load portable battle; leave the combat Rolls field EMPTY; enter 1 in Objective manual dice; Resolve objective check; Save and read the dice on the resolving event

Expected: The check fails using the entered [1]

Observed: Load pressed (pending after load true); combat Rolls set ""; Objective manual dice set "1". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":false,"manualRolls":null,"rolls":[6],"kept":[6],"success":true,"seed":42}.

Action error: None

[before screenshot](M22-08-0004-before.png)

[after screenshot](M22-08-0004-after.png)

[Accessible browser state](M22-08-0004-state.yml)

#### Interaction 5: Check 2: Load portable battle; set the combat Rolls field to "1"; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice

Expected: The check succeeds using the entered [6], not the combat Rolls value

Observed: Load pressed (pending after load true); combat Rolls set "1"; Objective manual dice set "6". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":false,"manualRolls":null,"rolls":[6],"kept":[6],"success":true,"seed":42}.

Action error: None

[before screenshot](M22-08-0005-before.png)

[after screenshot](M22-08-0005-after.png)

[Accessible browser state](M22-08-0005-state.yml)

#### Interaction 6: Check 3 (PHASE2-QUICKSTART step 5): Load portable battle; clear the combat Rolls field; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice

Expected: Cyan wins; the check used [6]

Observed: Load pressed (pending after load true); combat Rolls set ""; Objective manual dice set "6". Resolve pressed: latest "Latest event / Objective interaction resolved." ["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."]; outcome "Winner: Cyan"; Scores: Cyan: 1 / Amber: 0. Quick Save pressed; resolving event in the save: {"summary":"Objective interaction resolved.","details":["Relay objective: capture by Scout.","cyan scores 1 point(s).","Objective payment: 1 AP (attempt policy)."],"manualKey":false,"manualRolls":null,"rolls":[6],"kept":[6],"success":true,"seed":42}.

Action error: None

[before screenshot](M22-08-0006-before.png)

[after screenshot](M22-08-0006-after.png)

[Accessible browser state](M22-08-0006-state.yml)

### M22-09 — D9 retest: saved game system isolation — PASSED

Precondition: A reference battle's setup (setup A), and Library teams for a second setup (setup B).

D9 FIXED: a saved game system no longer breaks Start for other setups (setup B with different stats started and used the default package), and the saving setup keeps its system across leave/resume. Observations for Ross (not D9 criteria): (1) the saved system is keyed to a per-load random setup id, so a system saved while working in a reference battle is silently not applied the next time that reference is loaded; (2) only one saved system is stored — saving for another setup replaces it; (3) there is still no "Reset to default system" control. Separate finding recorded here, outside D1–D15 (reproduced 3×): "Resume current setup" on a reference-battle setup loads that 18 × 18 board into the editor draft without an editor backup, and "Back to board editor" leaves it there — the user's edited board is gone from the draft (here the water move to 31,23 was lost; recovered only the older named save). Carried forward: editor = named save "Outpost / Sector 07" (water back at 1,1); stored system "QA Retest system A2" for setup 9953c0b2.

- 1. **PASSED** The scripted repro (`npx tsx …/repro.ts …/D9-saved-system-and-setup.json`) is run and its output recorded. It passes if the saved system starts the setup, or if the refusal is no longer reachable through the UI (check 2)
  - Observed: Scripted repro run exactly as specified from the repository root at 6c5c475 (2026-09-19T21:17:31Z, node v24.6.0): "npx tsx testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/repro.ts …/D9-saved-system-and-setup.json" → "saved system (M16-07A) -> refused: Invalid battle setup: $.units[0].stats.armor: references a missing stat" / "default system for this setup -> started playing round 1" (exit 0) — identical to 7abdfb7, as expected: the script passes the foreign system to the engine directly, and the fix is in the UI's choice of system. Per this check's condition, it passes because the refusal is no longer reachable through the UI (check 2). Output saved as retest evidence. (interaction 18)
- 2. **PASSED** After Save system on setup A, setup B (different stats) starts; otherwise the UI explains and offers a reset
  - Observed: Save system on setup A (Summed roll-over reference setup, stats health/armor/move; package renamed "QA Retest system A", stored with nexus.manual-mechanics.setup = cc6ed412…, interactions 3–5). Setup B = Team Alpha + Team Bravo (stats example.stat.*), redone on the restored 36 × 36 board (interactions 11–14; the first attempt, interactions 6–9, was misplaced by the harness on the 18 × 18 board and is disclosed in interaction 10): 8/8 Ready, its authoring dialog shows the default "Manual mechanics package", and Start battle opened LIVE BATTLE / ROUND 1 with no "references a missing stat" refusal. At 7abdfb7 the same sequence refused Start. (interaction 18)
- 3. **PASSED** Setup A still uses its saved system after leaving and returning
  - Observed: Literal path (interactions 17–18): on a reference setup instance, Save system with package "QA Retest system A2" (stored for setup 9953c0b2…); "Back to board editor" then "Resume current setup" and reopening the dialog shows "QA Retest system A2" — the same setup keeps its saved system after leaving and returning. Disclosed context (interaction 15): reloading the reference battle creates a NEW setup id every time (setupFromTeams → crypto.randomUUID(), deployment.ts:232), so the system saved for the previous instance was not applied (dialog showed the default). (interaction 18)

#### Interaction 1: Recorded setup: load the Summed roll-over reference battle (automation unticked)

Expected: The reference battle is live

Observed: Load: {"load":"pressed","brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"mode":"MODE: WHOLE TEAM","msgs":["STATUS: Battle restored with its original state."]}. Saved-system keys before anything: {"saved":false,"savedFor":null,"setupId":null}.

Action error: None

[before screenshot](M22-09-0001-before.png)

[after screenshot](M22-09-0001-after.png)

[Accessible browser state](M22-09-0001-state.yml)

#### Interaction 2: Recorded setup (setup A): "Back to board editor", open the Battle panel, "Resume current setup", then "Rules & play"

Expected: The reference battle setup (setup A) is active on its rules view

Observed: Setup A: {"brand":"BATTLE SETUP","nav":["Deploy · 3/4","Rules & play"],"stats":["=Choose health stat","health=Health","armor=Armor","move=Move"]}.

Action error: None

[before screenshot](M22-09-0002-before.png)

[after screenshot](M22-09-0002-after.png)

[Accessible browser state](M22-09-0002-state.yml)

#### Interaction 3: Setup A: press "Author actions, effects and advanced rules"

Expected: The game-system authoring dialog opens

Observed: Authoring dialog: {"title":"Game system and advanced rules","text":"Game system and advanced rules system actions statuses sequences resources equipment interrupts areas movement scenario / terrain VERSIONED PACKAGE Package name Description Package ID 8c427e1a-8717-4801-8320-E9419599da52 Revision on save 2 Starting a battle freezes this package, stable references, actions, statuses and equipment snapshots. Duplicate package Export Import Save system Cancel","inputs":["Package name=Manual mechanics package","Description=Editable generic game-system package for","Import game system="],"buttons":["system","actions","statuses","sequences","resources","equipment","interrupts","areas","movement","scenario / terrain","Duplicate package","Export","Import","Save system","Cancel"]}.

Action error: None

[before screenshot](M22-09-0003-before.png)

[after screenshot](M22-09-0003-after.png)

[Accessible browser state](M22-09-0003-state.yml)

#### Interaction 4: Setup A: change "Package name" to "QA Retest system A" and press "Save system"

Expected: The system is saved for setup A

Observed: Save system pressed; dialog open 0; stored {"saved":true,"name":"QA Retest system A","revision":2,"savedFor":"cc6ed412-1c9b-4ae7-9742-73fceb18d35d"}.

Action error: None

[before screenshot](M22-09-0004-before.png)

[after screenshot](M22-09-0004-after.png)

[Accessible browser state](M22-09-0004-state.yml)

#### Interaction 5: Setup B: "Back to board editor", open the Battle panel, select Team Alpha + Team Bravo, name "QA Retest D9 B", Begin setup

Expected: A new library-team setup (stats example.stat.*) opens

Observed: Teams ["Team Alpha4 units · 90 points =true","Team Bravo4 units · 90 points =true"]; Begin pressed; {"brand":"BATTLE SETUP","nav":["Deploy · 0/8","Rules & play"]}.

Action error: None

[before screenshot](M22-09-0005-before.png)

[after screenshot](M22-09-0005-after.png)

[Accessible browser state](M22-09-0005-state.yml)

#### Interaction 6: Setup B: deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5), one Arm placement and click each

Expected: Deploy · 8/8, readiness Ready

Observed: Setup B deployed: {"nav":"Deploy · 7/8","readiness":"Deployment readiness · 4 to check"}.

Action error: None

[before screenshot](M22-09-0006-before.png)

[after screenshot](M22-09-0006-after.png)

[Accessible browser state](M22-09-0006-state.yml)

#### Interaction 7: Setup B: open "Rules & play" and "Author actions, effects and advanced rules"; read the Package name; press Cancel

Expected: Setup B uses the default package, not "QA Retest system A"

Observed: Setup B Health stat options ["","example.stat.health","example.stat.armor","example.stat.move"]; authoring Package name "Manual mechanics package"; Cancel pressed.

Action error: None

[before screenshot](M22-09-0007-before.png)

[after screenshot](M22-09-0007-after.png)

[Accessible browser state](M22-09-0007-state.yml)

#### Interaction 8: Setup B: press "Start battle"

Expected: The battle starts (no "references a missing stat" refusal)

Observed: Harness note (disclosed): the setup-B deployment in interaction 7 used the 36×36 calibration, but the editor/setup board was the 18×18 "Summed roll-over" reference board, so units landed at wrong cells (7/8, "4 to check"); the Start refusal in interaction 9 ("Place every model… Bravo …: The model base overlaps blocked geometry.") is the harness's misplacement, NOT evidence about D9. Root of the board switch (recorded as a separate observation, outside D1–D15): after "Resume current setup" resumed the reference setup A, its 18×18 board became the editor draft with no editor backup, and "Back to board editor" left it there — the user's edited Outpost board (water moved to 31,23) is no longer in the draft. Setup B is redone below on the restored named save.

Action error: None

[before screenshot](M22-09-0008-before.png)

[after screenshot](M22-09-0008-after.png)

[Accessible browser state](M22-09-0008-state.yml)

#### Interaction 9: Recorded setup: "Back to board editor"; open the Board panel > "Board files" and press "Load browser save"

Expected: The 36 × 36 "Outpost / Sector 07" named save returns to the editor

Observed: Before leaving: {"draft":"Summed roll-over 18x18 s1","water":[],"backup":null,"readouts":"BOARD 18 × 18 INSTRUCTURES 01GRID 1 INSNAP ONCAMERA TOP"}. After Back to board editor: {"draft":"Summed roll-over 18x18 s1","water":[],"backup":null,"readouts":"BOARD 18 × 18 INSTRUCTURES 01GRID 1 INSNAP ONCAMERA TOP"}. Load browser save pressed: {"draft":"Outpost / Sector 07 36x36 s14","water":["1,1"],"backup":null,"readouts":"BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP"}.

Action error: None

[before screenshot](M22-09-0009-before.png)

[after screenshot](M22-09-0009-after.png)

[Accessible browser state](M22-09-0009-state.yml)

#### Interaction 10: Setup B (redo on the restored 36 × 36 board): open the Battle panel, select Team Alpha + Team Bravo, name "QA Retest D9 B", Begin setup

Expected: A new library-team setup (stats example.stat.*) opens

Observed: Teams ["Team Alpha4 units · 90 points =true","Team Bravo4 units · 90 points =true"]; Begin pressed; {"brand":"BATTLE SETUP","nav":["Deploy · 0/8","Rules & play"]}.

Action error: None

[before screenshot](M22-09-0010-before.png)

[after screenshot](M22-09-0010-after.png)

[Accessible browser state](M22-09-0010-state.yml)

#### Interaction 11: Setup B: deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5), one Arm placement and click each

Expected: Deploy · 8/8, readiness Ready

Observed: Setup B deployed: {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready"}.

Action error: None

[before screenshot](M22-09-0011-before.png)

[after screenshot](M22-09-0011-after.png)

[Accessible browser state](M22-09-0011-state.yml)

#### Interaction 12: Setup B: open "Rules & play" and "Author actions, effects and advanced rules"; read the Package name; press Cancel

Expected: Setup B uses the default package, not "QA Retest system A"

Observed: Setup B Health stat options ["","example.stat.health","example.stat.armor","example.stat.move"]; authoring Package name "Manual mechanics package"; Cancel pressed.

Action error: None

[before screenshot](M22-09-0012-before.png)

[after screenshot](M22-09-0012-after.png)

[Accessible browser state](M22-09-0012-state.yml)

#### Interaction 13: Setup B: press "Start battle"

Expected: The battle starts (no "references a missing stat" refusal)

Observed: Start battle pressed: {"brand":"LIVE BATTLE","msgs":[]} {"header":"BATTLE / ROUND 1","live":["Team Bravo","playing"]}.

Action error: None

[before screenshot](M22-09-0013-before.png)

[after screenshot](M22-09-0013-after.png)

[Accessible browser state](M22-09-0013-state.yml)

#### Interaction 14: Return to setup A: load the Summed roll-over reference battle, "Back to board editor", "Resume current setup", open "Rules & play" and "Author actions, effects and advanced rules"; read the Package name; press Cancel

Expected: Setup A still shows its saved package "QA Retest system A"

Observed: Reference load pressed (LIVE BATTLE); setup A Health stat options ["","health","armor","move"]; Package name "Manual mechanics package"; Cancel pressed; stored {"name":"QA Retest system A","savedFor":"cc6ed412-1c9b-4ae7-9742-73fceb18d35d"}.

Action error: None

[before screenshot](M22-09-0014-before.png)

[after screenshot](M22-09-0014-after.png)

[Accessible browser state](M22-09-0014-state.yml)

#### Interaction 15: Recorded clean-up: "Back to board editor", Board panel > "Board files" > "Load browser save"

Expected: The 36 × 36 named save is back in the editor

Observed: After leaving setup A the editor draft was "Summed roll-over 18x18" (the reference board again — the resume-setup board switch observed above, reproduced a second time). Load browser save pressed: "Outpost / Sector 07 36x36 s14".

Action error: None

[before screenshot](M22-09-0015-before.png)

[after screenshot](M22-09-0015-after.png)

[Accessible browser state](M22-09-0015-state.yml)

#### Interaction 16: Check 3, literal path: "Resume current setup" (the reference setup instance loaded in interaction 12), open the authoring dialog, rename the package "QA Retest system A2" and press "Save system"

Expected: The system is saved for this setup instance

Observed: Authoring opened pressed; package before "Manual mechanics package"; Save system pressed; stored {"name":"QA Retest system A2","savedFor":"9953c0b2-1abb-471a-8cf5-b2f77b0478e0"}.

Action error: None

[before screenshot](M22-09-0016-before.png)

[after screenshot](M22-09-0016-after.png)

[Accessible browser state](M22-09-0016-state.yml)

#### Interaction 17: Leave with "Back to board editor", then "Resume current setup" again and open the authoring dialog; read the Package name; Cancel

Expected: The same setup still uses "QA Retest system A2"

Observed: Left to "BOARD EDITOR"; resumed and opened pressed; Package name now "QA Retest system A2"; Cancel pressed; stored {"name":"QA Retest system A2","savedFor":"9953c0b2-1abb-471a-8cf5-b2f77b0478e0"}.

Action error: None

[before screenshot](M22-09-0017-before.png)

[after screenshot](M22-09-0017-after.png)

[Accessible browser state](M22-09-0017-state.yml)

#### Interaction 18: Recorded clean-up: "Back to board editor", Board panel > "Board files" > "Load browser save"

Expected: The 36 × 36 named save is back in the editor

Observed: Editor draft after leaving: "Summed roll-over 18x18" (the reference board, third reproduction of the resume-setup board switch). Load browser save pressed: "Outpost / Sector 07 36x36 s14".

Action error: None

[before screenshot](M22-09-0018-before.png)

[after screenshot](M22-09-0018-after.png)

[Accessible browser state](M22-09-0018-state.yml)

### M22-10 — D10 retest: mid-battle reload and editor board — PASSED

Precondition: A distinctive editor board R (renamed), and a reference battle available.

D10 FIXED (the campaign's only HIGH defect). A mid-battle reload now restores the pre-battle editor board and clears the backup, edits made after the reload survive later battle round trips, and the normal enter/leave path is still exact. Note: this retest covers the reload path; the separate "Resume current setup of a reference setup replaces the editor board without a backup" path recorded in M22-09 is not covered by D10 and still loses board edits. The reload reset the camera to ISO. Carried forward: editor board "QA Retest D10 after-reload edit" (36 × 36).

- 1. **PASSED** Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored
  - Observed: Interaction 4: with the Summed roll-over reference battle live (editor draft = "Summed roll-over" 18 × 18, backup = "QA Retest D10 edited" 36 × 36), a page reload opened BOARD EDITOR showing "QA Retest D10 edited" (36 × 36, 14 structures, 6 elements, 5 markers) — key-for-key identical to the pre-battle board — and the backup key was cleared (screenshot M22-10-0004-after.png, header "QA Retest D10 edited"). At 7abdfb7 the reload left the 18 × 18 battle board in the editor with the real board only in the backup. (interaction 5)
- 2. **PASSED** After that, edit the board and do a battle round trip: the edit survives
  - Observed: Interaction 5: after that reload, renaming the board "QA Retest D10 after-reload edit", loading the reference battle and pressing "Back to board editor" returned exactly the after-reload edit (identical JSON), backup cleared. At 7abdfb7 the equivalent edit was silently replaced by a stale backup. (interaction 5)
- 3. **PASSED** Without a reload, entering and leaving a battle restores R exactly, and an edit survives a round trip
  - Observed: Interactions 2–3 (no reload): loading the reference battle and leaving restored R ("QA Retest D10 reference") key-for-key with the backup removed; then the rename "QA Retest D10 edited" survived a further battle round trip exactly. (interaction 5)

#### Interaction 1: Recorded setup: in the Board panel rename the editor board "QA Retest D10 reference" and record it as R

Expected: A distinctive editor board R, with no editor backup pending

Observed: Rename renamed. R = {"draft":{"name":"QA Retest D10 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 reference"}.

Action error: None

[before screenshot](M22-10-0001-before.png)

[after screenshot](M22-10-0001-after.png)

[Accessible browser state](M22-10-0001-state.yml)

#### Interaction 2: Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"

Expected: Leaving restores R exactly and removes the backup

Observed: Load pressed (LIVE BATTLE); during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA Retest D10 reference","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA Retest D10 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 reference"}; identical to R: true.

Action error: None

[before screenshot](M22-10-0002-before.png)

[after screenshot](M22-10-0002-after.png)

[Accessible browser state](M22-10-0002-state.yml)

#### Interaction 3: Check 3b: rename the board "QA Retest D10 edited"; load the reference battle; press "Back to board editor"

Expected: The edit survives the round trip

Observed: Rename renamed: {"draft":{"name":"QA Retest D10 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 edited"}. Round trip: leave pressed: {"draft":{"name":"QA Retest D10 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 edited"}; edit survived: true.

Action error: None

[before screenshot](M22-10-0003-before.png)

[after screenshot](M22-10-0003-after.png)

[Accessible browser state](M22-10-0003-state.yml)

#### Interaction 4: Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key

Expected: After the reload the editor shows the pre-battle board ("QA Retest D10 edited"), or a prompt explaining it can be restored

Observed: Load pressed; during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA Retest D10 edited","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. After reload: {"draft":{"name":"QA Retest D10 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 edited"}; identical to the pre-battle board: true; prompts []; status bar "No active battle.".

Action error: None

[before screenshot](M22-10-0004-before.png)

[after screenshot](M22-10-0004-after.png)

[Accessible browser state](M22-10-0004-state.yml)

#### Interaction 5: Check 2: after the reload, rename the board "QA Retest D10 after-reload edit"; load the reference battle; press "Back to board editor"

Expected: The after-reload edit survives the round trip (not replaced by a stale backup)

Observed: Rename renamed: {"draft":{"name":"QA Retest D10 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 after-reload edit"}. Load pressed; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA Retest D10 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA Retest D10 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 after-reload edit"}; edit survived: true.

Action error: None

[before screenshot](M22-10-0005-before.png)

[after screenshot](M22-10-0005-after.png)

[Accessible browser state](M22-10-0005-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-19T22:00:08.258Z",
    "mission": "M22-10"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation seen throughout the campaign, not an application error. No page errors or network failures.

### M22-11 — D11 retest: occupied Flight destinations — PASSED

Precondition: The Summed roll-over reference battle, loaded with "Configure both teams for automation" ticked.

D11 FIXED. The Flight preview now rejects a destination occupied by another model, in the engine (scripted repro), in the UI (Commit Flight disabled with a reason) and in automation (the seed that used to fail now finishes). Carried forward: automated Summed roll-over reference battle live; saved batch "QA Retest D11" with 4 completed runs in IndexedDB.

- 1. **PASSED** The scripted repro (`npx tsx …/repro.ts …/D11-seed13-run.json`) reports 9,9 and 7.75,9 as illegal with a reason, and 5,5 still legal
  - Observed: Scripted repro run exactly as specified from the repository root at 6c5c475 (2026-09-19T21:17:33Z, node v24.6.0): "npx tsx testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/repro.ts …/D11-seed13-run.json" printed: flight to {"x":9,"y":9,"z":0} -> legal FALSE, errors ["Destination overlaps another model (amber:unit:1:amber-scout)."]; flight to {"x":7.75,"y":9,"z":0} -> legal FALSE, errors ["Destination overlaps another model (amber:unit:2:amber-scout)."]; flight to {"x":5,"y":5,"z":0} -> legal true, errors [] (exit 0). At 7abdfb7 the first two were legal with no errors. Source: clearanceErrors now runs footprintOverlaps against every other model at the same elevation (advancedMovement.ts:19). (interaction 10)
- 2. **PASSED** In the UI, a Flight preview onto another model's base is refused with a reason
  - Observed: In the UI (Summed roll-over reference, Scout #1 / Cyan moved to 11,4, unengaged): Flight to 16 / 4 / 0 — the base of Amber Scout #4 — previews "FLIGHT PATH PREVIEW Destination overlaps another model (amber:unit:2:amber-scout). Movement enters contact with amber:unit:2:amber-scout, amber:unit:1:amber-scout." with "Commit Flight" DISABLED (interaction 5). Control: Flight to free ground 13 / 6 / 0 previews "(11.0, 4.0, 0.0) → (13.0, 6.0, 0.0) · 2.83″ · 3 AP · landing valid" with Commit Flight enabled (interaction 6). Disclosed: interaction 3 previewed from 14,4 where Scout #1 was engaged, which also blocks Flight ("The unit is engaged and this movement mode does not allow departure"), so the check was redone from an unengaged position. Unchanged product-decision observation: the reason names raw unit ids. (interaction 10)
- 3. **PASSED** An automated batch on the Summed roll-over reference battle has no run that fails with the overlap error
  - Observed: Automated batch "QA Retest D11" (seeds 11, 12, 13, 14; 1 worker; 120 s limit) on the Summed roll-over reference battle with both teams automated: "Queue finished. Review each outcome below." — seed 13 FINISHED with 146 actions, seeds 11, 12 and 14 stalled with "No legal candidate is available within this policy and destination search." No run failed, and no run message mentions "The model base overlaps blocked geometry". At 7abdfb7 seed 13 ended "failed" with "Action could not resolve: Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry." (interaction 10)

#### Interaction 1: Recorded setup: open the Battle panel and load the Summed roll-over reference battle with automation unticked

Expected: The reference battle is live with Cyan to act

Observed: Load {"load":"pressed","brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"mode":"MODE: WHOLE TEAM","msgs":["STATUS: Battle restored with its original state."]}; units ["Scout #1 / Cyan","Scout #2 / Cyan","Scout #3 / Amber","Scout #4 / Amber"].

Action error: None

[before screenshot](M22-11-0001-before.png)

[after screenshot](M22-11-0001-after.png)

[Accessible browser state](M22-11-0001-state.yml)

#### Interaction 2: Recorded setup: Scout #1 / Cyan standard move: destination 14 / 4 / 0, Preview move, Commit move

Expected: Scout #1 stands 2 inches from Amber Scout #4 (16, 4)

Observed: Actor chosen Scout #1 / Cyan; move {"preview":"pressed","hint":"Legal path / cost 10.54 / ","commit":"pressed","unit":"Scout / HP 2 / actions 13/14 AP","latest":"Latest event / move resolved.","details":["Scout spends 1 AP; 13 remaining.","Moved 9.49 inches; cost 10.54.","enter hazards resolved.","Hazard strip: 1 damage to cyan:unit:1:relay-scout."]}.

Action error: None

[before screenshot](M22-11-0002-before.png)

[after screenshot](M22-11-0002-after.png)

[Accessible browser state](M22-11-0002-state.yml)

#### Interaction 3: Scout #1: Movement destination 16 / 4 / 0 (the base of Amber Scout #4), then "Advanced and forced movement" mode "Flight"; read the Movement preview and the Commit button

Expected: The Flight preview refuses the occupied destination with a reason

Observed: Mode chosen Flight; preview at 16,4: {"preview":"FLIGHT PATH PREVIEWThe unit is engaged and this movement mode does not allow departure. Destination overlaps another model (amber:unit:2:amber-scout). Movement enters contact with amber:unit:1:amber-scout.","commit":["Commit Flight:disabled"],"modes":["Climb","Jump","Flight","Disengage"]}.

Action error: None

[before screenshot](M22-11-0003-before.png)

[after screenshot](M22-11-0003-after.png)

[Accessible browser state](M22-11-0003-state.yml)

#### Interaction 4: Control: change the Movement destination to free ground 14 / 6 / 0 with mode "Flight"; read the preview

Expected: The Flight preview to free ground is legal

Observed: Preview at 14,6: {"preview":"FLIGHT PATH PREVIEWThe unit is engaged and this movement mode does not allow departure.","commit":["Commit Flight:disabled"],"modes":["Climb","Jump","Flight","Disengage"]}.

Action error: None

[before screenshot](M22-11-0004-before.png)

[after screenshot](M22-11-0004-after.png)

[Accessible browser state](M22-11-0004-state.yml)

#### Interaction 5: Disclosed: at 14,4 Scout #1 is engaged, which confounds the Flight preview. Standard move Scout #1 back to 11 / 4 / 0 (5 inches from the Amber scouts)

Expected: Scout #1 is no longer engaged

Observed: Move to 11,4: {"preview":"pressed","hint":"Legal path / cost 3.00 / ","commit":"pressed","unit":"Scout / HP 2 / actions 12/14 AP","latest":"Latest event / move resolved.","details":["Scout spends 1 AP; 12 remaining.","Moved 3.00 inches; cost 3.00."]}.

Action error: None

[before screenshot](M22-11-0005-before.png)

[after screenshot](M22-11-0005-after.png)

[Accessible browser state](M22-11-0005-state.yml)

#### Interaction 6: Scout #1 at 11,4: Movement destination 16 / 4 / 0 (Amber Scout #4's base), mode "Flight"; read the preview and Commit Flight

Expected: The Flight preview refuses the occupied destination with a reason

Observed: Mode chosen Flight; preview to 16,4: {"mode":"Flight","preview":"FLIGHT PATH PREVIEWDestination overlaps another model (amber:unit:2:amber-scout). Movement enters contact with amber:unit:2:amber-scout, amber:unit:1:amber-scout.","commit":["Commit Flight:disabled"]}.

Action error: None

[before screenshot](M22-11-0006-before.png)

[after screenshot](M22-11-0006-after.png)

[Accessible browser state](M22-11-0006-state.yml)

#### Interaction 7: Control: destination 13 / 6 / 0 (free ground), mode "Flight"; read the preview

Expected: The Flight preview to free ground is legal (landing valid)

Observed: Preview to 13,6: {"mode":"Flight","preview":"FLIGHT PATH PREVIEW(11.0, 4.0, 0.0) → (13.0, 6.0, 0.0) · 2.83″ · 3 AP · landing valid","commit":["Commit Flight:enabled"]}.

Action error: None

[before screenshot](M22-11-0007-before.png)

[after screenshot](M22-11-0007-after.png)

[Accessible browser state](M22-11-0007-state.yml)

#### Interaction 8: Reload the Summed roll-over reference battle with "Configure both teams for automation" ticked

Expected: An automated reference battle is live

Observed: Automation box true; load pressed; {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"]}.

Action error: None

[before screenshot](M22-11-0008-before.png)

[after screenshot](M22-11-0008-after.png)

[Accessible browser state](M22-11-0008-state.yml)

#### Interaction 9: Simulation batches > Create a batch: name "QA Retest D11", seeds "11, 12, 13, 14", workers 1, delay 0, time limit 120; "Save new batch"

Expected: The batch is saved with 4 ready runs

Observed: Fields ["Batch name:true","Batch seeds:true","Batch workers:true","Batch delay:true","Batch time limit:true"]; save pressed: "Batch saved. Start it when ready."; selected 4766454d-fb3f-4460-ab03-f27efb26ee19; {"summary":"4 runs · 1 workers · 4 ready","runs":["Seed 11 · ready · 0 actions","Seed 12 · ready · 0 actions","Seed 13 · ready · 0 actions","Seed 14 · ready · 0 actions"]}.

Action error: None

[before screenshot](M22-11-0009-before.png)

[after screenshot](M22-11-0009-after.png)

[Accessible browser state](M22-11-0009-state.yml)

#### Interaction 10: Press "Start / resume batch" and wait (up to 7 minutes) until the queue finishes; read every run's status and message

Expected: No run fails with "The model base overlaps blocked geometry" (the D11 failure of seed 13 at 7abdfb7)

Observed: Start pressed; runner {"trail":["Running 4 unfinished runs with up to 1 workers.","Queue finished. Review each outcome below."],"final":"Queue finished. Review each outcome below."}. Run list {"summary":"4 runs · 1 workers · 1 finished, 3 stalled","runs":["Seed 11 · stalled · 51 actions","Seed 12 · stalled · 77 actions","Seed 13 · finished · 146 actions","Seed 14 · stalled · 71 actions"]}. Stored runs {"batch":{"id":"4766454d-fb3f-4460-ab03-f27efb26ee19","seeds":[11,12,13,14]},"runs":[{"seed":11,"status":"stalled","message":"No legal candidate is available within this policy and destination search. No victory awarded.","steps":52},{"seed":12,"status":"stalled","message":"No legal candidate is available within this policy and destination search. No victory awarded.","steps":78},{"seed":13,"status":"finished","message":"No higher-priority useful legal action remains; end the activation. Authored priority 0.","steps":147},{"seed":14,"status":"stalled","message":"No legal candidate is available within this policy and destination search. No victory awarded.","steps":72}]}.

Action error: None

[before screenshot](M22-11-0010-before.png)

[after screenshot](M22-11-0010-after.png)

[Accessible browser state](M22-11-0010-state.yml)

### M22-12 — D12 retest: experiment Variant value — PASSED

Precondition: A live automated battle (the Summed roll-over reference battle with automation).

D12 FIXED. The experiment "Variant value" no longer rewrites partial or invalid input: invalid entries are refused with "Variant value must be a finite number." and nothing is stored, valid values save exactly as typed (2.5), and a rule-invalid value (-1) is kept as typed and refused with a stated reason. Not covered by this retest: the same Number(e.target.value) pattern still exists in the automation, batch, inspector, display and replay number fields (only ExperimentPanel was changed in 6c5c475). Carried forward: one stored experiment "QA D12 decimal" (rule damage → 2.5).

- 1. **PASSED** Saving with "1e999", "-" or an empty Variant value is refused with a message each time, and nothing is stored
  - Observed: Three refusals, one interaction each, on the automated Summed roll-over reference battle. "1e999" typed key by key left the field "" (the number input rejects the overflowing entry; keystroke trail 1→"1", e→"", 9→"1e9", 9→"1e99", 9→"") and Save gave "Variant value must be a finite number." with nothing stored. "-" left the field "" and was refused the same way. An empty field was refused the same way. The IndexedDB experiments store stayed empty across all three (0 entries). At 7abdfb7 each transiently invalid entry became "0" and typing continued after it, so "1e999" silently saved 999. (interaction 5)
- 2. **PASSED** "2.5" and "-1" store exactly what was typed, or are refused by a stated rule
  - Observed: "2.5" was kept exactly as typed and saved: "Both frozen versions saved. Run each version, then compare.", stored as {name: "QA D12 decimal", kind: "rule", value: 2.5}. "-1" was also kept exactly as typed ("-" left the field empty, then "1" produced "-1" — at 7abdfb7 this sequence produced "0" then "01" and saved 1) and was refused by a stated rule: "Invalid battle mechanics or damage rules." (negative damage), with nothing stored. (interaction 5)

#### Interaction 1: Create an experiment: name "QA D12 non-finite", type "1e999" into Variant value key by key, then press "Save controlled experiment"

Expected: refused with a message; nothing stored

Observed: "QA D12 non-finite" — keystrokes ["(cleared)=\"\"","1=\"1\"","e=\"\"","9=\"1e9\"","9=\"1e99\"","9=\"\""]; field before save ""; Save pressed; messages ["Variant value must be a finite number. Queue finished. Review each outcome below."]; stored entries with this name []; total experiments 0.

Action error: None

[before screenshot](M22-12-0001-before.png)

[after screenshot](M22-12-0001-after.png)

[Accessible browser state](M22-12-0001-state.yml)

#### Interaction 2: Create an experiment: name "QA D12 dash", type "-" into Variant value key by key, then press "Save controlled experiment"

Expected: refused with a message; nothing stored

Observed: "QA D12 dash" — keystrokes ["(cleared)=\"\"","-=\"\""]; field before save ""; Save pressed; messages ["Variant value must be a finite number. Queue finished. Review each outcome below."]; stored entries with this name []; total experiments 0.

Action error: None

[before screenshot](M22-12-0002-before.png)

[after screenshot](M22-12-0002-after.png)

[Accessible browser state](M22-12-0002-state.yml)

#### Interaction 3: Create an experiment: name "QA D12 empty", type nothing (empty field) into Variant value key by key, then press "Save controlled experiment"

Expected: refused with a message; nothing stored

Observed: "QA D12 empty" — keystrokes ["(cleared)=\"\""]; field before save ""; Save pressed; messages ["Variant value must be a finite number. Queue finished. Review each outcome below."]; stored entries with this name []; total experiments 0.

Action error: None

[before screenshot](M22-12-0003-before.png)

[after screenshot](M22-12-0003-after.png)

[Accessible browser state](M22-12-0003-state.yml)

#### Interaction 4: Create an experiment: name "QA D12 decimal", type "2.5" into Variant value key by key, then press "Save controlled experiment"

Expected: stored exactly as typed, or refused by a stated rule

Observed: "QA D12 decimal" — keystrokes ["(cleared)=\"\"","2=\"2\"",".=\"2\"","5=\"2.5\""]; field before save "2.5"; Save pressed; messages ["Both frozen versions saved. Run each version, then compare. Queue finished. Review each outcome below."]; stored entries with this name [{"name":"QA D12 decimal","kind":"rule","value":2.5}]; total experiments 1.

Action error: None

[before screenshot](M22-12-0004-before.png)

[after screenshot](M22-12-0004-after.png)

[Accessible browser state](M22-12-0004-state.yml)

#### Interaction 5: Create an experiment: name "QA D12 negative", type "-1" into Variant value key by key, then press "Save controlled experiment"

Expected: stored exactly as typed, or refused by a stated rule

Observed: "QA D12 negative" — keystrokes ["(cleared)=\"\"","-=\"\"","1=\"-1\""]; field before save "-1"; Save pressed; messages ["Invalid battle mechanics or damage rules. Queue finished. Review each outcome below."]; stored entries with this name []; total experiments 1.

Action error: None

[before screenshot](M22-12-0005-before.png)

[after screenshot](M22-12-0005-after.png)

[Accessible browser state](M22-12-0005-state.yml)

### M22-13 — D13 retest: heatmap trace seeking — BLOCKED

Precondition: A saved damage 1 → 2 experiment on the automated Summed roll-over reference battle, with both versions run (12 matched seeds, built in this mission).

Operator harness error at interaction 2 (page.evaluate called with two arguments in the run-polling helper), which makes the mission unpassable. Interaction 1 (recorded setup) saved the experiment "QA Retest D13" — Battle rule damage 1 → 2, seeds 1–12, "3 matched seeds"-style summary recorded. Re-run as M22-13A, continuing from the baseline run that is already in flight.

- 1. **NOT RUN** A trace button labelled "action N" (N > 0) opens the replay at "Action N / total"
  - Observed: Not assessed.

#### Interaction 1: Recorded setup: in "Controlled experiments" > "Create an experiment" save "QA Retest D13" — Battle rule, field damage, Variant value 2, seeds 1–12

Expected: A damage 1 → 2 experiment with 12 matched seeds is saved

Observed: Fields ["set","set","chosen Battle rule","chosen damage","set"]; Save pressed; experiment state {"saved":"QA Retest D13","summary":"rule change: 1 → 2 · 12 matched seeds","buttons":{"Run baseline":"enabled","Run variant":"enabled","Stop runs":"disabled","Compare saved results":"enabled","Export reproducible experiment":"enabled"},"status":"Both frozen versions saved. Run each version, then compare. Queue finished. Review each outcome below."}.

Action error: None

[before screenshot](M22-13-0001-before.png)

[after screenshot](M22-13-0001-after.png)

[Accessible browser state](M22-13-0001-state.yml)

#### Interaction 2: Press "Run baseline" and wait for all 12 baseline runs to reach a terminal state (up to 7 minutes)

Expected: The baseline side completes

Observed: Harness error, not an application fault: the operator's IndexedDB polling helper called page.evaluate with two arguments ("Too many arguments. If you need to pass more than 1 argument to the function wrap them in an object."), so interaction 2 errored after "Run baseline" had already been pressed. The baseline runs continue in the background; the experiment "QA Retest D13" (damage 1 → 2, seeds 1–12) is saved.

Action error: Error: Too many arguments. If you need to pass more than 1 argument to the function wrap them in an object.

[before screenshot](M22-13-0002-before.png)

[after screenshot](M22-13-0002-after.png)

[Accessible browser state](M22-13-0002-state.yml)

### M22-14 — D14 retest: experiment export and import size — PASSED

Precondition: M22-13's 12-seed experiment.

D14 FIXED. The reproducible experiment now exports as compact JSON (26.29 MB for 12 seeds) and imports successfully on a second local origin, and a batch export imports there too. Observations for Ross (not D14 criteria): (1) re-importing an archive that is already stored reports "Simulation storage failed; last committed checkpoint retained." rather than the duplicate-identity refusal PHASE3-QUICKSTART describes; (2) after importing an experiment archive the "Saved experiment" select stayed empty until the page was reloaded. Carried forward: second-origin tab closed; the main tab still holds the automated Summed roll-over battle and experiment "QA Retest D13".

- 1. **PASSED** "Export reproducible experiment" for the 12-seed experiment downloads a file of at most 50 MB
  - Observed: "Export reproducible experiment" for "QA Retest D13" (12 seeds, both sides run, 3 completed pairs) downloaded 1789856302765-experiment-archive.json at 26,288,752 bytes = 26.29 MB, well under the 50 MB import limit (interaction 2). At 7abdfb7 the equivalent 12-seed export was 68.2 MB because it was pretty-printed while the limit was checked on compact JSON; runStorage.ts now returns JSON.stringify(result) for exportExperiment and JSON.stringify(archive) for exportBatch. (interaction 7)
- 2. **PASSED** Importing that file on a second local origin (`http://localhost:5231`) succeeds
  - Observed: On a second local origin (http://localhost:5231, IndexedDB empty at the start: 0 batches, 0 experiments), "Import simulation archive" with that 26.29 MB file reported "Archive imported. Choose the saved batch or reopen experiments." and stored the experiment plus its two batches (interaction 4; later listing shows experiment "QA Retest D13" and batches "QA Retest D13 · baseline" and "· variant", 12 seeds each). At 7abdfb7 the import was refused with "Archive exceeds 50 MB." and nothing was stored. (interaction 7)
- 3. **PASSED** A batch export imports on the second origin as well
  - Observed: "Export batch records" produced 1789856308157-simulation-4766454d-….json at 5.59 MB (schema nexus.simulation_archive v2, batch "QA Retest D11", interaction 3). Importing it on the second origin reported "Archive imported. Choose the saved batch or reopen experiments." (interaction 5) and the batch is stored there: the later listing shows batch 4766454d "QA Retest D11" with seeds [11,12,13,14] and the Saved batch select offers "QA Retest D11 · 4 runs" (interaction 7). Disclosed: the counts read immediately after interaction 5 still showed 2 batches because the write had not settled; the verification interaction re-read them. (interaction 7)

#### Interaction 1: Close the Battle replay and Experiment results dialogs

Expected: The Controlled experiments panel is reachable again

Observed: Closed replay closed via icon, results closed via icon; dialogs now [].

Action error: None

[before screenshot](M22-14-0001-before.png)

[after screenshot](M22-14-0001-after.png)

[Accessible browser state](M22-14-0001-state.yml)

#### Interaction 2: Press "Export reproducible experiment" for "QA Retest D13" (12 seeds, both sides run) and read the downloaded file size

Expected: The exported archive is at most 50 MB

Observed: Export pressed; new download(s) [{"f":"1789856302765-experiment-archive.json","mb":26.29,"bytes":26288752}]; status "Comparison loaded from saved records. Queue finished. Review each outcome below.".

Action error: None

[before screenshot](M22-14-0002-before.png)

[after screenshot](M22-14-0002-after.png)

[Accessible browser state](M22-14-0002-state.yml)

#### Interaction 3: Press "Export batch records" for the selected batch and read the downloaded file size

Expected: A batch export is produced for the second-origin import check

Observed: Export batch records pressed; new download(s) [{"f":"1789856308157-simulation-4766454d-fb3f-4460-ab03-f27efb26ee19.json","mb":5.59,"bytes":5587368}].

Action error: None

[before screenshot](M22-14-0003-before.png)

[after screenshot](M22-14-0003-after.png)

[Accessible browser state](M22-14-0003-state.yml)

#### Interaction 4: Open a tab on http://localhost:5231 (a separate local origin), open Battle panel > Simulation batches, and import the exported reproducible experiment (26.29 MB) with "Import simulation archive"

Expected: The archive imports successfully on the second origin

Observed: Second origin before import {"batches":0,"experiments":0}; experiment import {"input":1,"msg":"Archive imported. Choose the saved batch or reopen experiments."}; after {"batches":2,"experiments":1}; Saved experiment options ["Choose experiment"].

Action error: None

[before screenshot](M22-14-0004-before.png)

[after screenshot](M22-14-0004-after.png)

[Accessible browser state](M22-14-0004-state.yml)

#### Interaction 5: On the same second-origin tab, import the exported batch records file (5.59 MB)

Expected: The batch archive also imports successfully

Observed: Batch import {"input":1,"msg":"Archive imported. Choose the saved batch or reopen experiments."}; stored after {"batches":2,"experiments":1}; Saved batch options ["Choose a batch","QA Retest D13 · baseline · 12 runs","QA Retest D13 · variant · 12 runs"].

Action error: None

[before screenshot](M22-14-0005-before.png)

[after screenshot](M22-14-0005-after.png)

[Accessible browser state](M22-14-0005-state.yml)

#### Interaction 6: Close the second-origin tab

Expected: Only the main test tab remains

Observed: Second-origin tab closed; open pages 1.

Action error: None

[before screenshot](M22-14-0006-before.png)

[after screenshot](M22-14-0006-after.png)

[Accessible browser state](M22-14-0006-state.yml)

#### Interaction 7: Re-open the second-origin tab and re-import the batch records file, reading the stored batches before and after

Expected: Records whether the batch archive really lands on the second origin

Observed: Batch file header {"schema":"nexus.simulation_archive","version":"2","name":"QA Retest D11","id":"4766454d-fb3f-4460-ab03-f27efb26ee19"}. Second origin before: {"batches":[{"id":"4766454d-fb3f-4460-ab03-f27efb26ee19","name":"QA Retest D11","seeds":[11,12,13,14]},{"id":"98338e9d-bf18-4591-a429-59919bf094a6","name":"QA Retest D13 · baseline","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]},{"id":"ee10031d-2853-4996-b239-6d1d43a29fd5","name":"QA Retest D13 · variant","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]}],"runs":28}. Import message "Simulation storage failed; last committed checkpoint retained."; after: {"batches":[{"id":"4766454d-fb3f-4460-ab03-f27efb26ee19","name":"QA Retest D11","seeds":[11,12,13,14]},{"id":"98338e9d-bf18-4591-a429-59919bf094a6","name":"QA Retest D13 · baseline","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]},{"id":"ee10031d-2853-4996-b239-6d1d43a29fd5","name":"QA Retest D13 · variant","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]}],"runs":28}; Saved batch options ["Choose a batch","QA Retest D13 · variant · 12 runs","QA Retest D13 · baseline · 12 runs","QA Retest D11 · 4 runs"]. After a reload: {"batches":[{"id":"4766454d-fb3f-4460-ab03-f27efb26ee19","name":"QA Retest D11","seeds":[11,12,13,14]},{"id":"98338e9d-bf18-4591-a429-59919bf094a6","name":"QA Retest D13 · baseline","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]},{"id":"ee10031d-2853-4996-b239-6d1d43a29fd5","name":"QA Retest D13 · variant","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]}],"runs":28}; batch options ["Choose a batch","QA Retest D13 · variant · 12 runs","QA Retest D13 · baseline · 12 runs","QA Retest D11 · 4 runs"]; experiment options ["Choose experiment","QA Retest D13"].

Action error: None

[before screenshot](M22-14-0007-before.png)

[after screenshot](M22-14-0007-after.png)

[Accessible browser state](M22-14-0007-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-19T22:18:58.372Z",
    "mission": "M22-14"
  },
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-19T22:20:05.210Z",
    "mission": "M22-14"
  },
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-19T22:20:12.687Z",
    "mission": "M22-14"
  }
]
```

Review: Three "THREE.Clock: This module has been deprecated" warnings from three.js, logged when the second-origin tab loaded the app and when it was reloaded — the known library deprecation, not application errors. No page errors or failed requests.

### M22-15 — D15 retest: WebGL fallback — PASSED

Precondition: A separate visible Chrome launched with `--disable-webgl --disable-webgl2 --disable-3d-apis` and a fresh profile.

D15 FIXED. Without WebGL the app now shows "The 3D workspace could not start" with a working "Reload workspace" button instead of a blank workspace, the rest of the UI stays usable, and a WebGL-capable browser is unaffected. The fault browser has been closed.

- 1. **PASSED** "The 3D workspace could not start" and "Reload workspace" appear
  - Observed: A separate Chrome launched with --disable-webgl --disable-webgl2 --disable-3d-apis (getContext("webgl") and ("webgl2") both false) opened http://127.0.0.1:5231/ and rendered the fallback: heading "The 3D workspace could not start", hint "Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser." and a "Reload workspace" button, with 0 canvas elements (screenshot M22-15-webgl-off.png). No console errors or page errors were logged — the boundary now detects the missing context before mounting the renderer (App.tsx componentDidMount probes webgl2/webgl). At 7abdfb7 the 3D area was blank black, the status bar said "Workspace ready…", no fallback appeared, and the console carried "THREE.WebGLRenderer: Error creating WebGL context." as an uncaught page error. (interaction 3)
- 2. **PASSED** The rest of the UI stays usable
  - Observed: "Reload workspace" was present exactly once and worked: pressing it reloaded the page, which (WebGL still disabled) showed the same fallback. The rest of the UI stayed usable in that browser — the rail opened "Board settings" (11 buttons, "Board name / New board · dimensions / Clear board …") and "Game library" (15 buttons, category counts) — screenshot M22-15-webgl-off-panels.png. (interaction 3)
- 3. **PASSED** With WebGL available (the main test browser), the board renders and no fallback is shown
  - Observed: Control in the main test browser, where WebGL is available: no fallback element, one canvas of 1365 × 788 with a live WebGL context, brand "LIVE BATTLE" — the board renders normally and the new detection does not trigger a false fallback. (interaction 3)

#### Interaction 1: Launch a separate Chrome with WebGL disabled (--disable-webgl --disable-webgl2 --disable-3d-apis), open http://127.0.0.1:5231/, confirm WebGL is unavailable, and read the workspace

Expected: The app shows "The 3D workspace could not start" with a "Reload workspace" button instead of a blank page

Observed: WebGL in the fault browser {"webgl":false,"webgl2":false}. Page {"error":"The 3D workspace could not start","hint":"Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser.","reload":["Reload workspace"],"brand":"BOARD EDITOR","rail":10,"canvases":0,"status":"No active battle.","bodyText":"NEXUS BOARD EDITOR Outpost / Sector 07 Select V Build B Place P Save board The 3D workspace could not start Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser. Relo"}. Console errors/warnings []. Screenshot M22-15-webgl-off.png.

Action error: None

[before screenshot](M22-15-0001-before.png)

[after screenshot](M22-15-0001-after.png)

[Accessible browser state](M22-15-0001-state.yml)

#### Interaction 2: In the WebGL-disabled browser press "Reload workspace", then open the Board and Library panels from the rail; close the fault browser

Expected: The control works and the rest of the UI stays usable

Observed: "Reload workspace" buttons 1; pressed true; after the reload {"error":"The 3D workspace could not start","reload":["Reload workspace"]}. Board panel {"label":"Board settings","buttons":11,"text":"Board settings Board name New board · dimensions Clear board Removes objects; keeps settin"}; Library panel {"label":"Game library","buttons":15,"text":"Game library Search library Units 0 Teams 0 Equipment 0 Stats 0 Factions 0 Stats 0 No stat"}. Console []. Screenshot M22-15-webgl-off-panels.png. Fault browser closed.

Action error: None

[before screenshot](M22-15-0002-before.png)

[after screenshot](M22-15-0002-after.png)

[Accessible browser state](M22-15-0002-state.yml)

#### Interaction 3: Control: in the main test browser (WebGL available) read the workspace for a fallback and a rendering canvas

Expected: The board renders normally and no fallback is shown

Observed: Main browser: {"fallback":null,"canvases":1,"canvasSize":"1365x788","webglContext":true,"brand":"LIVE BATTLE"}.

Action error: None

[before screenshot](M22-15-0003-before.png)

[after screenshot](M22-15-0003-after.png)

[Accessible browser state](M22-15-0003-state.yml)

### M22-01A — D1 retest: step-0.1 number precision (re-run of M22-01) — PASSED

Precondition: M22-01 blocked by an operator locator error. The Library gains a unit profile through "Add test content" (inside the "Test content" disclosure) in this mission.

D1 FIXED. Step-0.1 Base diameter stores and shows 1.4, 0.3, 0.7 and 2.3 exactly (all four produced IEEE noise at 7abdfb7), and off-step 1.25 still rounds to 1.3. Fixture: "Add test content" (6 profiles, 2 teams, 3 equipment). Carried forward: Alpha Scout base diameter 1.3.

- 1. **PASSED** Typing 1.4, 0.3, 0.7 and 2.3 into a step-0.1 field (Base diameter) and saving stores and displays each value exactly
  - Observed: Each on-step value was typed key by key into the step-0.1 Base diameter field of Edit Unit (Alpha Scout), committed with Tab and saved; the dialog was then reopened. 1.4 → field "1.4", stored 1.4, reopened "1.4" (screenshot M22-01A-0006-after.png shows "1.4 in"); 0.3 → "0.3", stored 0.3, reopened "0.3"; 0.7 → "0.7", 0.7, "0.7"; 2.3 → "2.3", 2.3, "2.3". No floating-point noise in the field, in storage (IndexedDB nexus.content.v1 profile baseDiameter) or on reopen. At 7abdfb7 the same 1.4 gave 1.4000000000000001. (interaction 15)
- 2. **PASSED** An off-step 1.25 still rounds to 1.3
  - Observed: Typing the off-step 1.25 committed as "1.3" on Tab, stored 1.3 and reopened as "1.3", so step rounding still applies (interactions 13–14). (interaction 15)

#### Interaction 1: In the Game library panel, open the "Test content" disclosure

Expected: The disclosure opens and shows "Add test content"

Observed: "Test content" opened; "Add test content" visible true, enabled true.

Action error: None

[before screenshot](M22-01A-0001-before.png)

[after screenshot](M22-01A-0001-after.png)

[Accessible browser state](M22-01A-0001-state.yml)

#### Interaction 2: Press "Add test content"

Expected: The library gains example stats, factions, units, equipment and teams

Observed: Library after Add test content: {"stats":3,"factions":2,"profiles":6,"teams":2,"equipment":3}; profiles [{"name":"Alpha Leader","shape":"circle","d":1},{"name":"Alpha Trooper","shape":"circle","d":1},{"name":"Alpha Scout","shape":"circle","d":1},{"name":"Bravo Leader","shape":"circle","d":1},{"name":"Bravo Trooper","shape":"circle","d":1},{"name":"Bravo Scout","shape":"circle","d":1}]; panel status ["Test content ready: Team Alpha, Team Bravo, library entries, checks and board objects."].

Action error: None

[before screenshot](M22-01A-0002-before.png)

[after screenshot](M22-01A-0002-after.png)

[Accessible browser state](M22-01A-0002-state.yml)

#### Interaction 3: Select the Units library category

Expected: The Units list shows the six example profiles

Observed: Units pressed true; rows ["Alpha Leader","Alpha Trooper","Alpha Scout","Bravo Leader","Bravo Trooper","Bravo Scout"].

Action error: None

[before screenshot](M22-01A-0003-before.png)

[after screenshot](M22-01A-0003-after.png)

[Accessible browser state](M22-01A-0003-state.yml)

#### Interaction 4: Press "Edit Alpha Scout"

Expected: The Edit Unit dialog opens

Observed: Dialog "Edit Unit" opened. Token appearance disclosure 1, Base shape select 1, Base diameter input 1, footer buttons ["Save","Close"].

Action error: None

[before screenshot](M22-01A-0004-before.png)

[after screenshot](M22-01A-0004-after.png)

[Accessible browser state](M22-01A-0004-state.yml)

#### Interaction 5: Token appearance > Base diameter: select the field, type "1.4" key by key, press Tab, then press Save

Expected: The field commits and Save stores the value

Observed: Typed "1.4". After Tab the field read "1.4". Save closed the dialog (open dialogs 0); stored baseDiameter = 1.4.

Action error: None

[before screenshot](M22-01A-0005-before.png)

[after screenshot](M22-01A-0005-after.png)

[Accessible browser state](M22-01A-0005-state.yml)

#### Interaction 6: Press "Edit Alpha Scout" and read Token appearance > Base diameter

Expected: The field shows the saved value

Observed: Reopened Edit Unit: Base diameter reads "1.4" (stored 1.4).

Action error: None

[before screenshot](M22-01A-0006-before.png)

[after screenshot](M22-01A-0006-after.png)

[Accessible browser state](M22-01A-0006-state.yml)

#### Interaction 7: Token appearance > Base diameter: select the field, type "0.3" key by key, press Tab, then press Save

Expected: The field commits and Save stores the value

Observed: Typed "0.3". After Tab the field read "0.3". Save closed the dialog (open dialogs 0); stored baseDiameter = 0.3.

Action error: None

[before screenshot](M22-01A-0007-before.png)

[after screenshot](M22-01A-0007-after.png)

[Accessible browser state](M22-01A-0007-state.yml)

#### Interaction 8: Press "Edit Alpha Scout" and read Token appearance > Base diameter

Expected: The field shows the saved value

Observed: Reopened Edit Unit: Base diameter reads "0.3" (stored 0.3).

Action error: None

[before screenshot](M22-01A-0008-before.png)

[after screenshot](M22-01A-0008-after.png)

[Accessible browser state](M22-01A-0008-state.yml)

#### Interaction 9: Token appearance > Base diameter: select the field, type "0.7" key by key, press Tab, then press Save

Expected: The field commits and Save stores the value

Observed: Typed "0.7". After Tab the field read "0.7". Save closed the dialog (open dialogs 0); stored baseDiameter = 0.7.

Action error: None

[before screenshot](M22-01A-0009-before.png)

[after screenshot](M22-01A-0009-after.png)

[Accessible browser state](M22-01A-0009-state.yml)

#### Interaction 10: Press "Edit Alpha Scout" and read Token appearance > Base diameter

Expected: The field shows the saved value

Observed: Reopened Edit Unit: Base diameter reads "0.7" (stored 0.7).

Action error: None

[before screenshot](M22-01A-0010-before.png)

[after screenshot](M22-01A-0010-after.png)

[Accessible browser state](M22-01A-0010-state.yml)

#### Interaction 11: Token appearance > Base diameter: select the field, type "2.3" key by key, press Tab, then press Save

Expected: The field commits and Save stores the value

Observed: Typed "2.3". After Tab the field read "2.3". Save closed the dialog (open dialogs 0); stored baseDiameter = 2.3.

Action error: None

[before screenshot](M22-01A-0011-before.png)

[after screenshot](M22-01A-0011-after.png)

[Accessible browser state](M22-01A-0011-state.yml)

#### Interaction 12: Press "Edit Alpha Scout" and read Token appearance > Base diameter

Expected: The field shows the saved value

Observed: Reopened Edit Unit: Base diameter reads "2.3" (stored 2.3).

Action error: None

[before screenshot](M22-01A-0012-before.png)

[after screenshot](M22-01A-0012-after.png)

[Accessible browser state](M22-01A-0012-state.yml)

#### Interaction 13: Token appearance > Base diameter: select the field, type "1.25" key by key, press Tab, then press Save

Expected: The field commits and Save stores the value

Observed: Typed "1.25". After Tab the field read "1.3". Save closed the dialog (open dialogs 0); stored baseDiameter = 1.3.

Action error: None

[before screenshot](M22-01A-0013-before.png)

[after screenshot](M22-01A-0013-after.png)

[Accessible browser state](M22-01A-0013-state.yml)

#### Interaction 14: Press "Edit Alpha Scout" and read Token appearance > Base diameter

Expected: The field shows the saved value

Observed: Reopened Edit Unit: Base diameter reads "1.3" (stored 1.3).

Action error: None

[before screenshot](M22-01A-0014-before.png)

[after screenshot](M22-01A-0014-after.png)

[Accessible browser state](M22-01A-0014-state.yml)

#### Interaction 15: Close the Edit Unit dialog without changes

Expected: The dialog closes and nothing is saved

Observed: Closed without saving: open dialogs 0. Alpha Scout keeps base diameter 1.3 (carried forward).

Action error: None

[before screenshot](M22-01A-0015-before.png)

[after screenshot](M22-01A-0015-after.png)

[Accessible browser state](M22-01A-0015-state.yml)

### M22-05A — D5 retest: deployment versus Start battle (re-run of M22-05) — FAILED

Precondition: M22-05 blocked by an operator locator error. Board editor with "Test Rivers / lakes" selected in Structures > On board; the water is moved into view through the inspector's "Dimensions & appearance" Position fields in this mission, then a new two-team setup is begun.

D5 PARTIALLY FIXED — retest criterion not met. The contradiction is resolved (readiness no longer says Ready for positions Start rejects; both readiness and the Start refusal name the unit instead of a JSON path), but water and wall-clearance positions are still accepted at placement ("CLICK TO DEPLOY") and then block Start, so checks 1–2 (refuse at placement with a unit-named reason, or start) fail as written. If Ross accepts readiness-time flagging instead of placement-time refusal, this can be cleared as a product decision. Carried forward: board "Test Rivers / lakes" moved to 31,23 (editor draft); LIVE BATTLE of setup "QA Retest D5" (Alpha Leader 26.5,19.5; Alpha Scout 28.5,19.5).

- 1. **FAILED** A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there
  - Observed: Criterion not met (partial fix). Alpha Leader hovered over the water at 31.5, 23.5 showed the ghost "Alpha Leader / CLICK TO DEPLOY" and the click placed it ("Unit placed.", interaction 4) — so the position is still ACCEPTED at placement — and the battle does NOT start with it there: Start battle was refused (interaction 14). What changed since 7abdfb7: Deployment readiness now lists "Alpha Leader: The model base overlaps blocked geometry." (readiness "2 to check", not Ready), and the Start refusal names the units ("Alpha Leader: The model base overlaps blocked geometry. Alpha Scout: …", screenshot M22-05A-0014-after.png) instead of "$.units[1].position". Source: placeUnit now refuses only positionErrors matching /inside|surface/ (deployment.ts:306), so the water error "overlaps blocked geometry" is not refused at placement; deploymentReadiness adds it per unit. (interaction 18)
- 2. **FAILED** A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts
  - Observed: Criterion not met (partial fix), same pattern. Alpha Scout (1.3 in base) at 28.5, 17.5 — 0.707 in from the Operations corner (28,17), inside radius 0.65 + 0.06 clearance but not overlapping — showed "Alpha Scout / CLICK TO DEPLOY" and was placed (interaction 7); readiness then listed "Alpha Scout: The model base overlaps blocked geometry." and Start refused naming it. Neither refused at placement nor startable. (interaction 18)
- 3. **PASSED** No setup that deployment reports as Ready is refused at Start battle
  - Observed: With the water and corner positions, deployment reported "Deployment readiness · 2 to check" (not Ready) and Start refused with the unit names. Control (interactions 15–18): moving Alpha Leader to 26.5, 19.5 and Alpha Scout to 28.5, 19.5 turned readiness to "Ready" with no items, and Start battle opened LIVE BATTLE. No setup reported as Ready was refused at Start — the Ready/Start contradiction of 7abdfb7 is gone. (interaction 18)

#### Interaction 1: Recorded setup: in the structure inspector for "Test Rivers / lakes", open "Dimensions & appearance"

Expected: Position X and Position Y become visible

Observed: Position X {"count":1,"visible":true,"enabled":true}, Position Y {"count":1,"visible":true,"enabled":true}.

Action error: None

[before screenshot](M22-05A-0001-before.png)

[after screenshot](M22-05A-0001-after.png)

[Accessible browser state](M22-05A-0001-state.yml)

#### Interaction 2: Recorded setup: type 31 into Position X and 23 into Position Y

Expected: The 2 × 2 water feature moves to 31,23

Observed: Set X set, Y set; water now ["Test Rivers / lakes@31,23 2x2"].

Action error: None

[before screenshot](M22-05A-0002-before.png)

[after screenshot](M22-05A-0002-after.png)

[Accessible browser state](M22-05A-0002-state.yml)

#### Interaction 3: Recorded setup: close the Structures panel, open the Battle panel, keep Team Alpha + Team Bravo selected, name the battle "QA Retest D5" and press Begin setup

Expected: A new 8-unit setup opens on the edited board

Observed: Name set; Begin setup pressed; {"brand":"BATTLE SETUP","nav":["Deploy · 0/8","Rules & play"],"readiness":"Deployment readiness · 1 to check","panelRight":572}.

Action error: None

[before screenshot](M22-05A-0003-before.png)

[after screenshot](M22-05A-0003-after.png)

[Accessible browser state](M22-05A-0003-state.yml)

#### Interaction 4: Roster entry 1: select it, press "Arm placement", hover board cell 31,23 (water (31.5, 23.5)), read the ghost, and click

Expected: The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

Observed: Entry 1 (water (31.5, 23.5)): select pressed, arm pressed; ghost at 31,23 "Alpha LeaderCLICK TO DEPLOY"; after click "Team Alpha / Alpha Leader · Placed · 31.5, 23.5″", Deploy · 1/8, status "Unit placed.", readiness "Deployment readiness · 2 to check".

Action error: None

[before screenshot](M22-05A-0004-before.png)

[after screenshot](M22-05A-0004-after.png)

[Accessible browser state](M22-05A-0004-state.yml)

#### Interaction 5: Roster entry 2: select it, press "Arm placement", hover board cell 22,19 (open ground), read the ghost, and click

Expected: The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

Observed: Entry 2 (open ground): select pressed, arm pressed; ghost at 22,19 "Alpha TrooperCLICK TO DEPLOY"; after click "Team Alpha / Alpha Trooper · Placed · 22.5, 19.5″", Deploy · 2/8, status "Unit placed.", readiness "Deployment readiness · 2 to check".

Action error: None

[before screenshot](M22-05A-0005-before.png)

[after screenshot](M22-05A-0005-after.png)

[Accessible browser state](M22-05A-0005-state.yml)

#### Interaction 6: Roster entry 3: select it, press "Arm placement", hover board cell 24,19 (open ground), read the ghost, and click

Expected: The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

Observed: Entry 3 (open ground): select pressed, arm pressed; ghost at 24,19 "Alpha TrooperCLICK TO DEPLOY"; after click "Team Alpha / Alpha Trooper · Placed · 24.5, 19.5″", Deploy · 3/8, status "Unit placed.", readiness "Deployment readiness · 2 to check".

Action error: None

[before screenshot](M22-05A-0006-before.png)

[after screenshot](M22-05A-0006-after.png)

[Accessible browser state](M22-05A-0006-state.yml)

#### Interaction 7: Roster entry 4: select it, press "Arm placement", hover board cell 28,17 (Operations building corner (base 1.3 in, 0.707 in from the corner)), read the ghost, and click

Expected: The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

Observed: Entry 4 (Operations building corner (base 1.3 in, 0.707 in from the corner)): select pressed, arm pressed; ghost at 28,17 "Alpha ScoutCLICK TO DEPLOY"; after click "Team Alpha / Alpha Scout · Placed · 28.5, 17.5″", Deploy · 4/8, status "Unit placed.", readiness "Deployment readiness · 3 to check".

Action error: None

[before screenshot](M22-05A-0007-before.png)

[after screenshot](M22-05A-0007-after.png)

[Accessible browser state](M22-05A-0007-state.yml)

#### Interaction 8: Roster entry 5: select it, press "Arm placement", hover board cell 22,21 (open ground), read the ghost, and click

Expected: The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

Observed: Entry 5 (open ground): select pressed, arm pressed; ghost at 22,21 "Bravo LeaderCLICK TO DEPLOY"; after click "Team Bravo / Bravo Leader · Placed · 22.5, 21.5″", Deploy · 5/8, status "Unit placed.", readiness "Deployment readiness · 3 to check".

Action error: None

[before screenshot](M22-05A-0008-before.png)

[after screenshot](M22-05A-0008-after.png)

[Accessible browser state](M22-05A-0008-state.yml)

#### Interaction 9: Roster entry 6: select it, press "Arm placement", hover board cell 24,21 (open ground), read the ghost, and click

Expected: The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

Observed: Entry 6 (open ground): select pressed, arm pressed; ghost at 24,21 "Bravo TrooperCLICK TO DEPLOY"; after click "Team Bravo / Bravo Trooper · Placed · 24.5, 21.5″", Deploy · 6/8, status "Unit placed.", readiness "Deployment readiness · 3 to check".

Action error: None

[before screenshot](M22-05A-0009-before.png)

[after screenshot](M22-05A-0009-after.png)

[Accessible browser state](M22-05A-0009-state.yml)

#### Interaction 10: Roster entry 7: select it, press "Arm placement", hover board cell 26,21 (open ground), read the ghost, and click

Expected: The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

Observed: Entry 7 (open ground): select pressed, arm pressed; ghost at 26,21 "Bravo TrooperCLICK TO DEPLOY"; after click "Team Bravo / Bravo Trooper · Placed · 26.5, 21.5″", Deploy · 7/8, status "Unit placed.", readiness "Deployment readiness · 3 to check".

Action error: None

[before screenshot](M22-05A-0010-before.png)

[after screenshot](M22-05A-0010-after.png)

[Accessible browser state](M22-05A-0010-state.yml)

#### Interaction 11: Roster entry 8: select it, press "Arm placement", hover board cell 28,21 (open ground), read the ghost, and click

Expected: The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason

Observed: Entry 8 (open ground): select pressed, arm pressed; ghost at 28,21 "Bravo ScoutCLICK TO DEPLOY"; after click "Team Bravo / Bravo Scout · Placed · 28.5, 21.5″", Deploy · 8/8, status "Unit placed.", readiness "Deployment readiness · 2 to check".

Action error: None

[before screenshot](M22-05A-0011-before.png)

[after screenshot](M22-05A-0011-after.png)

[Accessible browser state](M22-05A-0011-state.yml)

#### Interaction 12: Open "Deployment readiness" and read every item

Expected: Readiness lists any unit whose position the battle would refuse, by unit name

Observed: Readiness: "Deployment readiness · 2 to check"; items ["Alpha Leader: The model base overlaps blocked geometry.","Alpha Scout: The model base overlaps blocked geometry.","Coherency uses connected squad members within the configured distance. This is a setup check; turn and combat rules come later."]; nav Deploy · 8/8; roster ["Team Alpha / Alpha Leader · Placed · 31.5, 23.5″","Team Alpha / Alpha Trooper · Placed · 22.5, 19.5″","Team Alpha / Alpha Trooper · Placed · 24.5, 19.5″","Team Alpha / Alpha Scout · Placed · 28.5, 17.5″","Team Bravo / Bravo Leader · Placed · 22.5, 21.5″","Team Bravo / Bravo Trooper · Placed · 24.5, 21.5″","Team Bravo / Bravo Trooper · Placed · 26.5, 21.5″","Team Bravo / Bravo Scout · Placed · 28.5, 21.5″"].

Action error: None

[before screenshot](M22-05A-0012-before.png)

[after screenshot](M22-05A-0012-after.png)

[Accessible browser state](M22-05A-0012-state.yml)

#### Interaction 13: Open "Rules & play" with the setup at 8/8 but "2 to check"

Expected: The rules view shows Start battle

Observed: Rules view pressed. Start battle {"count":1,"visible":true,"enabled":true}, title null; messages ["All actions cost 1 AP.","Portable saves include the board, content, frozen system and scenario, dice and pending decisions. Local database saves support up to 50 MB and retain one previous copy.","Import a portable file using Import battle. Recovery opens the older copy without overwriting your saves.","Battle paused. Original editor board restored."].

Action error: None

[before screenshot](M22-05A-0013-before.png)

[after screenshot](M22-05A-0013-after.png)

[Accessible browser state](M22-05A-0013-state.yml)

#### Interaction 14: Press "Start battle" (or record that it is disabled)

Expected: Start either begins the battle or refuses with the named units

Observed: Start battle: pressed; after {"brand":"BATTLE SETUP","msgs":["Alpha Leader: The model base overlaps blocked geometry. Alpha Scout: The model base overlaps blocked geometry."],"status":"Unit placed."}.

Action error: None

[before screenshot](M22-05A-0014-before.png)

[after screenshot](M22-05A-0014-after.png)

[Accessible browser state](M22-05A-0014-state.yml)

#### Interaction 15: Control: open the Deploy view

Expected: The roster is shown

Observed: See captured browser state; assessment pending.

Action error: None

[before screenshot](M22-05A-0015-before.png)

[after screenshot](M22-05A-0015-after.png)

[Accessible browser state](M22-05A-0015-state.yml)

#### Interaction 16: Control: select Alpha Leader, press "Return to reserve", then "Arm placement" and click open ground at cell 26,19

Expected: Alpha Leader is redeployed on open ground

Observed: Alpha Leader: select pressed, return pressed, reselect pressed, arm pressed; ghost "Alpha LeaderCLICK TO DEPLOY"; now "Alpha Leader · Placed · 26.5, 19.5″"; readiness "Deployment readiness · 1 to check".

Action error: None

[before screenshot](M22-05A-0016-before.png)

[after screenshot](M22-05A-0016-after.png)

[Accessible browser state](M22-05A-0016-state.yml)

#### Interaction 17: Control: select Alpha Scout, press "Return to reserve", then "Arm placement" and click open ground at cell 28,19

Expected: Alpha Scout is redeployed on open ground

Observed: Alpha Scout: select pressed, return pressed, reselect pressed, arm pressed; ghost "Alpha ScoutCLICK TO DEPLOY"; now "Alpha Scout · Placed · 28.5, 19.5″"; readiness "Deployment readiness · Ready".

Action error: None

[before screenshot](M22-05A-0017-before.png)

[after screenshot](M22-05A-0017-after.png)

[Accessible browser state](M22-05A-0017-state.yml)

#### Interaction 18: Control: open "Rules & play" and press "Start battle" with readiness now Ready

Expected: LIVE BATTLE starts

Observed: Readiness before Start: "Deployment readiness · Ready" []. Start pressed; after: brand "LIVE BATTLE".

Action error: None

[before screenshot](M22-05A-0018-before.png)

[after screenshot](M22-05A-0018-after.png)

[Accessible browser state](M22-05A-0018-state.yml)

### M22-13A — D13 retest: heatmap trace seeking (re-run of M22-13) — PASSED

Precondition: M22-13 blocked by an operator script bug. The experiment "QA Retest D13" (Battle rule damage 1 → 2, seeds 1–12) is already saved on the automated Summed roll-over reference battle and its baseline run was started; this mission waits for the baseline, runs the variant, compares and traces.

D13 FIXED: a heatmap trace button labelled "action N" now opens the replay seeked to that action (action 75 of 84), as PHASE3-QUICKSTART line 37 describes. Carried forward: experiment "QA Retest D13" with both sides run (3 completed pairs) — the precondition for M22-14; the Experiment results and Battle replay dialogs are open.

- 1. **PASSED** A trace button labelled "action N" (N > 0) opens the replay at "Action N / total"
  - Observed: Experiment "QA Retest D13" (Battle rule damage 1 → 2, seeds 1–12) on the automated Summed roll-over reference battle: baseline finished in 117 s (5 finished, 7 stalled), variant in 102 s (3 finished, 9 stalled); "Compare saved results" reported "3 completed pairs · 9 excluded pairs". In the heatmap's "Trace activity to recorded runs", cell 9:9 was opened and the trace button "Run 98338e9d-…:1 · action 75 · height 0" pressed (interaction 6): the Battle replay dialog opened at "Action 75 / 84" — slider value 75, max 84, "Round 1 · playing · Scores Cyan: 0, Amber: 0", event "move · Cyan" (screenshot M22-13A-0006-after.png). At 7abdfb7 the same kind of button opened the replay at "Action 0 / 84". Disclosed: the first attempt to press a trace button (interaction 5) reported "hidden" because the cell disclosure was still closed; nothing was clicked, and the cell was opened before the successful press. Unchanged product-decision observation: trace buttons label runs by raw id. (interaction 6)

#### Interaction 1: Recorded setup: wait for the baseline runs started in the blocked attempt to reach a terminal state (up to 7 minutes)

Expected: All 12 baseline runs finish or stall

Observed: Baseline after 117 s: 1:stalled 2:finished 3:stalled 4:finished 5:stalled 6:finished 7:finished 8:stalled 9:stalled 10:finished 11:stalled 12:stalled; experiment state {"saved":"QA Retest D13","summary":"rule change: 1 → 2 · 12 matched seeds","buttons":{"Run baseline":"enabled","Run variant":"enabled","Stop runs":"disabled","Compare saved results":"enabled","Export reproducible experiment":"enabled"},"status":"Both frozen versions saved. Run each version, then compare. Queue finished. Review each outcome below."}.

Action error: None

[before screenshot](M22-13A-0001-before.png)

[after screenshot](M22-13A-0001-after.png)

[Accessible browser state](M22-13A-0001-state.yml)

#### Interaction 2: Press "Run variant" and wait for all 12 variant runs to reach a terminal state (up to 7 minutes)

Expected: The variant side completes

Observed: Run variant pressed; finished in 102 s; runs 1:stalled 2:finished 3:stalled 4:finished 5:stalled 6:stalled 7:stalled 8:stalled 9:stalled 10:finished 11:stalled 12:stalled; state {"saved":"QA Retest D13","summary":"rule change: 1 → 2 · 12 matched seeds","buttons":{"Run baseline":"enabled","Run variant":"enabled","Stop runs":"disabled","Compare saved results":"enabled","Export reproducible experiment":"enabled"},"status":"Both frozen versions saved. Run each version, then compare. Queue finished. Review each outcome below."}.

Action error: None

[before screenshot](M22-13A-0002-before.png)

[after screenshot](M22-13A-0002-after.png)

[Accessible browser state](M22-13A-0002-state.yml)

#### Interaction 3: Press "Compare saved results" and read the results dialog

Expected: The dialog shows completed and excluded pairs and the heatmap controls

Observed: Compare pressed: null.

Action error: None

[before screenshot](M22-13A-0003-before.png)

[after screenshot](M22-13A-0003-after.png)

[Accessible browser state](M22-13A-0003-state.yml)

#### Interaction 4: In the results dialog open "Trace activity to recorded runs" and expand the first cell

Expected: The cell lists trace buttons labelled "Run … · action N · height Z"

Observed: Trace section: {"open":true,"cells":[{"summary":"Cell 8:8: 3 events","open":false,"buttons":["Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 2 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:3 · action 2 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:9 · action 2 · height 0"]},{"summary":"Cell 8:10: 3 events","open":false,"buttons":["Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 4 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:3 · action 4 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:9 · action 4 · height 0"]},{"summary":"Cell 9:9: 3 events","open":false,"buttons":["Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 75 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:3 · action 69 · height 0","Run 98338e9d-bf18-4591-a429-59919bf094a6:9 · action 60 · height 0"]}]}.

Action error: None

[before screenshot](M22-13A-0004-before.png)

[after screenshot](M22-13A-0004-after.png)

[Accessible browser state](M22-13A-0004-state.yml)

#### Interaction 5: Press the trace button "Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 2 · height 0" (listed action 2)

Expected: The replay opens at action 2, not at 0

Observed: Pressed hidden; replay dialog: null (expected action 2).

Action error: None

[before screenshot](M22-13A-0005-before.png)

[after screenshot](M22-13A-0005-after.png)

[Accessible browser state](M22-13A-0005-state.yml)

#### Interaction 6: Open heatmap cell "Cell 9:9: 3 events" and press the trace button "Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 75 · height 0"

Expected: The replay opens at action 75, not at action 0

Observed: Cell opened true; button {"count":1,"visible":true}; press pressed; replay dialog {"actionLabel":"Action 75 / 84","value":"75","max":"84","status":"Round 1 · playing · Scores Cyan: 0, Amber: 0","h3":"move · Cyan"} (the button lists action 75).

Action error: None

[before screenshot](M22-13A-0006-before.png)

[after screenshot](M22-13A-0006-after.png)

[Accessible browser state](M22-13A-0006-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-19T22:16:29.585Z",
    "mission": "M22-13A"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js when the replay dialog mounted its board view — the known library deprecation, not an application error.

### M22-16 — Regression probe R1: editor notices in the status bar — FAILED

Precondition: Board editor, no battle active, on the retest board.

Regression R1 confirmed with wider scope than M22-04 showed: because App.tsx now renders battle.message whenever it is non-empty, the status bar in the board editor shows a stale battle line ("No active battle." before any battle, later "Initiative determined.", "Battle paused…"), and EVERY editor notice is masked — successful saves, successful builds, and refusals such as an overlapping build, which now give the user no feedback at all. Carried forward: board "QA Retest D10 after-reload edit" with 14 structures (control build undone), camera Top down, calibration refreshed.

- 1. **FAILED** A successful editor action (Save board) shows its notice in the status bar
  - Observed: 🔴 R1 confirmed and widened. In the board editor after the retest battles, the status bar shows the last battle message "Initiative determined." Pressing "Save board" (interaction 2) left it unchanged even though the save ran (the named save became "QA Retest D10 after-reload edit"), and no other element carried the notice (no role=alert; the only role=status is the same battle text). (interaction 7)
- 2. **FAILED** A refused editor action (an overlapping structure build) shows its reason in the status bar
  - Observed: A refused build gives no feedback at all. In Build mode, a right-drag from cell 22,10 to 24,12 over the "Operations" building was refused — the board stayed at 14 structures — and the status bar still read "Initiative determined." (interaction 5). At 7abdfb7 this refusal was reported as "Structures cannot overlap. Place them edge to edge to join." (M07-04A). (interaction 7)
- 3. **FAILED** The reason for a refused build is visible somewhere else in the UI if not in the status bar
  - Observed: The reason appears nowhere else: after the refused build there were no role=alert elements and the only role=status element was the stale battle message. Control (interactions 7–8): the same drag mechanism in free space (cell 30,4 → 32,6) DID build — "Building 04@30,4", 15 structures — so the refusal in check 2 was a genuine app refusal, and even that successful build's notice was masked (status bar unchanged). Undo restored 14 structures. (interaction 7)

#### Interaction 1: Recorded setup: leave the live battle with "Back to board editor" and read the status bar

Expected: The board editor is shown

Observed: Brand "BOARD EDITOR"; status bar {"text":"Initiative determined.","title":"Initiative determined."}; board {"name":"QA Retest D10 after-reload edit","size":"36x36","structures":14}.

Action error: None

[before screenshot](M22-16-0001-before.png)

[after screenshot](M22-16-0001-after.png)

[Accessible browser state](M22-16-0001-state.yml)

#### Interaction 2: Press "Save board" in the toolbar and read the status bar

Expected: The status bar shows the save notice ("Board saved in this browser…")

Observed: After Save board: status bar {"text":"Initiative determined.","title":"Initiative determined."}; named save now "QA Retest D10 after-reload edit" (so the save ran); other notices {"alerts":[],"statuses":["Initiative determined."],"toast":["Initiative determined."]}.

Action error: None

[before screenshot](M22-16-0002-before.png)

[after screenshot](M22-16-0002-after.png)

[Accessible browser state](M22-16-0002-state.yml)

#### Interaction 3: Set the camera to Top down so the board can be aimed at, then close the Camera panel

Expected: The CAMERA readout reads TOP

Observed: Readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".

Action error: None

[before screenshot](M22-16-0003-before.png)

[after screenshot](M22-16-0003-after.png)

[Accessible browser state](M22-16-0003-state.yml)

#### Interaction 4: Build mode: right-drag a footprint from board cell 22,10 to 24,12 over the "Operations" building (21–28 × 11–17) so the build is refused, then read the status bar

Expected: The refusal reason ("Structures cannot overlap…") is shown in the status bar

Observed: Build attempt over "Operations": board {"name":"QA Retest D10 after-reload edit","size":"36x36","structures":14} → {"name":"QA Retest D10 after-reload edit","size":"36x36","structures":14}; status bar {"text":"Initiative determined.","title":"Initiative determined."}; other notices {"alerts":[],"statuses":["Initiative determined."],"toast":["Initiative determined."]}.

Action error: None

[before screenshot](M22-16-0004-before.png)

[after screenshot](M22-16-0004-after.png)

[Accessible browser state](M22-16-0004-state.yml)

#### Interaction 5: Return to Select mode

Expected: The editor is back in Select mode

Observed: Mode badge "SELECT"; status bar {"text":"Initiative determined.","title":"Initiative determined."}.

Action error: None

[before screenshot](M22-16-0005-before.png)

[after screenshot](M22-16-0005-after.png)

[Accessible browser state](M22-16-0005-state.yml)

#### Interaction 6: Control: Build mode, right-drag a footprint in free space from board cell 30,4 to 32,6, then read the board and the status bar

Expected: A legal build succeeds, which proves the drag works; its notice should appear in the status bar

Observed: Legal build: board {"structures":14,"last":"Test Woods@1,1"} → {"structures":15,"last":"Building 04@30,4"}; status bar "Initiative determined.".

Action error: None

[before screenshot](M22-16-0006-before.png)

[after screenshot](M22-16-0006-after.png)

[Accessible browser state](M22-16-0006-state.yml)

#### Interaction 7: Press Undo to remove the control structure, then return to Select mode

Expected: The board returns to 14 structures

Observed: After Undo: board {"structures":14,"last":"Test Woods@1,1"}; status bar "Initiative determined.".

Action error: None

[before screenshot](M22-16-0007-before.png)

[after screenshot](M22-16-0007-after.png)

[Accessible browser state](M22-16-0007-state.yml)

### M22-17 — Board-safety probe: resuming a reference-battle setup replaces the editor board — FAILED

Precondition: Board editor with a distinctive board; a reference battle available.

Board-safety probe: "Resume current setup" on a reference-battle setup replaces the editor draft with that battle's board and writes no editor backup, so leaving the setup strips the user board from the draft (recoverable only if it was saved by name). Reproduced 3× during M22-09 and once here, with a clean control. Verified as PRE-EXISTING at 7abdfb7 by an out-of-session probe, so it is not a regression from the D1–D15 fixes and is not covered by D10, whose retest (M22-10) passes. Recommend a new defect for the builder. Carried forward: editor board "QA Retest D17 user board" (36 × 36, 14 structures) restored; setup "QA Retest D17 control" paused.

- 1. **FAILED** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  - Observed: 🔴 CONFIRMED (pre-existing, outside D1–D15). User board "QA Retest D17 user board" (36 × 36, 14 structures), also stored as the named save. Loading the Summed roll-over reference battle put the user board in the backup key and the 18 × 18 board in the draft; "Back to board editor" correctly restored it (the D10 path, interaction 2). Then "Resume current setup" — which resumes the REFERENCE battle's setup — loaded "Summed roll-over 18x18 s1" into the editor draft with backup = null, and "Back to board editor" left it there (interaction 3): the user board is gone from the draft with no backup, recoverable only from the named save ("Load browser save" restored it, interaction 4). NOT A REGRESSION: an out-of-session comparison probe against the 7abdfb7 build (preview on port 5232, fresh profile, same click path) reproduced it exactly — draft "Summed roll-over 18x18 s1", backup null after resuming and leaving — so the behaviour predates 6c5c475 and is the likely cause of the campaign's B16 / M17-01A board incident that D10 was thought to explain. (interaction 5)
- 2. **PASSED** Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged
  - Observed: Control (interaction 5): a setup begun from the editor board ("QA Retest D17 control", Team Alpha + Team Bravo) kept the editor board at "QA Retest D17 user board 36x36 s14" in the setup, after "Back to board editor", after "Resume current setup" and after leaving again, with no backup written. The board switch only happens when the resumed setup belongs to a battle that carries its own board. (interaction 5)

#### Interaction 1: Recorded setup: rename the editor board "QA Retest D17 user board" and press "Save board" so it can be recovered

Expected: A distinctive user board, also stored as the named save

Observed: Rename renamed; board {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}; named save "QA Retest D17 user board".

Action error: None

[before screenshot](M22-17-0001-before.png)

[after screenshot](M22-17-0001-after.png)

[Accessible browser state](M22-17-0001-state.yml)

#### Interaction 2: Load the Summed roll-over reference battle, then press "Back to board editor"

Expected: The user board is restored when leaving the battle (the D10 path)

Observed: Load pressed; during battle {"draft":"Summed roll-over 18x18 s1","backup":"QA Retest D17 user board 36x36","brand":"LIVE BATTLE"}; after leaving {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M22-17-0002-before.png)

[after screenshot](M22-17-0002-after.png)

[Accessible browser state](M22-17-0002-state.yml)

#### Interaction 3: Press "Resume current setup" (which resumes the reference battle's setup), read the editor draft and backup, then press "Back to board editor" and read them again

Expected: The editor still holds the user board, or a backup exists to restore it

Observed: Resume visible true; during the resumed setup {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BATTLE SETUP"}; after "Back to board editor" {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M22-17-0003-before.png)

[after screenshot](M22-17-0003-after.png)

[Accessible browser state](M22-17-0003-state.yml)

#### Interaction 4: Recovery: Board panel > "Board files" > "Load browser save" to bring the user board back

Expected: The named save restores the user board

Observed: Load browser save pressed: {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M22-17-0004-before.png)

[after screenshot](M22-17-0004-after.png)

[Accessible browser state](M22-17-0004-state.yml)

#### Interaction 5: Control: begin a setup from the editor board (Team Alpha + Team Bravo, name "QA Retest D17 control"), leave with "Back to board editor", "Resume current setup", then leave again; read the editor board each time

Expected: A setup begun from the editor board leaves the editor board unchanged

Observed: Control: in setup {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BATTLE SETUP"}; after leaving {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}; after resume {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BATTLE SETUP"}; after leaving again {"draft":"QA Retest D17 user board 36x36 s14","backup":null,"brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M22-17-0005-before.png)

[after screenshot](M22-17-0005-after.png)

[Accessible browser state](M22-17-0005-state.yml)
