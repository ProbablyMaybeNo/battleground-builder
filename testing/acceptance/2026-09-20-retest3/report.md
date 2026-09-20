# Visible browser acceptance

Source: 0895d336c60778e5aee8eddf0398b520ddfb360e · 

NOT RUN and IN PROGRESS are bookkeeping states, not test outcomes. Missing work never counts as a pass.

## B24 — Round-3 retest on 0895d33

### M24-01 — D3 retest: empty-ground click during setup — PASSED

Precondition: A two-team setup with at least two placed units, the Battle panel open, in **both** page states.

D3 FIXED on 0895d33, in both page states. combat.leave() now clears the runtime (runtime: null on both the success and error paths), so the CombatPanel auto-select guard no longer lapses after a battle has been run and left: empty-ground clicks during setup clear the selection, token clicks still select their unit, and live-battle selection is unchanged. Carried forward: setup "QA D3 A" active at 8/8, a battle has been run and left in this page session.

- 1. **PASSED** In a clean page session, clicking empty ground at three different cells clears the selection each time
  - Observed: State A — clean page session (reloaded; no battle run since load), setup "QA D3 A" with four placed units: clicking Alpha Leader's, Alpha Trooper's and Bravo Leader's tokens selected each unit, and the following empty-ground clicks at cells 32,8 / 31,26 / 30,14 each CLEARED the selection, which stayed null 800 ms later (interactions 3–5). (interaction 10)
- 2. **PASSED** After a battle has been started and left in the same page session, clicking empty ground still clears the selection each time
  - Observed: 🟢 The case that failed on 2a7714a now passes. State B — the same page session after a battle had been started and left: the four remaining units were deployed, Start battle ran, "Back to board editor" left the battle, and "Resume current setup" reopened the 8/8 setup with NO unit auto-selected. Clicking Bravo Scout, Alpha Trooper and Bravo Leader selected each in turn, and the empty-ground clicks at 32,8 / 31,26 / 30,14 each cleared the selection and it stayed clear (interactions 8–10). On 2a7714a all three re-selected Alpha Leader, because combat.leave() left runtime set; leave() now sets runtime: null. (interaction 10)
- 3. **PASSED** Clicking a token still selects that token's unit, and live-battle selection is unchanged
  - Observed: Token clicks select their own unit in both states (six token clicks in total), and live-battle selection is unchanged: after Start battle the Active unit was "Bravo Scout #8 / Team Bravo" and clicking Alpha Leader's token switched it to "Alpha Leader #1 / Team Alpha" (interaction 6). (interaction 10)

#### Interaction 1: State A (clean page session): reload the page, set the camera to Top down, then begin a setup "QA D3 A" with Team Alpha + Team Bravo and deploy four units

Expected: A setup with placed units in a session where no battle has been run

Observed: After reload: readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".

Action error: None

[before screenshot](M24-01-0001-before.png)

[after screenshot](M24-01-0001-after.png)

[Accessible browser state](M24-01-0001-state.yml)

#### Interaction 2: State A: open the Battle panel, begin setup "QA D3 A" and deploy four units at 22,19 / 24,19 / 22,21 / 24,21

Expected: Deploy · 4/8 with four tokens on the board

Observed: State A setup: begin pressed; {"brand":"BATTLE SETUP","selectedUnit":"Bravo Trooper","nav":"Deploy · 4/8","roster":["Alpha Leader · Placed · 22.5, 19.5″","Alpha Trooper · Placed · 24.5, 19.5″","Alpha Trooper · Reserve","Alpha Scout · Reserve"]}.

Action error: None

[before screenshot](M24-01-0002-before.png)

[after screenshot](M24-01-0002-after.png)

[Accessible browser state](M24-01-0002-state.yml)

#### Interaction 3: State A: click Alpha Leader's token, then click empty ground at cell 32,8 and wait

Expected: The selection clears and stays clear

Observed: State A — Alpha Leader token → "Alpha Leader"; empty 32,8 → null; after 800 ms null.

Action error: None

[before screenshot](M24-01-0003-before.png)

[after screenshot](M24-01-0003-after.png)

[Accessible browser state](M24-01-0003-state.yml)

#### Interaction 4: State A: click Alpha Trooper's token, then click empty ground at cell 31,26 and wait

Expected: The selection clears and stays clear

Observed: State A — Alpha Trooper token → "Alpha Trooper"; empty 31,26 → null; after 800 ms null.

Action error: None

[before screenshot](M24-01-0004-before.png)

[after screenshot](M24-01-0004-after.png)

[Accessible browser state](M24-01-0004-state.yml)

#### Interaction 5: State A: click Bravo Leader's token, then click empty ground at cell 30,14 and wait

Expected: The selection clears and stays clear

Observed: State A — Bravo Leader token → "Bravo Leader"; empty 30,14 → null; after 800 ms null.

Action error: None

[before screenshot](M24-01-0005-before.png)

[after screenshot](M24-01-0005-after.png)

[Accessible browser state](M24-01-0005-state.yml)

#### Interaction 6: State B: deploy the remaining four units, press "Start battle", and check the live selection — a unit is active, and clicking a different unit's token switches to it

Expected: A live battle runs and live selection behaves as before

Observed: Deployed "Deploy · 8/8"; Start pressed → {"brand":"LIVE BATTLE","selectedUnit":null,"activeUnit":"Bravo Scout #8 / Team Bravo"}; after clicking Alpha Leader's token in the live battle {"brand":"LIVE BATTLE","selectedUnit":null,"activeUnit":"Alpha Leader #1 / Team Alpha"}.

Action error: None

[before screenshot](M24-01-0006-before.png)

[after screenshot](M24-01-0006-after.png)

[Accessible browser state](M24-01-0006-state.yml)

#### Interaction 7: State B: press "Back to board editor" to leave the live battle, then reopen the Battle panel and press "Resume current setup"

Expected: The setup is active again in a session where a battle has been run and left

Observed: After leaving the battle: {"brand":"BOARD EDITOR","selectedUnit":null,"activeUnit":null,"nav":null}; after Resume current setup: {"brand":"BATTLE SETUP","selectedUnit":null,"activeUnit":null,"nav":"Deploy · 8/8"}.

Action error: None

[before screenshot](M24-01-0007-before.png)

[after screenshot](M24-01-0007-after.png)

[Accessible browser state](M24-01-0007-state.yml)

#### Interaction 8: State B (a battle has been run and left): click Bravo Scout's token, then click empty ground at cell 32,8 and wait

Expected: The selection clears and stays clear

Observed: State B — Bravo Scout token → "Bravo Scout"; empty 32,8 → null; after 800 ms null.

Action error: None

[before screenshot](M24-01-0008-before.png)

[after screenshot](M24-01-0008-after.png)

[Accessible browser state](M24-01-0008-state.yml)

#### Interaction 9: State B (a battle has been run and left): click Alpha Trooper's token, then click empty ground at cell 31,26 and wait

Expected: The selection clears and stays clear

Observed: State B — Alpha Trooper token → "Alpha Trooper"; empty 31,26 → null; after 800 ms null.

Action error: None

[before screenshot](M24-01-0009-before.png)

[after screenshot](M24-01-0009-after.png)

[Accessible browser state](M24-01-0009-state.yml)

#### Interaction 10: State B (a battle has been run and left): click Bravo Leader's token, then click empty ground at cell 30,14 and wait

Expected: The selection clears and stays clear

Observed: State B — Bravo Leader token → "Bravo Leader"; empty 30,14 → null; after 800 ms null.

Action error: None

[before screenshot](M24-01-0010-before.png)

[after screenshot](M24-01-0010-after.png)

[Accessible browser state](M24-01-0010-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T01:51:29.071Z",
    "mission": "M24-01"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.

### M24-02 — D4 retest: pause cue when leaving setup — PASSED

Precondition: A setup in progress with units placed.

D4 FIXED again on 0895d33, this time without reintroducing R1: leaving a battle setup shows "Battle paused. Resume to continue deployment." in the status bar, and Resume current setup restores the setup exactly. M24-03 confirms editor notices still work in the same build. Carried forward: setup "QA D3 A" active at 8/8.

- 1. **PASSED** After "Back to board editor" from a setup, a visible cue says the setup is paused and can be resumed
  - Observed: With the setup deployed 8/8, pressing "Back to board editor" showed "Battle paused. Resume to continue deployment." in the status bar (and in its title attribute), and the phrase appears in the page text (interaction 1). Reopening the Battle panel still showed that cue alongside the "Resume current setup" button (interaction 2). On 2a7714a this cue was absent — the status bar kept a stale editor notice. Fix: BattleExit now calls useEditor.notify(...) with the pause text when leaving an active setup, so the message travels through the editor notice channel that R1 restored. (interaction 2)
- 2. **PASSED** "Resume current setup" restores the setup exactly
  - Observed: "Resume current setup" returned "BATTLE SETUP", "Deploy · 8/8", status "Deployment resumed.", and a roster identical entry-for-entry to the one before leaving (all 8 units at 22.5–28.5 × 19.5 / 21.5). (interaction 2)

#### Interaction 1: Press "Back to board editor" while the setup is in progress (8/8 deployed) and read the status bar and the page text

Expected: A visible cue says the setup is paused and can be resumed

Observed: Before leaving: {"nav":["Deploy · 8/8","Rules & play"],"roster":["Alpha Leader · Placed · 22.5, 19.5″","Alpha Trooper · Placed · 24.5, 19.5″"]}. After "Back to board editor": brand "BOARD EDITOR", status bar "Battle paused. Resume to continue deployment." (title "Battle paused. Resume to continue deployment."), "Battle paused" anywhere in the page true.

Action error: None

[before screenshot](M24-02-0001-before.png)

[after screenshot](M24-02-0001-after.png)

[Accessible browser state](M24-02-0001-state.yml)

#### Interaction 2: Open the Battle panel and press "Resume current setup"

Expected: The setup returns exactly as it was left

Observed: Reopened panel: Resume current setup present true; status "Battle paused. Resume to continue deployment.". After Resume: brand "BATTLE SETUP", nav ["Deploy · 8/8","Rules & play"], status "Deployment resumed."; roster identical to before leaving: true.

Action error: None

[before screenshot](M24-02-0002-before.png)

[after screenshot](M24-02-0002-after.png)

[Accessible browser state](M24-02-0002-state.yml)

### M24-03 — R1 guard: editor notices in the status bar — PASSED

Precondition: Fresh profile, board editor.

R1 guard PASSED on 0895d33: editor notices remain visible (save, refused overlapping build, legal build, and after a battle has been run and left), and the core tier stays at 22/22. The new BattleExit editor notification did not reintroduce the masking. Carried forward: test content added; a battle has been started and left in this page session; camera Top down with calibration.

- 1. **PASSED** Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"
  - Observed: Fresh profile: the status bar read "Workspace ready. Open Board to start a blank sector."; "Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 2); a right-drag over the "Operations" building was refused with "Structures cannot overlap. Place them edge to edge to join." and the board stayed at 8 structures (interaction 4); the control right-drag in free space built "Building 04" and showed "Building 04 placed · 3 × 3″" before Undo restored 8 (interaction 5). R1 stays fixed after the D4 change. (interaction 8)
- 2. **PASSED** After a battle has run and been left, an editor action's notice is shown, not a stale battle line
  - Observed: After a battle had run: Start battle opened LIVE BATTLE, and "Back to board editor" showed the editor cue "Battle paused. Original editor board restored." (interaction 7); pressing "Save board" then showed "Board saved in this browser. Export JSON for a portable copy." (interaction 8) — an editor action's own notice, not a stale battle line. (interaction 8)
- 3. **PASSED** The QA core tier stays at 22/22, with BLD-002 and PER-001…PER-003 passing
  - Observed: The QA core tier was re-run on this commit: 22 missions, 22 PASS, 0 FAIL (testing/reports/RUN-0012.md, provenance commit 0895d33), including BLD-002 and PER-001…PER-003. Note: the runner reused the number RUN-0012 because this checkout does not contain the QA commit that held the previous RUN-0012 (2a7714a); both are preserved, see the retest report. (interaction 8)

#### Interaction 1: Open the production app at http://127.0.0.1:5231 in the fresh test profile and read the status bar

Expected: The editor loads with the sample board

Observed: Loaded "NEXUS — Skirmish Board Builder" (Chrome/153.0.0.0), brand "BOARD EDITOR"; localStorage keys []; status bar {"text":"Workspace ready. Open Board to start a blank sector.","title":"Workspace ready. Open Board to start a blank sector."}.

Action error: None

[before screenshot](M24-03-0001-before.png)

[after screenshot](M24-03-0001-after.png)

[Accessible browser state](M24-03-0001-state.yml)

#### Interaction 2: Press "Save board" in the toolbar and read the status bar

Expected: The status bar shows the editor notice for the save

Observed: After Save board: status bar {"text":"Board saved in this browser. Export JSON for a portable copy.","title":"Board saved in this browser. Export JSON for a portable copy."}; named save "Outpost / Sector 07"; notices {"alerts":[],"statuses":["Board saved in this browser. Export JSON for a portable copy."]}.

Action error: None

[before screenshot](M24-03-0002-before.png)

[after screenshot](M24-03-0002-after.png)

[Accessible browser state](M24-03-0002-state.yml)

#### Interaction 3: Open the Camera panel, choose "Top down", and close the panel

Expected: The CAMERA readout reads TOP so the board can be aimed at

Observed: Readouts "BOARD 36 × 36 INSTRUCTURES 08GRID 1 INSNAP ONCAMERA TOP".

Action error: None

[before screenshot](M24-03-0003-before.png)

[after screenshot](M24-03-0003-after.png)

[Accessible browser state](M24-03-0003-state.yml)

#### Interaction 4: Build mode: right-drag a footprint from board cell 22,12 to 24,14 over the "Operations" building (21–28 × 11–17) so the build is refused, then read the status bar

Expected: The refusal reason ("Structures cannot overlap…") is shown in the status bar

Observed: Refused build over "Operations": board {"name":"Outpost / Sector 07","size":"36x36","structures":8} → {"name":"Outpost / Sector 07","size":"36x36","structures":8}; status bar {"text":"Structures cannot overlap. Place them edge to edge to join.","title":"Structures cannot overlap. Place them edge to edge to join."}; notices {"alerts":[],"statuses":["Structures cannot overlap. Place them edge to edge to join."]}.

Action error: None

[before screenshot](M24-03-0004-before.png)

[after screenshot](M24-03-0004-after.png)

[Accessible browser state](M24-03-0004-state.yml)

#### Interaction 5: Control: right-drag a footprint in free space from board cell 30,4 to 32,6, read the status bar, then press Undo and return to Select mode

Expected: A legal build succeeds and shows its own notice; Undo removes it

Observed: Legal build: board {"name":"Outpost / Sector 07","size":"36x36","structures":9}; status bar {"text":"Building 04 placed · 3 × 3″","title":"Building 04 placed · 3 × 3″"}. After Undo {"name":"Outpost / Sector 07","size":"36x36","structures":8}.

Action error: None

[before screenshot](M24-03-0005-before.png)

[after screenshot](M24-03-0005-after.png)

[Accessible browser state](M24-03-0005-state.yml)

#### Interaction 6: Recorded setup: Library > Test content > "Add test content", then Battle panel > Begin setup "QA R1 guard" with Team Alpha + Team Bravo, and deploy all 8 units

Expected: An 8/8 setup ready to start

Observed: Add test content pressed; Begin setup pressed; deployed {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready"}.

Action error: None

[before screenshot](M24-03-0006-before.png)

[after screenshot](M24-03-0006-after.png)

[Accessible browser state](M24-03-0006-state.yml)

#### Interaction 7: Open "Rules & play", press "Start battle", then press "Back to board editor" to leave the live battle and read the status bar

Expected: Leaving the battle shows an editor cue

Observed: Start pressed (LIVE BATTLE); after leaving the battle: {"brand":"BOARD EDITOR","status":"Battle paused. Original editor board restored."}.

Action error: None

[before screenshot](M24-03-0007-before.png)

[after screenshot](M24-03-0007-after.png)

[Accessible browser state](M24-03-0007-state.yml)

#### Interaction 8: Press "Save board" and read the status bar

Expected: The editor notice for the save is shown, not a stale battle line

Observed: After Save board (following a battle): status bar "Board saved in this browser. Export JSON for a portable copy.".

Action error: None

[before screenshot](M24-03-0008-before.png)

[after screenshot](M24-03-0008-after.png)

[Accessible browser state](M24-03-0008-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T01:47:30.681Z",
    "mission": "M24-03"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at first load — the known library deprecation, not an application error.

### M24-04 — D16 retest: resuming a reference-battle setup and the editor board — BLOCKED

Precondition: A distinctive editor board; a reference battle available.

Operator harness error at interaction 1: the Board panel was clicked while a battle setup was still active, so the rail button was disabled. Re-run as M24-04A, which leaves the setup first.

- 1. **NOT RUN** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  - Observed: Not assessed.
- 2. **NOT RUN** Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged
  - Observed: Not assessed.

#### Interaction 1: Recorded setup: rename the editor board "QA D16 user board" and press "Save board" so it can be recovered

Expected: A distinctive user board, also stored as the named save

Observed: Harness error, not an application fault: the mission began while the "QA D3 A" battle setup was still active (resumed at the end of M24-02), and the editor rail is disabled during setup, so the first step's click on "Toggle Board panel" timed out on a disabled button. Nothing was changed.

Action error: TimeoutError: locator.click: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for getByRole('button', { name: 'Toggle Board panel', exact: true })[22m
[2m    - locator resolved to <button class="" disabled title="Board" aria-expanded="false" aria-label="Toggle Board panel" aria-controls="workspace-panel-board">…</button>[22m
[2m  - attempting click action[22m
[2m    2 × waiting for element to be visible, enabled and stable[22m
[2m      - element is not enabled[22m
[2m    - retrying click action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and stable[22m
[2m      - element is not enabled[22m
[2m    - retrying click action[22m
[2m      - waiting 100ms[22m
[2m    18 × waiting for element to be visible, enabled and stable[22m
[2m       - element is not enabled[22m
[2m     - retrying click action[22m
[2m       - waiting 500ms[22m


[before screenshot](M24-04-0001-before.png)

[after screenshot](M24-04-0001-after.png)

[Accessible browser state](M24-04-0001-state.yml)

### M24-05 — D10 guard: mid-battle reload and editor board — PASSED

Precondition: A distinctive editor board R; a reference battle available.

D10 guard PASSED on 0895d33: the mid-battle reload still restores the pre-battle editor board and clears the backup, edits made after a reload still survive, and the normal enter/leave path is still exact. The combat.ts changes for D3 (runtime cleared on leave) and D16 (protectEditorBoard) did not regress D10. Carried forward: editor board "QA D10 guard after-reload edit", no backup pending.

- 1. **PASSED** Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored
  - Observed: With the Summed roll-over reference battle live (draft = the 18 × 18 battle board, backup = "QA D10 guard edited"), a page reload opened the board editor showing "QA D10 guard edited" (36 × 36, 14 structures, 6 elements, 5 markers) — identical to the pre-battle board — with the backup cleared and the status bar reading "Board loaded" (interaction 5). No prompt was needed. (interaction 6)
- 2. **PASSED** After that, edit the board and do a battle round trip: the edit survives
  - Observed: After that reload, renaming the board "QA D10 guard after-reload edit", loading the reference battle and pressing "Back to board editor" returned exactly that edit (identical JSON), backup cleared (interaction 6). (interaction 6)
- 3. **PASSED** Without a reload, entering and leaving a battle restores R exactly
  - Observed: Normal path (no reload): loading the reference battle and leaving restored R = "QA D10 guard reference" key-for-key with the backup removed (interaction 3), and the later rename "QA D10 guard edited" survived a further battle round trip exactly (interaction 4). (interaction 6)

#### Interaction 1: Recorded setup: leave any active setup and reload the page so a pending backup is restored and cleared

Expected: A clean editor state

Observed: Clean state: {"draft":{"name":"QA D16 clean R","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.

Action error: None

[before screenshot](M24-05-0001-before.png)

[after screenshot](M24-05-0001-after.png)

[Accessible browser state](M24-05-0001-state.yml)

#### Interaction 2: Recorded setup: in the Board panel rename the editor board "QA D10 guard reference" and record it as R

Expected: A distinctive editor board R, with no editor backup pending

Observed: Rename renamed. R = {"draft":{"name":"QA D10 guard reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.

Action error: None

[before screenshot](M24-05-0002-before.png)

[after screenshot](M24-05-0002-after.png)

[Accessible browser state](M24-05-0002-state.yml)

#### Interaction 3: Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"

Expected: Leaving restores R exactly and removes the backup

Observed: Load pressed (LIVE BATTLE); during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 guard reference","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 guard reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to R: true.

Action error: None

[before screenshot](M24-05-0003-before.png)

[after screenshot](M24-05-0003-after.png)

[Accessible browser state](M24-05-0003-state.yml)

#### Interaction 4: Check 3b: rename the board "QA D10 guard edited"; load the reference battle; press "Back to board editor"

Expected: The edit survives the round trip

Observed: Rename renamed: {"draft":{"name":"QA D10 guard edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Round trip: leave pressed: {"draft":{"name":"QA D10 guard edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.

Action error: None

[before screenshot](M24-05-0004-before.png)

[after screenshot](M24-05-0004-after.png)

[Accessible browser state](M24-05-0004-state.yml)

#### Interaction 5: Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key

Expected: After the reload the editor shows the pre-battle board ("QA D10 guard edited"), or a prompt explaining it can be restored

Observed: Load pressed; during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 guard edited","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. After reload: {"draft":{"name":"QA D10 guard edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to the pre-battle board: true; prompts []; status bar "Board loaded".

Action error: None

[before screenshot](M24-05-0005-before.png)

[after screenshot](M24-05-0005-after.png)

[Accessible browser state](M24-05-0005-state.yml)

#### Interaction 6: Check 2: after the reload, rename the board "QA D10 guard after-reload edit"; load the reference battle; press "Back to board editor"

Expected: The after-reload edit survives the round trip (not replaced by a stale backup)

Observed: Rename renamed: {"draft":{"name":"QA D10 guard after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Load pressed; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 guard after-reload edit","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 guard after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.

Action error: None

[before screenshot](M24-05-0006-before.png)

[after screenshot](M24-05-0006-after.png)

[Accessible browser state](M24-05-0006-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T02:03:58.680Z",
    "mission": "M24-05"
  },
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T02:04:48.912Z",
    "mission": "M24-05"
  }
]
```

Review: Two warnings, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the two page reloads — the known library deprecation, not application errors.

### M24-04A — D16 retest: resuming a reference-battle setup and the editor board (re-run of M24-04) — BLOCKED

Precondition: M24-04 blocked by an operator error. This mission first leaves the active setup, then renames and saves a distinctive editor board and runs the reference-setup resume path with a control.

Blocked on its precondition: a stale editor backup from an earlier setup resume was already present, which contaminated the board-safety evidence (it caused a rename to be lost before the reference-setup path was even exercised). Re-run cleanly as M24-04B; the stale-backup behaviour itself is isolated in the new probe M24-06. The control part of this run did behave correctly: a setup begun from the editor board left the draft unchanged through begin, leave, resume and leave.

- 1. **NOT RUN** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  - Observed: Not assessed.
- 2. **NOT RUN** Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged
  - Observed: Not assessed.

#### Interaction 1: Recorded setup: press "Back to board editor" so the editor rail is enabled again

Expected: The board editor is active

Observed: Left the active setup: {"brand":"BOARD EDITOR","railEnabled":true}.

Action error: None

[before screenshot](M24-04A-0001-before.png)

[after screenshot](M24-04A-0001-after.png)

[Accessible browser state](M24-04A-0001-state.yml)

#### Interaction 2: Recorded setup: rename the editor board "QA D16 user board" and press "Save board" so it can be recovered

Expected: A distinctive user board, also stored as the named save

Observed: Rename renamed; board {"draft":"QA D16 user board 36x36 s14","backup":"Outpost / Sector 07 36x36","brand":"BOARD EDITOR"}; named save "QA D16 user board".

Action error: None

[before screenshot](M24-04A-0002-before.png)

[after screenshot](M24-04A-0002-after.png)

[Accessible browser state](M24-04A-0002-state.yml)

#### Interaction 3: Load the Summed roll-over reference battle, then press "Back to board editor"

Expected: The user board is restored when leaving the battle (the D10 path)

Observed: Load pressed; during battle {"draft":"Summed roll-over 18x18 s1","backup":"Outpost / Sector 07 36x36","brand":"LIVE BATTLE"}; after leaving {"draft":"Outpost / Sector 07 36x36 s14","backup":null,"brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M24-04A-0003-before.png)

[after screenshot](M24-04A-0003-after.png)

[Accessible browser state](M24-04A-0003-state.yml)

#### Interaction 4: Press "Resume current setup" (which resumes the reference battle's setup), read the editor draft and backup, then press "Back to board editor" and read them again

Expected: The editor still holds the user board, or a backup exists to restore it

Observed: Resume visible true; during the resumed setup {"draft":"Summed roll-over 18x18 s1","backup":"Outpost / Sector 07 36x36","brand":"BATTLE SETUP"}; after "Back to board editor" {"draft":"Summed roll-over 18x18 s1","backup":"Outpost / Sector 07 36x36","brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M24-04A-0004-before.png)

[after screenshot](M24-04A-0004-after.png)

[Accessible browser state](M24-04A-0004-state.yml)

#### Interaction 5: Recovery: Board panel > "Board files" > "Load browser save" to bring the user board back

Expected: The named save restores the user board

Observed: Load browser save pressed: {"draft":"QA D16 user board 36x36 s14","backup":"Outpost / Sector 07 36x36","brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M24-04A-0005-before.png)

[after screenshot](M24-04A-0005-after.png)

[Accessible browser state](M24-04A-0005-state.yml)

#### Interaction 6: Control: begin a setup from the editor board (Team Alpha + Team Bravo, name "QA D16 control"), leave with "Back to board editor", "Resume current setup", then leave again; read the editor board each time

Expected: A setup begun from the editor board leaves the editor board unchanged

Observed: Precondition violated, so this run cannot give a clean D16 verdict — but what it recorded matters. At mission start the editor backup key already held "Outpost / Sector 07 36x36", a STALE snapshot written by the earlier setup resume (BattlePanel now calls protectEditorBoard()) and never cleared when that setup was left. Consequences observed here: (1) renaming the board to "QA D16 user board" and saving it did not clear that stale backup; (2) loading the reference battle did not refresh it, because backupEditor() only writes when the key is absent; (3) "Back to board editor" then restored the STALE board, so the editor draft became "Outpost / Sector 07" and the "QA D16 user board" rename was lost from the draft (recovered only from the named save). Afterwards the reference-setup path left the 18x18 board in the editor with a backup present. A clean sequence is run in M24-04B, and the stale-backup loss is isolated in M24-06.

Action error: None

[before screenshot](M24-04A-0006-before.png)

[after screenshot](M24-04A-0006-after.png)

[Accessible browser state](M24-04A-0006-state.yml)

### M24-04B — D16 retest: resuming a reference-battle setup (clean re-run of M24-04A) — PASSED

Precondition: A page reload first, so any pending backup is restored and cleared; then a distinctive editor board with no backup pending, and a reference battle available.

D16 FIXED for data safety on 0895d33: resuming a reference battle's setup now backs the user board up (BattlePanel.protectEditorBoard) and the next page load restores it, so the board is no longer lost. Two caveats recorded: (1) the editor keeps showing the battle board until a reload, with no on-screen cue; (2) the backup left behind is not cleared when the setup is left, which causes the new regression R2 (M24-06) where a later battle exit restores that stale snapshot over newer work. Carried forward: editor board "QA D16 clean R", setup "QA D16 control" paused, backup pending.

- 1. **PASSED** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  - Observed: Criterion met by its second branch ("or a backup exists to restore it"), with a residual gap. Board R = "QA D16 clean R" (36 × 36, 14 structures), no backup pending. "Resume current setup" on the reference battle's setup loaded "Summed roll-over 18x18" into the editor AND backed R up (backup = "QA D16 clean R 36x36") — at 7abdfb7 and 6c5c475 no backup was written and R was simply gone. "Back to board editor" left the 18x18 board in the editor with the backup still present, and a page reload then restored R exactly ("QA D16 clean R 36x36 s14", backup cleared, notice "Board loaded"). So the user board is no longer lost. Residual gap, reported as an observation rather than a failure: until the next page load the editor still shows the battle board, and edits made there are discarded when the backup is restored — see the new regression R2 in M24-06. (interaction 6)
- 2. **PASSED** Control: the same leave/resume cycle on a setup begun from the editor board leaves the editor board unchanged
  - Observed: Control: a setup begun from the editor board ("QA D16 control") kept the draft at "QA D16 clean R 36x36 s14" through Begin setup, "Back to board editor", "Resume current setup" and leaving again. Beginning a setup writes no backup; resuming writes one of the same board, which is harmless here. (interaction 6)

#### Interaction 1: Recorded setup: rename the editor board "QA D16 clean R", press "Save board", and confirm no backup is pending

Expected: A distinctive board R with a clean backup key

Observed: R: {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.

Action error: None

[before screenshot](M24-04B-0001-before.png)

[after screenshot](M24-04B-0001-after.png)

[Accessible browser state](M24-04B-0001-state.yml)

#### Interaction 2: Load the Summed roll-over reference battle, then press "Back to board editor" (the D10 path)

Expected: Leaving the battle restores R and clears the backup

Observed: During the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 clean R 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.

Action error: None

[before screenshot](M24-04B-0002-before.png)

[after screenshot](M24-04B-0002-after.png)

[Accessible browser state](M24-04B-0002-state.yml)

#### Interaction 3: Press "Resume current setup" (the reference battle's setup) and read the draft and backup

Expected: The user board is backed up before the setup board loads

Observed: After Resume current setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 clean R 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.

Action error: None

[before screenshot](M24-04B-0003-before.png)

[after screenshot](M24-04B-0003-after.png)

[Accessible browser state](M24-04B-0003-state.yml)

#### Interaction 4: Press "Back to board editor" and read the draft, the backup and the status bar

Expected: The editor holds R again, or a backup of R exists with a way to restore it

Observed: After leaving the resumed reference setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 clean R 36x36","brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M24-04B-0004-before.png)

[after screenshot](M24-04B-0004-after.png)

[Accessible browser state](M24-04B-0004-state.yml)

#### Interaction 5: Reload the page and read the draft (the D10 restore-on-load path)

Expected: Records whether the backed-up user board comes back on the next load

Observed: After a reload: {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board loaded"}.

Action error: None

[before screenshot](M24-04B-0005-before.png)

[after screenshot](M24-04B-0005-after.png)

[Accessible browser state](M24-04B-0005-state.yml)

#### Interaction 6: Control: begin a setup from the editor board ("QA D16 control"), leave, resume, and leave again, reading the draft each time

Expected: A setup begun from the editor board leaves the editor board unchanged

Observed: Control: in setup {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"QA D16 clean R 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"QA D16 clean R 36x36 s14","backup":"QA D16 clean R 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"QA D16 clean R 36x36 s14","backup":"QA D16 clean R 36x36","brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M24-04B-0006-before.png)

[after screenshot](M24-04B-0006-after.png)

[Accessible browser state](M24-04B-0006-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T02:02:59.887Z",
    "mission": "M24-04B"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.

### M24-06 — Board-safety probe: a stale editor backup from a setup resume is restored over newer edits — FAILED

Precondition: Clean page state with no pending backup.

🔴 NEW REGRESSION (R2) from the D16 fix. protectEditorBoard() (BattlePanel restore() and resumeCurrent()) writes nexus.battle.editor-backup.v1 so the user board is not lost when a setup loads its own board — but nothing clears that backup when the setup is left, and backupEditor() will not refresh an existing key. A later battle exit therefore restores the stale snapshot over newer editor work: B2 was replaced by B1, reproduced cleanly here and independently in M24-04A. Suggested direction: clear the backup when leaving a setup (as combat.leave() does for battles), or make the backup an explicit stack/timestamped record so a newer draft is never overwritten by an older snapshot. Carried forward: editor board "QA D16 probe B1" (36x36), no backup pending.

- 1. **FAILED** Beginning and leaving a setup does not leave a backup that can overwrite later editor work
  - Observed: 🔴 CONFIRMED. Beginning a setup from the editor board writes no backup and is safe (interactions 3–4: backup stayed null, the draft stayed "QA D16 probe B0"). But RESUMING a setup does write one and nothing clears it: "Resume current setup" (which after a reference battle resumes the reference setup) backed up "QA D16 probe B1 36x36" and loaded "Summed roll-over 18x18" into the editor (interaction 7), and "Back to board editor" left BOTH the 18x18 board in the draft AND the backup in place (interaction 8). The backup then cannot be refreshed, because backupEditor() only writes when the key is absent. (interaction 10)
- 2. **FAILED** An edit made after that setup survives loading and leaving a battle
  - Observed: 🔴 CONFIRMED data loss. With that stale backup pending, renaming the board "QA D16 probe B2" (interaction 9) and then loading the Summed roll-over reference battle and pressing "Back to board editor" (interaction 10) restored the STALE backup: the draft became "QA D16 probe B1 36x36" and the backup was cleared, so the newer B2 work was silently discarded. The same mechanism cost the "QA D16 user board" rename in M24-04A. (interaction 10)

#### Interaction 1: Recorded setup: reload the page so any pending backup is restored and cleared, then read the draft and backup keys

Expected: A clean state with no editor backup pending

Observed: After the reload: {"draft":"Outpost / Sector 07 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 user board"}.

Action error: None

[before screenshot](M24-06-0001-before.png)

[after screenshot](M24-06-0001-after.png)

[Accessible browser state](M24-06-0001-state.yml)

#### Interaction 2: Rename the editor board "QA D16 probe B0" and press "Save board"

Expected: B0 is the editor board and the named save

Observed: B0: {"draft":"QA D16 probe B0 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 probe B0"} (rename renamed).

Action error: None

[before screenshot](M24-06-0002-before.png)

[after screenshot](M24-06-0002-after.png)

[Accessible browser state](M24-06-0002-state.yml)

#### Interaction 3: Open the Battle panel and press "Begin setup" with Team Alpha + Team Bravo (no deployment needed), then read the backup key

Expected: Starting a setup writes an editor backup

Observed: Begin setup pressed: {"draft":"QA D16 probe B0 36x36 s14","backup":null,"brand":"BATTLE SETUP","named":"QA D16 probe B0"}.

Action error: None

[before screenshot](M24-06-0003-before.png)

[after screenshot](M24-06-0003-after.png)

[Accessible browser state](M24-06-0003-state.yml)

#### Interaction 4: Press "Back to board editor" to leave the setup, and read the draft and backup keys

Expected: Leaving the setup should not leave a backup that can overwrite later work

Observed: After leaving the setup: {"draft":"QA D16 probe B0 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 probe B0"}.

Action error: None

[before screenshot](M24-06-0004-before.png)

[after screenshot](M24-06-0004-after.png)

[Accessible browser state](M24-06-0004-state.yml)

#### Interaction 5: Rename the editor board "QA D16 probe B1" (newer editor work)

Expected: The editor board is B1 while the backup still holds B0

Observed: B1: {"draft":"QA D16 probe B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 probe B0"} (rename renamed).

Action error: None

[before screenshot](M24-06-0005-before.png)

[after screenshot](M24-06-0005-after.png)

[Accessible browser state](M24-06-0005-state.yml)

#### Interaction 6: Load the Summed roll-over reference battle, then press "Back to board editor", and read the draft

Expected: The newer board B1 survives the battle round trip

Observed: Load pressed; during the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 probe B1 36x36","brand":"LIVE BATTLE","named":"QA D16 probe B0"}; after "Back to board editor" {"draft":"QA D16 probe B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","named":"QA D16 probe B0"}.

Action error: None

[before screenshot](M24-06-0006-before.png)

[after screenshot](M24-06-0006-after.png)

[Accessible browser state](M24-06-0006-state.yml)

#### Interaction 7: Press "Resume current setup" for the paused "QA D16 probe setup" (this is the path that calls protectEditorBoard), then read the draft and backup

Expected: Resuming backs up the current editor board

Observed: Resume current setup (visible true): {"draft":"Summed roll-over 18x18","backup":"QA D16 probe B1 36x36","brand":"BATTLE SETUP"}.

Action error: None

[before screenshot](M24-06-0007-before.png)

[after screenshot](M24-06-0007-after.png)

[Accessible browser state](M24-06-0007-state.yml)

#### Interaction 8: Press "Back to board editor" to leave that setup, and read the draft and backup

Expected: Leaving the setup should not leave a stale backup behind

Observed: After leaving the resumed setup: {"draft":"Summed roll-over 18x18","backup":"QA D16 probe B1 36x36","brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M24-06-0008-before.png)

[after screenshot](M24-06-0008-after.png)

[Accessible browser state](M24-06-0008-state.yml)

#### Interaction 9: Rename the editor board "QA D16 probe B2" (newer editor work after the setup)

Expected: The editor board is B2

Observed: B2: {"draft":"QA D16 probe B2 18x18","backup":"QA D16 probe B1 36x36","brand":"BOARD EDITOR"} (rename renamed).

Action error: None

[before screenshot](M24-06-0009-before.png)

[after screenshot](M24-06-0009-after.png)

[Accessible browser state](M24-06-0009-state.yml)

#### Interaction 10: Load the Summed roll-over reference battle and press "Back to board editor"; read the draft

Expected: The newer board B2 survives the battle round trip

Observed: Load pressed; during the battle {"draft":"Summed roll-over 18x18","backup":"QA D16 probe B1 36x36","brand":"LIVE BATTLE"}; after leaving {"draft":"QA D16 probe B1 36x36","backup":null,"brand":"BOARD EDITOR"}.

Action error: None

[before screenshot](M24-06-0010-before.png)

[after screenshot](M24-06-0010-after.png)

[Accessible browser state](M24-06-0010-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T01:59:17.164Z",
    "mission": "M24-06"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.
