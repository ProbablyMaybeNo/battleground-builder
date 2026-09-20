# Visible browser acceptance

Source: 5500cd2ef91710d4c415ea8731ca51baccd65b71 · 

NOT RUN and IN PROGRESS are bookkeeping states, not test outcomes. Missing work never counts as a pass.

## B25 — Round-4 retest on 5500cd2

### M25-01 — R2 retest: a stale editor backup over newer board work — PASSED

Precondition: Clean page state with no pending editor backup.

R2 FIXED on 5500cd2: the backup written when a setup resumes is cleared when the setup is left, so a later battle exit can no longer restore a stale snapshot over newer board work. IMPORTANT side effect recorded for the D16 guard (M25-02): clearing the backup on exit without restoring the board means that after "Resume current setup" on a REFERENCE battle's setup and "Back to board editor", the user board "QA R2 B1" was in neither the draft (which held the 18x18 reference board) nor the backup — the subsequent rename in this mission was therefore applied to the reference board. Carried forward: editor board "QA R2 B2" (18x18, the reference board renamed), named save "QA R2 B1" (36x36).

- 1. **PASSED** Running the six steps of the R2 reproduction, the newer board (B2) survives the battle round trip
  - Observed: The six-step R2 reproduction no longer loses newer work. After resuming the reference setup (backup = "QA R2 B1 36x36") and leaving it, the backup was CLEARED; renaming the board on screen to "QA R2 B2" and then loading the Summed roll-over reference battle backed up B2 ("QA R2 B2 18x18") and leaving restored exactly B2 (interactions 6–8). On 0895d33 this sequence restored the stale B1 and discarded B2. (interaction 8)
- 2. **PASSED** Leaving a setup does not leave a backup that can overwrite later editor work
  - Observed: Leaving a setup leaves no backup behind: after "Back to board editor" from the resumed setup, nexus.battle.editor-backup.v1 was absent (interaction 6), and the same held after both control exits (interaction 9). BattleExit now calls clearEditorBackup() on the setup branch. (interaction 8)
- 3. **PASSED** Beginning a setup from the editor board still leaves the editor board untouched (control)
  - Observed: Control: a setup begun from the editor board kept the draft at "QA R2 B2 18x18 s1" through Begin setup, leaving, Resume current setup and leaving again; the backup written by the resume was cleared on exit (interaction 9). (interaction 8)

#### Interaction 1: Open the app in the fresh profile, then add test content from the Library (teams for the control)

Expected: The app loads and the library has the example teams

Observed: Loaded; Add test content pressed; state {"draft":"Outpost / Sector 07 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Test board examples added. Undo available."}.

Action error: None

[before screenshot](M25-01-0001-before.png)

[after screenshot](M25-01-0001-after.png)

[Accessible browser state](M25-01-0001-state.yml)

#### Interaction 2: R2 step 1: rename the editor board "QA R2 B1" and press "Save board"; confirm no backup is pending

Expected: B1 is the editor board, backup key absent

Observed: B1: {"draft":"QA R2 B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.

Action error: None

[before screenshot](M25-01-0002-before.png)

[after screenshot](M25-01-0002-after.png)

[Accessible browser state](M25-01-0002-state.yml)

#### Interaction 3: R2 step 2: load the Summed roll-over reference battle and press "Back to board editor"

Expected: The board comes back and the backup is cleared (the D10 path)

Observed: During the battle {"draft":"Summed roll-over 18x18 s1","backup":"QA R2 B1 36x36","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA R2 B1 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.

Action error: None

[before screenshot](M25-01-0003-before.png)

[after screenshot](M25-01-0003-after.png)

[Accessible browser state](M25-01-0003-state.yml)

#### Interaction 4: R2 step 3: press "Resume current setup" (the reference battle's setup) and read the draft and backup

Expected: The user board is backed up while the setup is active (D16 protection)

Observed: After Resume current setup: {"draft":"Summed roll-over 18x18 s1","backup":"QA R2 B1 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.

Action error: None

[before screenshot](M25-01-0004-before.png)

[after screenshot](M25-01-0004-after.png)

[Accessible browser state](M25-01-0004-state.yml)

#### Interaction 5: R2 step 4: press "Back to board editor" to leave that setup, and read the draft and backup

Expected: Leaving the setup leaves no backup that could overwrite later work

Observed: After leaving the resumed setup: {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M25-01-0005-before.png)

[after screenshot](M25-01-0005-after.png)

[Accessible browser state](M25-01-0005-state.yml)

#### Interaction 6: R2 step 5: rename the board on screen "QA R2 B2" (newer editor work)

Expected: The draft is B2

Observed: B2: {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Board updated"}.

Action error: None

[before screenshot](M25-01-0006-before.png)

[after screenshot](M25-01-0006-after.png)

[Accessible browser state](M25-01-0006-state.yml)

#### Interaction 7: R2 step 6: load the Summed roll-over reference battle again and press "Back to board editor"; read the draft

Expected: The newer board B2 survives the battle round trip

Observed: During the second battle {"draft":"Summed roll-over 18x18 s1","backup":"QA R2 B2 18x18","brand":"LIVE BATTLE","notice":"Initiative determined."}; after leaving {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}.

Action error: None

[before screenshot](M25-01-0007-before.png)

[after screenshot](M25-01-0007-after.png)

[Accessible browser state](M25-01-0007-state.yml)

#### Interaction 8: Control: begin a setup from the editor board ("QA R2 control"), leave, resume, and leave again, reading the draft and backup each time

Expected: A setup begun from the editor board leaves the editor board untouched

Observed: Control: in setup {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"QA R2 B2 18x18 s1","backup":"QA R2 B2 18x18","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"QA R2 B2 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M25-01-0008-before.png)

[after screenshot](M25-01-0008-after.png)

[Accessible browser state](M25-01-0008-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T09:54:09.710Z",
    "mission": "M25-01"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at first load — the known library deprecation, not an application error.

### M25-02 — D16 guard: resuming a reference-battle setup and the editor board — FAILED

Precondition: A distinctive editor board; a reference battle available.

D16 REGRESSED by the R2 fix. BattleExit now calls clearEditorBackup() when leaving a setup, which removes the stale-overwrite risk (R2 is fixed, M25-01) but also discards the protection: leaving a resumed reference setup leaves that battle's board in the editor AND deletes the backup, so the user board is unrecoverable unless it was saved by name — a reload no longer restores it. The fix that satisfies both: on leaving a setup, RESTORE the backup into the editor (as combat.leave() does for battles) and then clear it. Carried forward: editor board is the 18x18 "Summed roll-over"; the named save holds "QA D16 R4".

- 1. **FAILED** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it
  - Observed: 🔴 D16 HAS REGRESSED on 5500cd2. User board R = "QA D16 R4" (36 × 36, 14 structures), no backup pending. Loading the Summed roll-over reference battle and leaving restored R correctly (the D10 path). "Resume current setup" then loaded "Summed roll-over 18x18" into the editor and backed R up ("QA D16 R4 36x36") — the protection is active while the setup runs, as the builder states. But "Back to board editor" CLEARED the backup without restoring the board: the draft stayed "Summed roll-over 18x18 s1" and the backup key is absent (interaction 3). A page reload no longer recovers it either — the draft was still the 18 × 18 board afterwards, with the status bar back to "Workspace ready…" (interaction 4). On 0895d33 the backup survived the exit and the next load restored R exactly. R is now only in the named save, because this mission saved it by name first; an unsaved board would be gone. (interaction 5)
- 2. **PASSED** Control: the same cycle on a setup begun from the editor board leaves the editor board unchanged
  - Observed: Control: a setup begun from the editor board left the draft untouched ("Summed roll-over 18x18 s1" throughout begin, leave, resume and leave). The backup written by the resume was cleared on exit, and since the setup carries the same board nothing is lost on this path. (interaction 5)

#### Interaction 1: Recorded setup: restore a 36 × 36 user board via Board files > "Load browser save", rename it "QA D16 R4" and press "Save board"

Expected: A distinctive user board R with no backup pending

Observed: Load browser save pressed; rename renamed; R = {"draft":"QA D16 R4 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.

Action error: None

[before screenshot](M25-02-0001-before.png)

[after screenshot](M25-02-0001-after.png)

[Accessible browser state](M25-02-0001-state.yml)

#### Interaction 2: Load the Summed roll-over reference battle, press "Back to board editor", then press "Resume current setup" and read the draft and backup

Expected: While the resumed setup is active the user board is protected by the backup

Observed: After the battle round trip {"draft":"QA D16 R4 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}; during the resumed reference setup {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 R4 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.

Action error: None

[before screenshot](M25-02-0002-before.png)

[after screenshot](M25-02-0002-after.png)

[Accessible browser state](M25-02-0002-state.yml)

#### Interaction 3: Press "Back to board editor" to leave the resumed setup, and read the draft, the backup and the status bar

Expected: The editor holds the user board again, or a backup of it exists to restore it

Observed: After leaving the resumed reference setup: {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M25-02-0003-before.png)

[after screenshot](M25-02-0003-after.png)

[Accessible browser state](M25-02-0003-state.yml)

#### Interaction 4: Reload the page and read the draft (the restore-on-load path that recovered the board on 0895d33)

Expected: Records whether the user board comes back on the next load

Observed: After a reload: {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Workspace ready. Open Board to start a blank sector."}.

Action error: None

[before screenshot](M25-02-0004-before.png)

[after screenshot](M25-02-0004-after.png)

[Accessible browser state](M25-02-0004-state.yml)

#### Interaction 5: Control: begin a setup from the editor board ("QA D16 R4 control"), leave, resume and leave again

Expected: A setup begun from the editor board leaves the editor board unchanged

Observed: Control: in setup {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"Summed roll-over 18x18 s1","backup":"Summed roll-over 18x18","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.

Action error: None

[before screenshot](M25-02-0005-before.png)

[after screenshot](M25-02-0005-after.png)

[Accessible browser state](M25-02-0005-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T09:57:09.614Z",
    "mission": "M25-02"
  }
]
```

Review: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.

### M25-03 — D10 guard: mid-battle reload and editor board — PASSED

Precondition: A distinctive editor board R; a reference battle available.

D10 guard PASSED on 5500cd2: combat.leave() still restores the pre-battle board and clears the backup, the mid-battle reload path still restores, and after-reload edits still survive. The new clearEditorBackup() call sits on the setup branch of BattleExit and does not affect the battle path.

- 1. **PASSED** Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored
  - Observed: With the Summed roll-over reference battle live (draft = the 18 × 18 board, backup = "QA D10 g4 edited"), a page reload opened the editor showing "QA D10 g4 edited" (36 × 36, 14 structures, 6 elements, 5 markers) — identical to the pre-battle board — backup cleared, status "Board loaded" (interaction 5). (interaction 6)
- 2. **PASSED** After that, edit the board and do a battle round trip: the edit survives
  - Observed: After that reload, renaming the board "QA D10 g4 after-reload edit", loading the reference battle and leaving returned exactly that edit (interaction 6). (interaction 6)
- 3. **PASSED** Without a reload, entering and leaving a battle restores R exactly
  - Observed: Normal path: loading the reference battle and leaving restored R = "QA D10 g4 reference" key-for-key (interaction 3), and the later rename "QA D10 g4 edited" survived a further round trip (interaction 4). Disclosed: interaction 1 first recovered a 36 × 36 board with Board files > "Load browser save", because the D16 regression recorded in M25-02 had left the 18 × 18 reference board in the editor. (interaction 6)

#### Interaction 1: Recorded setup: leave any active setup and reload the page so a pending backup is restored and cleared

Expected: A clean editor state

Observed: Clean state: {"draft":{"name":"QA D16 R4","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.

Action error: None

[before screenshot](M25-03-0001-before.png)

[after screenshot](M25-03-0001-after.png)

[Accessible browser state](M25-03-0001-state.yml)

#### Interaction 2: Recorded setup: in the Board panel rename the editor board "QA D10 g4 reference" and record it as R

Expected: A distinctive editor board R, with no editor backup pending

Observed: Rename renamed. R = {"draft":{"name":"QA D10 g4 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.

Action error: None

[before screenshot](M25-03-0002-before.png)

[after screenshot](M25-03-0002-after.png)

[Accessible browser state](M25-03-0002-state.yml)

#### Interaction 3: Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"

Expected: Leaving restores R exactly and removes the backup

Observed: Load pressed (LIVE BATTLE); during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g4 reference","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 g4 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to R: true.

Action error: None

[before screenshot](M25-03-0003-before.png)

[after screenshot](M25-03-0003-after.png)

[Accessible browser state](M25-03-0003-state.yml)

#### Interaction 4: Check 3b: rename the board "QA D10 g4 edited"; load the reference battle; press "Back to board editor"

Expected: The edit survives the round trip

Observed: Rename renamed: {"draft":{"name":"QA D10 g4 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Round trip: leave pressed: {"draft":{"name":"QA D10 g4 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.

Action error: None

[before screenshot](M25-03-0004-before.png)

[after screenshot](M25-03-0004-after.png)

[Accessible browser state](M25-03-0004-state.yml)

#### Interaction 5: Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key

Expected: After the reload the editor shows the pre-battle board ("QA D10 g4 edited"), or a prompt explaining it can be restored

Observed: Load pressed; during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g4 edited","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. After reload: {"draft":{"name":"QA D10 g4 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to the pre-battle board: true; prompts []; status bar "Board loaded".

Action error: None

[before screenshot](M25-03-0005-before.png)

[after screenshot](M25-03-0005-after.png)

[Accessible browser state](M25-03-0005-state.yml)

#### Interaction 6: Check 2: after the reload, rename the board "QA D10 g4 after-reload edit"; load the reference battle; press "Back to board editor"

Expected: The after-reload edit survives the round trip (not replaced by a stale backup)

Observed: Rename renamed: {"draft":{"name":"QA D10 g4 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Load pressed; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g4 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 g4 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.

Action error: None

[before screenshot](M25-03-0006-before.png)

[after screenshot](M25-03-0006-after.png)

[Accessible browser state](M25-03-0006-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T09:58:48.946Z",
    "mission": "M25-03"
  },
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-20T09:59:38.948Z",
    "mission": "M25-03"
  }
]
```

Review: Warnings from three.js at the page reloads ("THREE.Clock: This module has been deprecated") — the known library deprecation, not application errors.

### M25-04 — R1 guard: editor notices in the status bar — PASSED

Precondition: Board editor.

R1 guard PASSED on 5500cd2: editor notices, the D4 setup-exit cue and the battle-exit notice all still appear, and the core tier is unchanged at 22/22.

- 1. **PASSED** Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"
  - Observed: "Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 1), and a right-drag over the "Operations" building was refused with "Structures cannot overlap. Place them edge to edge to join." while the board stayed at 14 structures (interaction 3). Editor notices are intact. (interaction 4)
- 2. **PASSED** Leaving a setup still shows the pause cue (D4), and leaving a battle still shows its editor notice
  - Observed: Leaving a setup showed the D4 pause cue "Battle paused. Resume to continue deployment.", and leaving a live battle showed "Battle paused. Original editor board restored." (interaction 4). Both exit paths still write their own editor notice after the clearEditorBackup() change. (interaction 4)
- 3. **PASSED** The QA core tier stays at 22/22
  - Observed: The QA core tier stayed at 22/22 on this commit: 22 missions, 22 PASS, 0 FAIL (testing/reports/RUN-0014-5500cd2.md; the runner assigned RUN-0013, renamed to avoid colliding with the round-3 run). (interaction 4)

#### Interaction 1: Press "Save board" and read the status bar

Expected: The save notice is shown

Observed: Save board: status bar "Board saved in this browser. Export JSON for a portable copy.".

Action error: None

[before screenshot](M25-04-0001-before.png)

[after screenshot](M25-04-0001-after.png)

[Accessible browser state](M25-04-0001-state.yml)

#### Interaction 2: Set the camera to Top down and close the Camera panel

Expected: The CAMERA readout reads TOP

Observed: Readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".

Action error: None

[before screenshot](M25-04-0002-before.png)

[after screenshot](M25-04-0002-after.png)

[Accessible browser state](M25-04-0002-state.yml)

#### Interaction 3: Build mode: right-drag from cell 22,12 to 24,14 over the "Operations" building so the build is refused, then read the status bar

Expected: The refusal reason is shown

Observed: Refused build: structures 14 → 14; status bar "Structures cannot overlap. Place them edge to edge to join.".

Action error: None

[before screenshot](M25-04-0003-before.png)

[after screenshot](M25-04-0003-after.png)

[Accessible browser state](M25-04-0003-state.yml)

#### Interaction 4: Begin a setup, leave it with "Back to board editor", then start a battle from the resumed setup and leave that too, reading the status bar after each exit

Expected: The setup exit shows the pause cue and the battle exit shows its own editor notice

Observed: After leaving the setup: status bar "Battle paused. Resume to continue deployment.". After loading a battle (pressed) and leaving it: "Battle paused. Original editor board restored.".

Action error: None

[before screenshot](M25-04-0004-before.png)

[after screenshot](M25-04-0004-after.png)

[Accessible browser state](M25-04-0004-state.yml)
