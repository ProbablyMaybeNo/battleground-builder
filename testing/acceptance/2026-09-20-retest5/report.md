# Visible browser acceptance

Source: d1e4646312193f55a8ca7cb26f9c86d9a41f422d · 

NOT RUN and IN PROGRESS are bookkeeping states, not test outcomes. Missing work never counts as a pass.

## B26 — Round-5 retest on d1e4646

### M26-01 — D16 retest: resuming a reference-battle setup and the editor board — PASSED

Precondition: A distinctive editor board with no backup pending; a reference battle available.

D16 FIXED on d1e4646. BattleExit now calls restoreEditorBackup() before clearEditorBackup() on the setup-exit path, so leaving a resumed reference setup puts the user board back in the editor immediately and leaves no pending backup — the user board is preserved without a reload, and no stale snapshot remains. Carried forward: editor board "QA D16 R5" (36 × 36), setup "QA D16 R5 control" paused, no backup pending.

- 1. **PASSED** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  - Observed: 🟢 D16 is fixed, by the first branch of the criterion — the editor holds the user board again. Board R = "QA D16 R5" (36 × 36, 14 structures), no backup pending. "Resume current setup" on the reference battle's setup loaded "Summed roll-over 18x18" into the editor and backed R up ("QA D16 R5 36x36", interaction 3). "Back to board editor" then RESTORED R into the editor — draft "QA D16 R5 36x36 s14" — and cleared the backup, with the status bar showing the D4 cue "Battle paused. Resume to continue deployment." (interaction 4). A page reload left the board unchanged ("QA D16 R5 36x36 s14", no backup), so nothing stale is waiting to be applied (interaction 5). On 5500cd2 the editor kept the 18 × 18 board and the board was unrecoverable; on 0895d33 it needed a reload to come back. (interaction 6)
- 2. **PASSED** Control: the same cycle on a setup begun from the editor board leaves the editor board unchanged
  - Observed: Control: a setup begun from the editor board ("QA D16 R5 control") kept the draft at "QA D16 R5 36x36 s14" through Begin setup, leaving, Resume current setup and leaving again; the backup written by the resume was restored and cleared on exit, leaving no pending key (interaction 6). (interaction 6)

#### Interaction 1: Open the app in the fresh profile, add test content from the Library, rename the board "QA D16 R5" and press "Save board"

Expected: A distinctive user board with no backup pending

Observed: Add test content pressed; rename renamed; R = {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.

Action error: None

[before screenshot](M26-01-0001-before.png)

[after screenshot](M26-01-0001-after.png)

[Accessible browser state](M26-01-0001-state.yml)

#### Interaction 2: Load the Summed roll-over reference battle and press "Back to board editor" (the D10 path)

Expected: The user board comes back and the backup is cleared

Observed: During the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 R5 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.

Action error: None

[before screenshot](M26-01-0002-before.png)

[after screenshot](M26-01-0002-after.png)

[Accessible browser state](M26-01-0002-state.yml)

#### Interaction 3: Press "Resume current setup" (the reference battle's setup) and read the draft and backup

Expected: The setup board loads and the user board is protected

Observed: After Resume current setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 R5 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.

Action error: None

[before screenshot](M26-01-0003-before.png)

[after screenshot](M26-01-0003-after.png)

[Accessible browser state](M26-01-0003-state.yml)

#### Interaction 4: Press "Back to board editor" and read the draft, the backup and the status bar

Expected: The editor holds the user board again

Observed: After leaving the resumed reference setup: {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M26-01-0004-before.png)

[after screenshot](M26-01-0004-after.png)

[Accessible browser state](M26-01-0004-state.yml)

#### Interaction 5: Reload the page and read the draft again

Expected: The board is stable across a reload (no stale restore, no loss)

Observed: After a reload: {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Workspace ready. Open Board to start a blank sector."}.

Action error: None

[before screenshot](M26-01-0005-before.png)

[after screenshot](M26-01-0005-after.png)

[Accessible browser state](M26-01-0005-state.yml)

#### Interaction 6: Control: begin a setup from the editor board ("QA D16 R5 control"), leave, resume and leave again

Expected: A setup begun from the editor board leaves the editor board unchanged

Observed: Control: in setup {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"QA D16 R5 36x36 s14","backup":"QA D16 R5 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M26-01-0006-before.png)

[after screenshot](M26-01-0006-after.png)

[Accessible browser state](M26-01-0006-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T18:20:03.794Z",
    "mission": "M26-01"
  },
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T18:20:46.678Z",
    "mission": "M26-01"
  }
]
```

Review: Two warnings, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the reference-battle load and the page reload — the known library deprecation, not application errors.

### M26-02 — R2 retest: a stale editor backup over newer board work — PASSED

Precondition: Clean page state with no pending editor backup.

R2 REMAINS FIXED on d1e4646, and the restore-then-clear order closes D16 without reopening it. The six-step reproduction preserves newer editor work end to end, and every setup and battle exit in the mission left the backup key absent with the correct board in the editor. Carried forward: editor board "QA R2b B2" (36 × 36, 14 structures), setup "QA R2b control" paused, no backup pending.

- 1. **PASSED** Running the six steps of the R2 reproduction, the newer board survives the battle round trip
  - Observed: 🟢 R2 stays fixed, and D16 is satisfied on the same interaction. Interaction 5 is the whole finding: leaving the resumed reference setup RESTORED B1 into the editor ("QA R2b B1 36x36 s14") AND left no backup (backup null) — the two properties that the previous three commits traded against each other. The newer board B2 then survived the second battle round trip untouched: during the battle the draft was the 18 × 18 reference board with backup "QA R2b B2 36x36"; after "Back to board editor" the draft was "QA R2b B2 36x36 s14" with the notice "Battle paused. Original editor board restored." (interaction 7). On 0895d33 this step restored the stale B1 and discarded B2. (interaction 8)
- 2. **PASSED** Leaving a setup does not leave a backup that can overwrite later editor work
  - Observed: Every setup exit in the mission left the backup key absent. After "Resume current setup" the key held "QA R2b B1 36x36" (interaction 4); after "Back to board editor" it was null and the editor held B1 again (interaction 5). The board was then renamed to B2 and a second battle round trip restored B2, not B1 (interaction 7) — the direct proof that no stale snapshot survived the setup exit. The control cycle ended the same way, backup null (interaction 8). (interaction 8)
- 3. **PASSED** Beginning a setup from the editor board still leaves the editor board untouched (control)
  - Observed: Control: a setup begun from the editor board ("QA R2b control") left the draft at "QA R2b B2 36x36 s14" through Begin setup, leaving, Resume current setup and leaving again; the resume wrote the backup and the exit restored and cleared it, ending with no pending key (interaction 8). (interaction 8)

#### Interaction 1: Read the starting state (the app is already open and the library already has the test content from M26-01)

Expected: A clean editor state with no pending backup

Observed: Starting state: {"draft":"QA D16 R5 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M26-02-0001-before.png)

[after screenshot](M26-02-0001-after.png)

[Accessible browser state](M26-02-0001-state.yml)

#### Interaction 2: R2 step 1: rename the editor board "QA R2b B1" and press "Save board"; confirm no backup is pending

Expected: B1 is the editor board, backup key absent

Observed: B1: {"draft":"QA R2b B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.

Action error: None

[before screenshot](M26-02-0002-before.png)

[after screenshot](M26-02-0002-after.png)

[Accessible browser state](M26-02-0002-state.yml)

#### Interaction 3: R2 step 2: load the Summed roll-over reference battle and press "Back to board editor"

Expected: The board comes back and the backup is cleared (the D10 path)

Observed: During the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA R2b B1 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA R2b B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.

Action error: None

[before screenshot](M26-02-0003-before.png)

[after screenshot](M26-02-0003-after.png)

[Accessible browser state](M26-02-0003-state.yml)

#### Interaction 4: R2 step 3: press "Resume current setup" (the reference battle's setup) and read the draft and backup

Expected: The user board is backed up while the setup is active (D16 protection)

Observed: After Resume current setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA R2b B1 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.

Action error: None

[before screenshot](M26-02-0004-before.png)

[after screenshot](M26-02-0004-after.png)

[Accessible browser state](M26-02-0004-state.yml)

#### Interaction 5: R2 step 4: press "Back to board editor" to leave that setup, and read the draft and backup

Expected: Leaving the setup leaves no backup that could overwrite later work

Observed: After leaving the resumed setup: {"draft":"QA R2b B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M26-02-0005-before.png)

[after screenshot](M26-02-0005-after.png)

[Accessible browser state](M26-02-0005-state.yml)

#### Interaction 6: R2 step 5: rename the board on screen "QA R2b B2" (newer editor work)

Expected: The draft is B2

Observed: B2: {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board updated"}.

Action error: None

[before screenshot](M26-02-0006-before.png)

[after screenshot](M26-02-0006-after.png)

[Accessible browser state](M26-02-0006-state.yml)

#### Interaction 7: R2 step 6: load the Summed roll-over reference battle again and press "Back to board editor"; read the draft

Expected: The newer board B2 survives the battle round trip

Observed: During the second battle {"draft":"Summed roll-over 18x18 s1","backup":"QA R2b B2 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.

Action error: None

[before screenshot](M26-02-0007-before.png)

[after screenshot](M26-02-0007-after.png)

[Accessible browser state](M26-02-0007-state.yml)

#### Interaction 8: Control: begin a setup from the editor board ("QA R2b control"), leave, resume, and leave again, reading the draft and backup each time

Expected: A setup begun from the editor board leaves the editor board untouched

Observed: Control: in setup {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"QA R2b B2 36x36 s14","backup":"QA R2b B2 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"QA R2b B2 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M26-02-0008-before.png)

[after screenshot](M26-02-0008-after.png)

[Accessible browser state](M26-02-0008-state.yml)

### M26-03 — D10 guard: mid-battle reload and editor board — PASSED

Precondition: A distinctive editor board R; a reference battle available.

D10 guard passes on d1e4646. All three board-preservation paths are exact: mid-battle reload, after-reload edit round trip, and the normal battle exit. Every battle load wrote the current board to the backup key and every exit restored it and cleared the key, which is the same lifecycle the D16 fix now applies to setup exits. Carried forward: editor board "QA D10 g5 after-reload edit" (36 × 36), no backup pending.

- 1. **PASSED** Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored
  - Observed: Reference board R = "QA D10 g5 edited" (36 × 36, 14 structures, 6 elements, 5 markers). Loading the Summed roll-over battle put the 18 × 18 board in the draft and R in the backup key; reloading the page mid-battle brought the editor back to BOARD EDITOR holding R, byte-identical to the pre-battle serialisation (identical: true), with the backup cleared and the status bar reading "Board loaded" (interaction 5). No prompt was needed because the board itself was restored. (interaction 6)
- 2. **PASSED** After that, edit the board and do a battle round trip: the edit survives
  - Observed: After that reload the board was renamed "QA D10 g5 after-reload edit" and taken through a full battle round trip. During the battle the backup held the after-reload edit, and leaving restored exactly that board (identical: true) — no stale snapshot displaced it (interaction 6). (interaction 6)
- 3. **PASSED** Without a reload, entering and leaving a battle restores R exactly
  - Observed: Without any reload, loading the reference battle and pressing "Back to board editor" restored R byte-identically (identical: true, interaction 3), and the same round trip after renaming to "QA D10 g5 edited" preserved the edit exactly (interaction 4). (interaction 6)

#### Interaction 1: Recorded setup: leave any active setup and reload the page so a pending backup is restored and cleared

Expected: A clean editor state

Observed: Clean state: {"draft":{"name":"QA R2b B2","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.

Action error: None

[before screenshot](M26-03-0001-before.png)

[after screenshot](M26-03-0001-after.png)

[Accessible browser state](M26-03-0001-state.yml)

#### Interaction 2: Recorded setup: in the Board panel rename the editor board "QA D10 g5 reference" and record it as R

Expected: A distinctive editor board R, with no editor backup pending

Observed: Rename renamed. R = {"draft":{"name":"QA D10 g5 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.

Action error: None

[before screenshot](M26-03-0002-before.png)

[after screenshot](M26-03-0002-after.png)

[Accessible browser state](M26-03-0002-state.yml)

#### Interaction 3: Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"

Expected: Leaving restores R exactly and removes the backup

Observed: Load pressed (LIVE BATTLE); during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g5 reference","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 g5 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to R: true.

Action error: None

[before screenshot](M26-03-0003-before.png)

[after screenshot](M26-03-0003-after.png)

[Accessible browser state](M26-03-0003-state.yml)

#### Interaction 4: Check 3b: rename the board "QA D10 g5 edited"; load the reference battle; press "Back to board editor"

Expected: The edit survives the round trip

Observed: Rename renamed: {"draft":{"name":"QA D10 g5 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Round trip: leave pressed: {"draft":{"name":"QA D10 g5 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.

Action error: None

[before screenshot](M26-03-0004-before.png)

[after screenshot](M26-03-0004-after.png)

[Accessible browser state](M26-03-0004-state.yml)

#### Interaction 5: Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key

Expected: After the reload the editor shows the pre-battle board ("QA D10 g5 edited"), or a prompt explaining it can be restored

Observed: Load pressed; during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g5 edited","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. After reload: {"draft":{"name":"QA D10 g5 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to the pre-battle board: true; prompts []; status bar "Board loaded".

Action error: None

[before screenshot](M26-03-0005-before.png)

[after screenshot](M26-03-0005-after.png)

[Accessible browser state](M26-03-0005-state.yml)

#### Interaction 6: Check 2: after the reload, rename the board "QA D10 g5 after-reload edit"; load the reference battle; press "Back to board editor"

Expected: The after-reload edit survives the round trip (not replaced by a stale backup)

Observed: Rename renamed: {"draft":{"name":"QA D10 g5 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Load pressed; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g5 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 g5 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.

Action error: None

[before screenshot](M26-03-0006-before.png)

[after screenshot](M26-03-0006-after.png)

[Accessible browser state](M26-03-0006-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T18:26:23.228Z",
    "mission": "M26-03"
  },
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T18:27:14.880Z",
    "mission": "M26-03"
  }
]
```

Review: Two warnings, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js on the two battle loads — the known library deprecation, not application errors.

### M26-04 — R1 guard: editor notices in the status bar — PASSED

Precondition: Board editor.

R1 guard passes on d1e4646. Status-bar messages stay specific on all four paths exercised — save, refused build, setup exit and battle exit — and the core tier holds at 22/22. The camera calibration needed for the build drag verified at three probe cells before use.

- 1. **PASSED** Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"
  - Observed: "Save board" showed its own notice, "Board saved in this browser. Export JSON for a portable copy." (interaction 1) — not the generic battle message that R1 was about. A right-drag build from 22,12 to 24,14 across the "Operations" building was refused with the specific reason "Structures cannot overlap. Place them edge to edge to join.", and the structure count was unchanged at 14 (interaction 3), so the refusal was real and its reason reached the status bar. (interaction 4)
- 2. **PASSED** Leaving a setup still shows the pause cue (D4), and leaving a battle still shows its editor notice
  - Observed: Leaving a setup begun from the editor board showed the D4 cue "Battle paused. Resume to continue deployment."; loading the Summed roll-over battle and leaving it showed the battle-exit notice "Battle paused. Original editor board restored." (interaction 4). The two exits keep their distinct messages, which is what R1 collapsed. (interaction 4)
- 3. **PASSED** The QA core tier stays at 22/22
  - Observed: The QA core tier on this commit ran 22 missions: 22 passed, 0 failed, 0 blocked, 0 skipped (node testing/scripts/run.mjs --tier core against d1e4646, report preserved as testing/reports/RUN-0015-d1e4646.md). (interaction 4)

#### Interaction 1: Press "Save board" and read the status bar

Expected: The save notice is shown

Observed: Save board: status bar "Board saved in this browser. Export JSON for a portable copy.".

Action error: None

[before screenshot](M26-04-0001-before.png)

[after screenshot](M26-04-0001-after.png)

[Accessible browser state](M26-04-0001-state.yml)

#### Interaction 2: Set the camera to Top down and close the Camera panel

Expected: The CAMERA readout reads TOP

Observed: Readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".

Action error: None

[before screenshot](M26-04-0002-before.png)

[after screenshot](M26-04-0002-after.png)

[Accessible browser state](M26-04-0002-state.yml)

#### Interaction 3: Build mode: right-drag from cell 22,12 to 24,14 over the "Operations" building so the build is refused, then read the status bar

Expected: The refusal reason is shown

Observed: Refused build: structures 14 → 14; status bar "Structures cannot overlap. Place them edge to edge to join.".

Action error: None

[before screenshot](M26-04-0003-before.png)

[after screenshot](M26-04-0003-after.png)

[Accessible browser state](M26-04-0003-state.yml)

#### Interaction 4: Begin a setup, leave it with "Back to board editor", then start a battle from the resumed setup and leave that too, reading the status bar after each exit

Expected: The setup exit shows the pause cue and the battle exit shows its own editor notice

Observed: After leaving the setup: status bar "Battle paused. Resume to continue deployment.". After loading a battle (pressed) and leaving it: "Battle paused. Original editor board restored.".

Action error: None

[before screenshot](M26-04-0004-before.png)

[after screenshot](M26-04-0004-after.png)

[Accessible browser state](M26-04-0004-state.yml)
