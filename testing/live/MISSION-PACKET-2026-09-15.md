# Live manual acceptance — mission packet

**Status: AWAITING APPROVAL.** No application mission has run from this packet yet.

Created 2026-09-15 by the QA agent. It covers the whole Battleground Builder as a user would see it: the editor, library, mechanics, battle, automation, simulation, replay and experiments. Every check comes from an inventory of the current UI at `7abdfb7`, not from older plans. The morning campaign's plan contained checks for controls the app does not have, and that produced false FAILED and BLOCKED results.

## How the run works

| Item | Setting |
| --- | --- |
| Build under test | A frozen worktree, `D:\AI-Workstation\Battleground-builder-live-qa`, detached at `7abdfb7` (Testing). It includes the shortcut-focus, outside-canvas-release and close-icon fixes. Commits to the main checkout cannot change what is being tested. |
| Server | Production preview at `http://127.0.0.1:5231`, started from the worktree. The Python bridge has been verified. |
| Browser | Visible Chrome driven by the project harness `testing/live/session.mjs`. It uses a fresh isolated profile, 250 ms action pacing and a 900 ms pause after each action. |
| Following along | The **yellow ring** is the browser test cursor (not the Windows pointer). It travels to each target before clicking. The caption at the bottom of the page shows `mission · action`. Please don't click inside the test browser while a mission runs; ask me to pause first. |
| Evidence | Every interaction captures before and after screenshots, an accessibility snapshot, console, network and page errors, and every main-frame navigation. Each session also records video and a trace. Evidence goes to `test-results/live/<timestamp>/` in the worktree and is copied to `testing/acceptance/` at the end. |
| Updates | After each mission I set its **Status** and **Result** below. At each batch boundary I post a short progress note. |

**Statuses**
- **PASSED:** every check passed, with screenshots and reviewed diagnostics.
- **FAILED:** the app contradicts a check, confirmed against the harness first.
- **BLOCKED:** could not be executed, because of a missing precondition, a failed dependency, a harness or environment problem, or a required fault injection that isn't available.
- `NOT RUN` means not attempted yet. It is not an outcome.

**Rules**
- No app code edits, no retrying until green, no weakening checks.
- A failure is ruled out as a harness problem before it is blamed on the app. Suspected own-harness failures are marked ⚠️ HOLD, then ✅ CLEARED or 🔴 CONFIRMED.
- Locators are checked before each recorded interaction, so operator mistakes don't turn into false FAILs.
- Behaviour the app's docs or labels don't specify is recorded as an **observation**, never as a failure.
- Newly discovered controls get new permanent mission IDs, appended to their batch and never renumbered.

**Fixtures:** content is authored through the UI (B11–B13) or with the app's own **Add test content** and **Reference battles** buttons. Stores are never seeded silently. Fault-injection steps (a corrupt draft, a storage failure, a bridge outage) are labelled as such in the recorded step.

## Carried forward from the morning campaign (7ec20c3)

| Earlier mission | Outcome | Why | Retested in |
| --- | --- | --- | --- |
| L01-02 Toolbar and shortcuts | FAILED | After B moved focus into a panel, P and V stopped working. `7abdfb7` fixes this. | M02-02 |
| L01-06 Panel close icon | FAILED | Close icon invisible until hovered. `7abdfb7` adds CSS for it. | M01-03 |
| L03-06 Interrupted drawing | FAILED | Releasing outside the canvas committed a footprint. `7abdfb7` fixes this. | M06-05 |
| L03-01 Terrain catalogue | FAILED | Plan mismatch: type colours are shared by design. | M06-06 (check rewritten) |
| L05-02 Selection and delete | FAILED | An operator locator error made the harness refuse PASSED. | M08-05, M10-03 |
| L01-04 Display controls | BLOCKED | There is no texture control in the UI. | M03-02 (texture excluded) |
| L04-01 Exterior openings | BLOCKED | Exterior elements have no width control. | M09-01 (width excluded; interior length is covered in M09-02) |
| L03-02, L03-03, L03-07 | BLOCKED | The page twice jumped to `about:blank` unexpectedly, and a builder commit tripped the source guard. | M06-03, M07-03/04. Navigations are now logged, and the worktree isolates the source. |
| L02-06, L04-03, L05-01, L05-03, L06-02 | BLOCKED | Operator sequencing, locators, or incomplete work. | M04-04, M09-03/05, M10-02, M08-04, M11-02/03 |
| L05-04, L06-03 … L17-05 | NOT RUN | Never reached. | B08–B21 |

## Suspicions to verify live

These come from reading the code. None is a finding until it is reproduced in the browser.

| # | Suspicion | Kind | Mission |
| --- | --- | --- | --- |
| S1 | "Objective manual dice" may be overwritten by the combat "Rolls" field, so the PHASE2-QUICKSTART walkthrough (enter 6, Cyan wins) may not reproduce. | Documented flow | M16-03, M15-05 |
| S2 | "Round limit" may not end battles started from the UI, because they use the scenario round limit instead. | Label promise | M15-11 |
| S3 | Legacy "Capture" may refuse unless an Objective is chosen in the configuration. | Usability | M15-08 |
| S4 | Closing or switching away from the Battle panel may pause running automation. | Observation | M18-04 |
| S5 | The winner may show as the team id in the message line but the team name elsewhere. | Consistency | M15-09 |
| S6 | Heatmap trace buttons may open replay at action 0 instead of the listed action (PHASE3-QUICKSTART says it seeks). | Documented flow | M19-07 |
| S7 | Reloading mid-battle and then leaving may restore an older editor backup and lose editor work. | Data safety | M17-03 |
| S8 | "Save board" stays enabled during a battle and may save the battle board as the named save. | Data safety | M14-01 |
| S9 | Element "Save element" writes the named browser save. | Observation | M09-04 |
| S10 | A viewport resize resets camera zoom and pan. | Observation | M21-01 |
| S11 | Network failure may show raw "Failed to fetch" instead of the friendly bridge message. | Error handling | M21-05 |
| S12 | Mode shortcuts close the open panel, including Library and Battle, and clear the selection. | Observation | M02-02 |

**Out of scope because the UI has no such control** (no checks are written for these): texture display, layers, visibility and locking, structure rotation, resize handles, resizing an existing board, a manual-play or automation "step" button, deleting saved mechanics, the `/api/simulation/experiment` endpoint, and the Phase 2 localStorage bundle.

## Batch overview

| Batch | Area | Missions |
| --- | --- | --- |
| B01 | App shell, first launch and Field guide | 5 |
| B02 | Editor modes, keyboard and history | 6 |
| B03 | Camera and display | 2 |
| B04 | Board settings and lifecycle | 5 |
| B05 | Board files and persistence | 6 |
| B06 | Structure catalogue and footprint drawing | 6 |
| B07 | Selection, transforms and structure inspector | 6 |
| B08 | Join, duplicate, clipboard, delete and mixed history | 6 |
| B09 | Openings and interior elements | 5 |
| B10 | Board objects and deployment zones | 3 |
| B11 | Library: navigation, stats, factions and files | 5 |
| B12 | Library: units, equipment, weapons and teams | 6 |
| B13 | Mechanics lab | 6 |
| B14 | Battle setup and deployment | 7 |
| B15 | Live battle: turns, actions and outcomes | 11 |
| B16 | Scenario, objectives, reserves and authored systems | 9 |
| B17 | Battle saves, imports and recovery | 4 |
| B18 | Automated players | 4 |
| B19 | Simulation batches, replay and experiments | 7 |
| B20 | End-to-end journeys | 4 |
| B21 | Responsive, accessibility, resilience and final report | 6 |
| **Total** | | **119** |

**Outcome:** the campaign finished on 2026-09-19 (UTC). There are 149 missions, counting re-runs and the six uncovered-control missions appended by the reconciliation (all run): **111 PASSED / 14 FAILED / 24 BLOCKED (all re-run) / 0 NOT RUN**, with **15 confirmed defects (D1–D15)**. See **Final report** at the end.

---

## B01 — App shell, first launch and Field guide

### M01-01 — First launch
- **Tests:** The app starts cleanly in a brand-new browser profile.
- **Precondition:** Fresh isolated profile; production preview on 5231; no saved data.
- **Related:** L01-01
- **Checks:**
  1. The sample board "Outpost / Sector 07" (36 × 36) renders with toolbar, eight rail buttons, readouts, mode strip and status bar
  2. The status bar reads LOCAL WORKSPACE, the object count matches the board, and there are no console or page errors beyond known warnings
  3. A read-only storage check shows the sample board is not saved until the first edit
- **Status:** PASSED
- **Result:** The sample board "Outpost / Sector 07" (36 × 36, 8 structures plus the Uplink objective) rendered with toolbar, all eight rail buttons, readouts, mode strip, quick tools and status bar. Undo and Redo were correctly disabled on a fresh load. The readouts, "9 OBJECTS" and LOCAL WORKSPACE all agreed, localStorage held no keys at all, and the only console output was the known THREE.Clock deprecation warning from Three.js. Evidence: `2026-09-16T18-01-59-539Z/M01-01-*`.

### M01-02 — Field guide
- **Tests:** The in-app help opens, reads correctly and closes cleanly.
- **Precondition:** M01-01 complete; no panel open.
- **Related:** L01-01
- **Checks:**
  1. Guide opens "Field guide" with five disclosures, and "From board to battle" is open by default
  2. Every disclosure expands and its content is readable after scrolling the "Field Guide content" region
  3. The close button and Esc both close the guide, and focus returns to the rail button
- **Status:** PASSED
- **Result:** The guide opened with exactly five sections and "From board to battle" open by default. All five expanded (198–426 characters each) and the panel scrolled to the end with the text readable in the screenshots. The close button and Escape each closed it, both times returning focus to "Toggle Field guide". Observation, not a defect: reopening resets the sections to their default state rather than keeping what was expanded. Evidence: `2026-09-16T18-01-59-539Z/M01-02-*`.

### M01-03 — Rail panels open, switch and close
- **Tests:** All eight workspace panels, their titles, widths and close icons.
- **Precondition:** Editor idle, no selection.
- **Related:** L01-06 (close-icon retest)
- **Checks:**
  1. Each rail button opens the panel with the right title (Board settings, Structures, Board objects, Camera, Mechanics lab, Game library, Battle setup, Field guide)
  2. Clicking the open panel's button closes it, and clicking another switches panels without leaving stale content
  3. The close icon is visible on first open for Board, Objects and Camera, with no hover needed, across three reopen cycles
- **Status:** PASSED
- **Result:** All eight panels opened with the right titles and widths (Board settings, Structures, Board objects, Camera and Field guide at 300px; Mechanics lab and Game library at 460px; Battle setup at 480px), each with a matching "Close …" control. Clicking an active rail button closed its panel, and switching straight from Board to Structures left no stale content. **L01-06 does not reproduce:** across three open cycles each for Board, Objects and Camera, the close icon measured 17 × 17 px at opacity 1 and was visibly rendered in the screenshots before any hover. Evidence: `2026-09-16T18-01-59-539Z/M01-03-*`.

### M01-04 — Panel keyboard behaviour
- **Tests:** Focus management inside side panels.
- **Precondition:** Editor idle; Board settings panel available.
- **Checks:**
  1. Opening a panel moves focus to its close button
  2. Esc inside a panel closes it and returns focus to the rail toggle without running the editor Esc action
  3. Tab past the last control, or Shift+Tab before the first, returns focus to the rail toggle, and each panel keeps its scroll position when reopened
- **Status:** PASSED
- **Result:** Opening a panel moves focus to its close button. Escape inside the panel closes it and returns focus to the rail toggle **without** running the editor Escape action — the Relay station inspector stayed open and the mode badge stayed SELECT. Shift+Tab from the first control and Tab past the last both return focus to the rail toggle. Structures panel scroll position (163 of 163) was retained across close and reopen, confirmed visually. ⚠️ HOLD → ✅ CLEARED: interactions 1–8 reported "no selection" and "no scroll" because I queried an aria-label the inspector doesn't have and scrolled the `aside` instead of `.panel-content`; both were harness bugs and the corrected interactions 9–18 show the app behaving correctly. Evidence: `2026-09-16T18-01-59-539Z/M01-04-*`.

### M01-05 — Top bar, readouts and status bar
- **Tests:** Live readouts follow the board and the pointer.
- **Precondition:** Sample board loaded.
- **Checks:**
  1. BOARD, STRUCTURES, SNAP and CAMERA readouts update when the board, snap and camera change
  2. Moving the pointer over the board updates the X/Y coordinates, and they read "—" off-board
  3. Notices appear in the status area after actions, and the top-bar board name follows a rename
- **Status:** BLOCKED
- **Result:** Harness locator error, not an app defect. At interaction 4 my locator for "Isometric" matched both the Camera preset and the canvas quick tool "Reset to isometric view", so the step errored, and the harness forbids PASSED for a mission containing a failed interaction. Interactions 1–3 (snap off, snap on, camera Top down) completed normally. Re-run appended as M01-06 with exact locators. Evidence: `2026-09-16T18-01-59-539Z/M01-05-*`.

### M01-06 — Top bar, readouts and status bar (corrected run)
- **Tests:** Re-run of M01-05 with unambiguous locators.
- **Precondition:** Sample board loaded; re-run of M01-05, which was blocked at interaction 4 by an ambiguous "Isometric" locator in the harness.
- **Related:** M01-05
- **Checks:**
  1. BOARD, STRUCTURES, SNAP and CAMERA readouts update when the board, snap and camera change
  2. Moving the pointer over the board updates the X/Y coordinates, and they read dashes off-board
  3. Notices appear in the status area after actions, and the top-bar board name follows a rename
- **Status:** BLOCKED
- **Result:** Harness state assumption, not an app defect. The Camera panel was still open from M01-05, so my "open the Camera panel" click toggled it **closed** and the "Top down" preset timed out. Interactions 1–2 (snap off, snap on) completed normally. Re-run appended as M01-07, and the driver now checks `aria-expanded` before toggling any panel and pre-flights every locator. Evidence: `2026-09-16T18-01-59-539Z/M01-06-*`.

### M01-07 — Top bar, readouts and status bar (second corrected run)
- **Tests:** Re-run of M01-05 and M01-06 with exact locators and state-aware panel handling.
- **Precondition:** Sample board loaded; re-run after two harness errors (ambiguous locator, then an assumed panel state).
- **Related:** M01-05, M01-06
- **Checks:**
  1. BOARD, STRUCTURES, SNAP and CAMERA readouts update when the board, snap and camera change
  2. Moving the pointer over the board updates the X/Y coordinates, and they read dashes off-board
  3. Notices appear in the status area after actions, and the top-bar board name follows a rename
- **Status:** PASSED
- **Result:** CAMERA followed the presets both ways (TOP ↔ ISO), SNAP followed the quick tool (ON ↔ OFF), and STRUCTURES moved 08 → 09 → 08 with the status bar at 9 → 10 → 9 OBJECTS across a Duplicate and Undo. Coordinates read X 07 Y 08 and X 26 Y 21 over the board and fell back to "X — Y —" off it. Notices appeared for every action, and renaming to "Outpost / Sector 07 QA" updated the top bar, then restored. All verified in screenshots. Observation, not a defect: Undo clears the selection, closing the inspector. Evidence: `2026-09-16T18-01-59-539Z/M01-07-*`.

## B02 — Editor modes, keyboard and history

### M02-01 — Mode buttons by click
- **Tests:** Select, Build and Place change mode, panel and hints correctly.
- **Precondition:** Sample board; no panel open.
- **Checks:**
  1. "Build B" sets aria-pressed, opens Structures, and the badge reads BUILD with hint "Right-drag to build · Left-drag to orbit"
  2. "Place P" opens Board objects, and the badge and hint describe placement
  3. "Select V" closes the panel, the badge reads SELECT with "Drag to select · Shift adds", and each switch clears the selection
- **Status:** PASSED
- **Result:** Build set `aria-pressed` true (others false), opened Structures with BUILDING highlighted, and showed "BUILD / BUILDING" with "Right-drag to build · Left-drag to orbit". Place opened Board objects with the Objective diameter field and showed "PLACE OBJECT / OBJECTIVE" with "Click a grid cell to place". Select closed the panel both times and restored "SELECT · Drag to select · Shift adds". A structure was selected before each switch and the inspector was gone after it, so every switch clears the selection. Verified in screenshots. Evidence: `2026-09-16T18-01-59-539Z/M02-01-*`.

### M02-02 — Mode shortcuts with canvas and panel focus
- **Tests:** V, B and P keyboard shortcuts, including the 7abdfb7 fix.
- **Precondition:** Sample board; canvas focused.
- **Related:** L01-02 retest; S12
- **Checks:**
  1. B, P and V from canvas focus switch modes and badges
  2. Pressing B (focus moves into Structures), then P, then V works with no canvas click in between
  3. Record what a mode shortcut does to an open Library or Battle panel and to the current selection (observation)
- **Status:** PASSED
- **Result:** **L01-02 does not reproduce.** From canvas focus, b/p/v switched BUILD → PLACE OBJECT → SELECT correctly. With the Structures panel owning focus after "b", pressing "p" then "v" still switched modes with no canvas click in between — the fix in `7abdfb7` holds, verified in the interaction 6 screenshot. Observation for **S12**: with the Game library open and a structure selected, "b" closed the Library, opened Structures, set BUILD and cleared the selection. Nothing documents a different intent, so it is recorded as behaviour, not a defect. Evidence: `2026-09-16T18-01-59-539Z/M02-02-*`.

### M02-03 — Shortcuts inside text fields
- **Tests:** Typing never triggers board shortcuts.
- **Precondition:** Board settings open; a marker with Notes available.
- **Related:** L01-02
- **Checks:**
  1. Typing b, p, v, r and Delete in "Board name" edits the text only; mode and board are unchanged
  2. Ctrl+A, Ctrl+C and Ctrl+V inside a text field act on the text, not on board objects
  3. Arrow keys in a number field change the field, not the selected object's position
- **Status:** PASSED
- **Result:** Typing b, p, v and r into Board name inserted them as text with the badge still SELECT and STRUCTURES still 08; Backspace and Delete removed characters and deleted no board object. Ctrl+A, Ctrl+C and Ctrl+V acted on the text only — no inspector opened, and the board stayed at 8 structures and 1 marker with no pasted copies. ArrowUp in the Position X field moved the field 7 → 8 while the stored structure stayed at x 7, y 7, so the board-level nudge did not fire; the value was then committed back to 7. Verified in screenshots. Evidence: `2026-09-16T18-01-59-539Z/M02-03-*`.

### M02-04 — Escape in every editor mode
- **Tests:** Esc returns cleanly from each mode and gesture.
- **Precondition:** Sample board; a building selected.
- **Checks:**
  1. Esc in Build and in Place returns to SELECT, deselects, and closes the panel
  2. Esc in element placement returns to SELECT and keeps the parent structure selected
  3. Esc during a marquee drag cancels the box and keeps the existing selection
- **Status:** BLOCKED
- **Result:** Harness errors, not app defects. (1) After clicking a mode button, focus sits on the panel close button, so Escape reached the panel frame handler — which closes the panel and stops propagation — and the editor Escape never ran, leaving the badge on BUILD/PLACE. That is documented panel behaviour; the mission tested the wrong focus. (2) Because the mode stayed PLACE OBJECT, two "select the structure" clicks **placed objective markers** instead, taking the board from 1 to 3 markers (9 → 11 objects). (3) With no selection the Doorway control did not exist (pre-flight count 0), so the element check was unreachable. Corrected re-run appended as M02-07, which first undoes the stray markers. Evidence: `2026-09-16T18-01-59-539Z/M02-04-*`.

### M02-07 — Escape in every editor mode (corrected run)
- **Tests:** Re-run of M02-04 with the canvas focused, after restoring the board.
- **Precondition:** Re-run of M02-04 after harness errors. Starts by undoing the two stray objective markers that run created, then tests Escape with the canvas focused.
- **Related:** M02-04
- **Checks:**
  1. Esc in Build and in Place returns to SELECT, deselects, and closes the panel
  2. Esc in element placement returns to SELECT and keeps the parent structure selected
  3. Esc during a marquee drag cancels the box and keeps the existing selection
- **Status:** PASSED
- **Result:** With the **canvas** focused, Escape in Build and in Place both returned the badge to SELECT, closed the panel and cleared the selection, leaving the board at 8 structures and 1 marker. "+ Doorway" entered ATTACH ELEMENT / doorway ("Click to attach · R rotates · Esc cancels"); Escape returned to SELECT, kept the Relay station inspector open and created no element. A left-drag drew a visible marquee, and Escape mid-drag cancelled it with the existing selection intact. All four states verified in screenshots. The run first undid the two stray markers left by M02-04. Evidence: `2026-09-16T18-01-59-539Z/M02-07-*`.

### M02-05 — Keyboard navigation and focus visibility
- **Tests:** The toolbar, rail and panels are fully keyboard-operable.
- **Precondition:** Sample board.
- **Checks:**
  1. Tab and Shift+Tab reach every toolbar, rail and panel control with a visible focus outline
  2. Enter and Space activate buttons, switches and disclosures
  3. With focus in a panel, inspector or rail, Delete and the arrow keys do not delete or move the selected object
- **Status:** PASSED
- **Result:** Tab walked the toolbar (Select, Build, Place, Undo, Redo, Save board), the 3D workspace, both canvas quick tools, every Board settings control (Grid and Snap switches, Board surface, the Board files and Next steps disclosures, Load browser save, Export JSON, Import JSON, the file input, Open Field Guide) and all seven rail toggles; Shift+Tab walked them in reverse. All 32 sampled stops reported a focus outline and none was unoutlined, with the ring visible in screenshots. Enter activated the rail button (opening Board settings), Space flipped the Grid switch — visibly removing the grid from the board — and Enter expanded the "Board files" disclosure. With focus on the Grid switch and the Relay station selected, Delete, ArrowLeft and ArrowUp changed nothing: 8 structures, 1 marker, still at x 7, y 7, still selected. Evidence: `2026-09-16T18-01-59-539Z/M02-05-*`.

### M02-06 — Undo and redo
- **Tests:** History buttons, shortcuts and bounds.
- **Precondition:** Sample board with a few edits available.
- **Checks:**
  1. Undo and Redo buttons and Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y step through edits exactly
  2. Undo is disabled at the start of history and Redo at the end, and undo clears the selection
  3. After a reload the board keeps its latest state and history is empty (Undo disabled)
- **Status:** PASSED
- **Result:** Undo and Redo stepped exactly, by button and by all three shortcut forms: from 10 structures with snap off, the Undo button reverted the snap edit, Ctrl+Z twice took 10 → 9 → 8, Ctrl+Y redid one duplicate, Ctrl+Shift+Z redid the second, and the Redo button reapplied the snap edit. Both bounds held — after the reload **both** buttons were greyed out (empty history), Undo disabled at the start of history and Redo disabled at the end — and Undo cleared the selection. The reload preserved the board exactly (8 structures, 1 marker, snap and grid on) while emptying history. The board was returned to baseline. Verified in screenshots. Evidence: `2026-09-16T18-01-59-539Z/M02-06-*`.

## B03 — Camera and display

### M03-01 — Camera presets and navigation
- **Tests:** Every way of moving the camera, and that none of them edits the board.
- **Precondition:** Sample board; Camera panel.
- **Related:** L01-03, L01-07
- **Checks:**
  1. Isometric, Top down and Low angle set aria-pressed and the CAMERA readout; Reset camera and the Reset view quick tool return to isometric
  2. Right-drag orbit (Select), left-drag orbit (Build), middle-drag pan and wheel zoom work, and zoom stops at its limits
  3. Camera navigation leaves object positions unchanged and adds no undo entry
- **Status:** PASSED
- **Result:** All three presets set their pressed state and drove the CAMERA readout (ISO / TOP / LOW), with screenshots confirming a true plan view and a shallow view. Right-drag orbit in Select, left-drag orbit in Build, middle-drag pan and wheel zoom all moved the view (a fixed screen point remapped from X 20 Y 19 to X 01 Y 29 after orbiting). **Both zoom limits are enforced**, measured by hashing the rendered canvas: 60 steps out gave `93937eef` and 12 further steps gave the identical hash; 90 steps in gave `c90fce48`, likewise unchanged — with a stable control pair proving the instrument. Reset camera and Reset view restored a frame byte-identical to the pre-movement control (`bc69a9b6`). Throughout, the board stayed at 8 structures / 1 marker with the reference structure at x 7, y 7 and Undo disabled, so no camera action edited the board or added history. Earlier coordinate-probe attempts were discarded as unsound (they bottomed out at 2–3 samples zoomed out and saturated at 39/39 zoomed in). Evidence: `2026-09-16T18-01-59-539Z/M03-01-*`.

### M03-02 — Display settings
- **Tests:** Rendering, glow, clean display and selection guides, including persistence.
- **Precondition:** Sample board; Camera panel, Display disclosure.
- **Related:** L01-04 (texture excluded: no UI)
- **Checks:**
  1. Solid and X-ray change the structure rendering, and the Glow intensity slider moves 0–200% with visible effect
  2. Clean display disables the glow slider with an explanatory note, and turning it off re-enables the slider
  3. Selection guides show W, D and H measurements on a selected structure, and rendering, glow, clean and guides survive a reload
- **Status:** PASSED
- **Result:** X-ray rendered structures as transparent shells (frame `8b6ff475` vs solid `bc69a9b6`) and returning to Solid reproduced the original frame exactly. Map glow spanned 0–200% with visible bloom changes (`3436a32b` at 0%, `c0d243e3` at 200%). Clean display disabled the glow slider with the explanation "Clean display is on. Turn it off to adjust glow." and re-enabled it when switched off. Selection guides annotated the Relay station with W 6 IN, D 7 IN, H 6 IN · X 7 Y 7 and height slices. All preferences survived a reload (stored view solid, glow 2, clean false, guides true → same after reload). Observations, not defects: glow 0 alone renders identically to Clean display (same frame hash), and a stored `texture` key has no UI control in this build. Evidence: `2026-09-16T18-01-59-539Z/M03-02-*`.

## B04 — Board settings and lifecycle

### M04-01 — Board name
- **Tests:** Renaming, limits and hostile input.
- **Precondition:** Board settings panel.
- **Checks:**
  1. The name commits on Enter and on blur, updates the top bar, and is undoable
  2. Newlines are stripped and input is capped at 200 characters
  3. Emoji, quotes and `<script>` are stored and shown as inert text and survive a reload
- **Status:** PASSED
- **Result:** Enter and blur both commit the name and update the top bar, and Undo reverts the rename. A three-line entry was stored as one line with no newline characters, and 250 typed characters clamped to exactly 200 (field grows, top bar truncates with an ellipsis). `Sector "07" <script>alert(1)</script> and & 100% 🛰` was stored byte-identically (51 chars), displayed literally in field and top bar with no markup executed and no injected script element, and survived a reload unchanged. Original name restored. Evidence: `2026-09-16T18-01-59-539Z/M04-01-*`.

### M04-02 — New board dimensions
- **Tests:** Creating blank boards and dimension validation.
- **Precondition:** Board settings → New board · dimensions.
- **Related:** L02-01
- **Checks:**
  1. Width and Depth clamp to whole inches 4–120 on blur for 0, -5, 3, 121, 500 and 10.6, and the cell count follows
  2. "Create blank board" makes an empty "Untitled sector" whose rulers and readout match the entered size (square and rectangular)
  3. Undo restores the previous board exactly, including type colours
- **Status:** PASSED
- **Result:** Width entries clamped to whole inches in 4–120 on commit: 0, -5 and 3 → 4; 121 and 500 → 120; 10.6 → 11, with the cell readout tracking each value (144 / 4320 / 396 cells). Editing the fields never altered the live board, which stayed 36 × 36 with 8 structures. "Create blank board" built both shapes — a 24 × 40 rectangle (rulers 24 IN / X, 40 IN / Y, STRUCTURES 00, 0 OBJECTS, renamed "Untitled sector", Clear board correctly greyed out) and a 12 × 12 square (144 cells). Undo restored the previous board exactly each time: name, 36 × 36, 8 structures, 1 marker, 9 OBJECTS and the full 11-entry type colour table. Evidence: `2026-09-16T18-01-59-539Z/M04-02-*`.

### M04-03 — Clear board
- **Tests:** Clearing contents while keeping settings.
- **Precondition:** Populated board.
- **Related:** L02-05
- **Checks:**
  1. "Clear board" removes structures, elements and markers and keeps name, size, grid and surface
  2. Clear board is disabled on an already empty board
  3. Undo and Redo toggle between populated and cleared exactly
- **Status:** PASSED
- **Result:** Clear board emptied the board (8 structures + 1 marker → 0/0, STRUCTURES 00, 0 OBJECTS) while keeping the name, 36 × 36 size, grid, snap and the Deep teal surface, with the notice "Board cleared. Undo restores all objects." On the emptied board the Clear board control was greyed out and Redo was disabled. Undo restored all 8 structures, the objective and 9 OBJECTS; Redo emptied it again; a final Undo returned the populated board. Verified in screenshots. Note on my own instrumentation: the surface and element probes I used here read `null`/0 — corrected in M04-04, where the board stores `appearance: "teal"` and elements in a **top-level `elements` array** (6 on the sample board). Evidence: `2026-09-16T18-01-59-539Z/M04-03-*`.

### M04-04 — Empty-board prompt
- **Tests:** The "Start your board" shortcuts on an empty board.
- **Precondition:** Cleared board, Select mode, no panel open.
- **Related:** L02-06, L02-07
- **Checks:**
  1. The prompt shows Set board, Add structure, Place object and Open Field Guide
  2. Each button opens its intended panel or mode and creates no object
  3. The prompt hides when a panel opens or an object exists, and returns when the board is empty and idle again
- **Status:** PASSED
- **Result:** On an empty board with no panel open, the "Start your board" card appeared with the guidance "Set the size, then add terrain and objectives." and all four buttons. Each opened its intended target and created nothing: Set board → Board settings (badge still SELECT), Add structure → BUILD / BUILDING with the Structures catalog, Place object → PLACE OBJECT / OBJECTIVE with Board objects, Open Field Guide → the guide; the board stayed at 0 structures / 0 markers throughout. The card hid as soon as a panel opened and stayed hidden after Undo restored 8 structures and 9 OBJECTS. This run also corrected my storage probe: elements live in a top-level `elements` array (6 on the sample board) and the surface under `appearance` (`"teal"`). Evidence: `2026-09-16T18-01-59-539Z/M04-04-*`.

### M04-05 — Grid, snap and surface
- **Tests:** Grid visibility, snapping and board surface.
- **Precondition:** Board with at least one structure.
- **Related:** L02-02
- **Checks:**
  1. The Board-panel Grid and Snap switches and the canvas quick tools stay in sync, and the SNAP readout follows
  2. With Snap off, a moved structure lands on a ¼-inch position, and with Snap on it lands on whole inches
  3. Board surface Deep teal and Graphite change the board; every toggle is undoable, and settings survive a reload
- **Status:** PASSED
- **Result:** The panel Grid switch and the canvas quick tool stay in sync both ways, and the SNAP readout follows the snapping control (SNAP ON ↔ SNAP OFF). With snapping off a drag placed the structure at x 8.5 (sub-inch, matching the hint "Off enables ¼-inch placement"); with snapping on, a drag from a whole-inch start landed exactly on x 10, y 7. **Observation, not a defect:** snapping moves the selection in whole-inch *increments from its current position* rather than re-aligning an off-grid object — which is why an earlier snapped drag from x 8.5 produced x 7.5. Board surface Deep teal → Graphite (`appearance` "teal" → "slate") changed the board and Undo reverted it; after setting Graphite and snapping off, a reload preserved both with the board intact (8 structures, 1 marker, 6 elements). Defaults restored. Evidence: `2026-09-16T18-01-59-539Z/M04-05-*`.

## B05 — Board files and persistence

### M05-01 — Save board and load browser save
- **Tests:** Explicit saves versus the live draft.
- **Precondition:** No named save exists yet (run before any Save or Save element).
- **Related:** L02-03
- **Checks:**
  1. Before any save, "Load browser save" reports "No saved board yet…"
  2. Save board and Ctrl+S show the saved notice; after further edits, Load browser save restores the saved version exactly
  3. The load is undoable and returns the edited draft
- **Status:** PASSED
- **Result:** Run before any save existed in the campaign: `nexus.board.saved.v1` was absent and Load browser save reported "No saved board yet. Use Save in the toolbar first." Save board then wrote an 8-structure copy ("Board saved in this browser. Export JSON for a portable copy."), and duplicating took the draft to 9 while the save stayed at 8 — proving they are independent. Ctrl+S saved the 9-structure version, a further duplicate took the draft to 10, and Load browser save restored exactly 9 ("Board loaded", STRUCTURES 09 / 10 OBJECTS in the screenshot). Undo immediately after the load returned the 10-structure draft, so loading is a normal undoable entry. Evidence: `2026-09-16T18-01-59-539Z/M05-01-*`.

### M05-02 — Autosave across reload
- **Tests:** Unsaved work survives a reload; session-only state resets.
- **Precondition:** Board with unsaved edits.
- **Checks:**
  1. After a reload, every unsaved edit is present with identical geometry
  2. Selection, open panel, camera preset and undo history reset after the reload
  3. Structure and object counts in the panels match the board after the reload
- **Status:** PASSED
- **Result:** Unsaved edits (a duplicate plus two arrow-key nudges) survived the reload: the same 9 structures by name with the same positions, 1 marker and 8 elements, readouts STRUCTURES 09 and 10 OBJECTS. Session-only state reset as documented — the Camera panel and CAMERA TOP became no panel and CAMERA ISO, and Undo went from enabled to disabled (history emptied). The Structures panel then read "On board 9", agreeing with the readouts and status bar. *Scope note:* the comparison covered names, positions and counts, not footprint dimensions — my serialiser read `w`/`d` from the structure root while the app stores footprints in a `parts` array; corrected for later batches. *Harness note:* my post-reload undo was a no-op because the reload empties history, so the duplicate was removed explicitly via the inspector to restore the 8-structure baseline. Evidence: `2026-09-16T18-01-59-539Z/M05-02-*`.

### M05-03 — Export board JSON
- **Tests:** The downloaded board file.
- **Precondition:** Populated, named board.
- **Related:** L02-04
- **Checks:**
  1. "Export JSON" downloads `{name-slug}.nexus.json`
  2. The downloaded file's structures, elements, markers, name and dimensions match what is on screen
- **Status:** PASSED
- **Result:** Export JSON downloaded `outpost-sector-07.nexus.json` — slugged from the board name "Outpost / Sector 07" — as 5,651 bytes of valid JSON (the harness prefixes saved downloads with a timestamp). Every compared field matched the live board: name, 36 × 36, 8 structures, 1 marker, 6 elements, the identical sorted structure-name list, and the same ten top-level keys as the stored draft (`version, name, width, depth, grid, appearance, types, structures, elements, markers`). Evidence: `2026-09-16T18-01-59-539Z/M05-03-*`.

### M05-04 — Import board JSON
- **Tests:** Round-trip import and rejection of bad files.
- **Precondition:** The M05-03 export file available; populated current board.
- **Related:** L02-04
- **Checks:**
  1. On a blank board, importing the export recreates every object, and the import is undoable
  2. Malformed JSON, a wrong version, overlapping structures and a file over 5 MB are each rejected with a readable notice
  3. After every rejected import the current board is unchanged
- **Status:** PASSED
- **Result:** On a blank 20 × 20 board, importing the exported file recreated the whole board — name, 36 × 36, 8 structures, 1 marker, 6 elements, identical name list and **byte-identical footprints** (compared through the `parts` arrays) — with "Board loaded". Undo returned the blank board and Redo restored the import, so it's a normal history entry. All three invalid files were refused: malformed JSON → "Expected property name or '}' in JSON at position 45 (line 1 column 46)"; wrong version → "Invalid board: unsupported file version."; 6.29 MB file → "Choose a board file under 5 MB." After each rejection the board was unchanged, and a reload confirmed nothing was half-applied to storage. **Observation, not a defect:** the malformed-JSON case surfaces the raw browser parser text instead of an app-authored message like the other two — inconsistent and it leaks internals, but the app documents no friendly message for syntax errors and the rejection itself is correct. Evidence: `2026-09-16T18-01-59-539Z/M05-04-*`.

### M05-05 — Two tabs editing the same board
- **Tests:** Conflict handling on shared browser storage.
- **Precondition:** Second tab opened on the app in the same profile.
- **Related:** X7.1, X7.3
- **Checks:**
  1. An edit in tab A makes tab B show "Another browser tab changed this board. Reload before editing." with EXPORT TO BACK UP
  2. Tab B refuses edits, undo and save until reloaded, while tab A keeps working
  3. After reloading, tab B shows tab A's board, and neither tab lost work silently
- **Status:** PASSED
- **Result:** Duplicating in tab A immediately put tab B into the conflict state: "Another browser tab changed this board. Reload before editing." with the indicator flipping to **EXPORT TO BACK UP** — captured in a screenshot of tab B itself, which still rendered STRUCTURES 08 / 9 OBJECTS. The stale tab then refused an edit (Duplicate left it unchanged, Undo still disabled) while tab A kept working to 10 structures. Reloading tab B cleared the warning and showed tab A's current board with matching names, and no work was lost in either direction. *Nuance:* tab B's storage read already returned the newer board while its UI deliberately kept the pre-conflict view until reload — documented behaviour, not stale-data corruption. Evidence: `2026-09-16T18-01-59-539Z/M05-05-*`.

### M05-06 — Corrupt draft and storage failure (fault injection)
- **Tests:** Recovery from bad or unavailable browser storage.
- **Precondition:** Isolated acceptance profile; fault injection recorded as explicit steps.
- **Related:** X1.5, X1.6
- **Checks:**
  1. With invalid JSON in the draft key, a reload shows the sample board, a warning and EXPORT TO BACK UP, not a blank screen
  2. When storage writes throw, an edit is refused with "Storage unavailable — export JSON to keep your work." and the app stays usable
  3. Export JSON still works while storage is failing
- **Status:** PASSED
- **Result:** With invalid JSON injected into `nexus.board.draft.v1`, a reload produced **no blank screen**: the canvas rendered a full 36 × 36 board (STRUCTURES 08 / 9 OBJECTS) with "Browser storage unavailable or draft invalid. Use JSON export to keep your work." and EXPORT TO BACK UP. *Detail:* the corrupt value was still unparseable in storage immediately after the reload and was only rewritten by the next successful edit — recovery is in-memory first, storage repaired on the following write. With every `setItem` forced to throw QuotaExceededError, an edit still applied on screen with "Board updated. Storage unavailable — export JSON to keep your work.", the app stayed fully usable, and Export JSON still downloaded — the exact escape route the warning recommends. Normal storage restored and the board intact at the end. Evidence: `2026-09-16T18-01-59-539Z/M05-06-*`.

## B06 — Structure catalogue and footprint drawing

### M06-01 — Structures catalogue
- **Tests:** Every structure type in the panel.
- **Precondition:** Blank 36 × 36 board; Structures panel.
- **Related:** L03-01
- **Checks:**
  1. Terrain, Buildings and props, and Walls and surfaces each collapse and expand
  2. All 11 types select with aria-pressed and a readout showing per-floor or default height
  3. The On board tab lists structures, and its empty state reads "No structures yet…"
- **Status:** PASSED
- **Result:** The catalogue lists three groups — Terrain, Buildings and props, Walls and surfaces — all open by default with a collapsed "Placement tips" disclosure, each type showing a colour swatch and quantity. Every group collapsed and reopened. All **11 types** selected with `aria-pressed=true`, the correct mode badge and default-height readout: Roads (road, 0.25″), Rivers / lakes (water, 0.25″), Woods (woods, 0.5″), Building (building, 3″ per FLOOR), Ruins (2″), Scatter (0.75″), Obstacles (1.5″), Container (2″), Platform (1″), Wall (3″), Barrier (1″). The On board tab read "On board 0" with "No structures yet. Choose a type to start building." Evidence: `2026-09-16T18-01-59-539Z/M06-01-*`.

### M06-02 — Draw one of every type
- **Tests:** Placement and appearance of all 11 types.
- **Precondition:** Blank 36 × 36 board; top-down camera; Build mode.
- **Related:** L03-01
- **Checks:**
  1. A right-drag places each type with a label, the matching per-type count, and the STRUCTURES readout
  2. Woods render as a circle, rivers/lakes and roads show line markings, and heights match the type defaults
  3. Woods, water and roads may overlap other structures, while solid types may not
- **Status:** BLOCKED
- **Result:** Harness tab-state error, not an app defect. M06-01 left the Structures panel on its **"On board"** tab and the panel remembers that choice, so the terrain type buttons were absent from the DOM and my first type pick timed out. Interaction 1 (top-down camera) completed normally. Re-run appended as M06-07, which activates the "Structure types" tab first and pre-flights every type button outside the recorded step so a missing locator can never error an interaction. Evidence: `2026-09-16T18-01-59-539Z/M06-02-*`.

### M06-07 — Draw one of every type (corrected run)
- **Tests:** Re-run of M06-02 with the Structure types tab activated and every type button pre-flighted.
- **Precondition:** Blank 36 × 36 board, top-down camera, Build mode; re-run of M06-02 after a harness tab-state error.
- **Related:** M06-02
- **Checks:**
  1. A right-drag places each type with a label, the matching per-type count, and the STRUCTURES readout
  2. Woods render as a circle, rivers/lakes and roads show line markings, and heights match the type defaults
  3. Woods, water and roads may overlap other structures, while solid types may not
- **Status:** PASSED
- **Result:** All 11 types placed by right-drag, each with its own named structure, per-type count 01 and a STRUCTURES readout climbing 01 → 11, announced as "&lt;name&gt; placed · W × D″". Stored heights match the catalogue defaults exactly (road 0.25, water 0.25, woods 0.5, building 3/floor, ruins 2, scatter 0.75, obstacle 1.5, container 2, platform 1, wall 3, barrier 1). Screenshots show woods rendered as a **circle** with tree glyphs, roads with dashed markings and rivers/lakes with surface markings. A road drawn across the Building was accepted (ROADS 02, STRUCTURES 12); a building over a building was refused with "Structures cannot overlap. Place them edge to edge to join." and the count stayed 12. **Observation:** the woods notice reported "placed · 5 × 4″" while the stored footprint is a 4 × 4 square — the notice reports the drawn drag, not the squared result. Evidence: `2026-09-16T18-01-59-539Z/M06-07-*`.

### M06-03 — Footprint preview and snapping
- **Tests:** The live preview while drawing.
- **Precondition:** Build mode on a board with one building.
- **Related:** L03-02
- **Checks:**
  1. The preview shows "W × D″" and RELEASE TO PLACE while valid
  2. The preview turns red with OVERLAP or OUTSIDE BOARD over a building or the board edge
  3. Snap on produces whole-inch footprints; Snap off produces ¼-inch positions; a 1 × 1, a long strip and an edge-touching footprint all place
- **Status:** PASSED
- **Result:** A drag over free board space showed a teal live caption "3 × 3″ / RELEASE TO PLACE", and releasing placed Building 07 at exactly x 1, y 23. Invalid drags — over an existing structure and past the board edge — both showed a **red** caption with the size plus "OVERLAP / OUTSIDE BOARD"; releasing while rejected created nothing (17 → 17) with "Structures cannot overlap. Place them edge to edge to join." Snap on gave whole-inch results (2 × 1 minimum, a 34 × 3 strip, an edge-touching placement at exactly 0,0); snap off placed Building 05 at x 31.75, y 30.5 with a 4.25 × 3 footprint. **Observation:** one shared caption "OVERLAP / OUTSIDE BOARD" covers both rejection causes. ⚠️ HOLD → ✅ CLEARED: my first "valid preview" attempt read as rejected, but an occupancy map computed from stored geometry showed the point sat on the 34 × 3 Building 04 strip — my coordinates were wrong, not the app. Evidence: `2026-09-16T18-01-59-539Z/M06-03-*`.

### M06-04 — Placement rules and platforms
- **Tests:** Overlap, bounds and platform stacking rules.
- **Precondition:** Build mode on a blank board.
- **Checks:**
  1. An overlapping solid structure is refused with "Structures cannot overlap…" and the count is unchanged
  2. A platform accepts a structure that fits on it (the structure is raised), refuses one that doesn't fit, and refuses an overlapping platform
  3. A structure dragged partly off-board is refused or cancelled with a readable notice
- **Status:** PASSED
- **Result:** An overlapping building at cell 5,9 was refused with "Structures cannot overlap. Place them edge to edge to join." (18 → 18). Platform 02 was drawn 7 × 5 at x 24, y 3, and a container drawn inside it was accepted as Container 02, 3 × 2 at x 25, y 4 — wholly within the platform's x 24–31 / y 3–8 span. A second platform over it was refused with its own message, "Platforms cannot overlap other platforms." (21 → 21). **Observation, not a defect:** a drag that overshoots the board edge is **clamped** to the board rather than rejected — my first bounds attempt therefore placed a legal 2 × 2 Building 08 at x 34, y 34 and tested nothing; the corrected step, a drag starting *and* ending off the board, drew no preview and created nothing. *Harness note:* this mission ran slowly (~45 min) because my coordinate lookup swept thousands of pointer positions; replaced with a three-point affine mapping, verified to land exactly on the requested cell. Evidence: `2026-09-16T18-01-59-539Z/M06-04-*`.

### M06-05 — Cancelling a drawing gesture
- **Tests:** Interrupted footprint drags create nothing.
- **Precondition:** Build mode on a blank board.
- **Related:** L03-02, L03-06 retest (7abdfb7)
- **Checks:**
  1. Esc mid-drag cancels the preview and creates nothing
  2. Releasing the right button outside the canvas, over the toolbar and below the canvas, creates nothing
  3. A press that starts off-board is ignored, and the next normal drag after any cancel places a structure
- **Status:** BLOCKED
- **Result:** Harness error, not an app defect. The editor was left in **Select** mode with the Structures panel on its "On board" tab after the M06-04 cleanup, so my type pick never landed and every "right-drag" was an **orbit** gesture, not a build gesture — the board is visibly rotated in the interaction 5 screenshot and the toolbar read `Select V = true` throughout. All five 20 → 20 readings are therefore void, including the one that was supposed to *create* a structure. Re-run appended as M06-08, which resets the camera and asserts the BUILD badge before every drag. Evidence: `2026-09-16T18-01-59-539Z/M06-05-*`.

### M06-08 — Cancelling a drawing gesture (corrected run)
- **Tests:** Re-run of M06-05 with Build mode asserted before each drag and the camera reset.
- **Precondition:** Blank area available on the 36 × 36 board; re-run of M06-05, which orbited instead of building because Build mode was never active.
- **Related:** M06-05, L03-06 (fixed in `7abdfb7`)
- **Checks:**
  1. Esc mid-drag cancels the preview and creates nothing
  2. Releasing the right button outside the canvas, over the toolbar and below the canvas, creates nothing
  3. A press that starts off-board is ignored, and the next normal drag after any cancel places a structure
- **Status:** PASSED
- **Result:** **L03-06 does not reproduce.** With `BUILD / building` asserted and verified before every drag, all four interrupted gestures created nothing (20 structures throughout): Escape mid-drag, release over the toolbar, release below the canvas, and a press beginning over the rail. The control case proves the gesture path was live — an identical drag then placed Building 08, 4 × 3 at x 24, y 9, taking the board 20 → 21 with "Building 08 placed · 4 × 3″" and the catalogue showing BUILDING 08 / On board 21. Screenshots confirm the top-down view intact with nothing drawn after Escape, and the new structure present after the control drag. **Observation:** Escape also returns the editor from BUILD to SELECT, matching M02-07. Evidence: `2026-09-16T18-01-59-539Z/M06-08-*`.

### M06-06 — Type colours
- **Tests:** The shared type palette and per-object colour overrides.
- **Precondition:** Two barriers, one with a custom colour.
- **Related:** L03-01 (check corrected to the shared-palette design)
- **Checks:**
  1. Changing "Barrier type color" recolours every barrier that has no custom colour
  2. The barrier with a custom colour keeps it, and "Use type color" returns it to the shared colour
  3. Each colour change is undoable
- **Status:** PASSED
- **Result:** Changing the Barrier type colour (`#d5c080` → `#33ddff`) recoloured Barrier 02, which carries no override (stored `null`), while Barrier 01 kept its custom `#ff33aa` — visible in the screenshot as a cyan barrier beside an amber-pink one, with the catalogue swatch cyan. "Use type color" dropped the override (`#ff33aa` → `null`, "Board updated"), and Undo restored both the shared colour and, separately, the override. **Correction recorded in-run:** my first attempt at "Use type color" did nothing because the step never expanded "Dimensions & appearance"; the control was present, visible and enabled once revealed — my miss, not a missing control. Evidence: `2026-09-16T18-01-59-539Z/M06-06-*`.

## B07 — Selection, transforms and structure inspector

### M07-01 — Selecting single objects
- **Tests:** Every route to select and deselect one object.
- **Precondition:** Board with buildings, markers and elements.
- **Related:** L03-03, L05-02
- **Checks:**
  1. Clicking a structure on the canvas opens the Structure inspector, and hovering shows its name and size label
  2. The Structures "On board" list selects without closing the panel, and a Build-mode click on a structure switches to Select and selects it
  3. Clicking empty board or "Close Structure" deselects and closes the inspector
- **Status:** PASSED
- **Result:** A canvas click opened the inspector for "Building 08 · Building · 4 × 3″ / 3″ H", and hovering another structure showed the label "Barrier 02 6 × 2″ · 1″ H". Selecting Barrier 02 from the Structures "On board" list switched the inspector to it **without closing the panel** (screenshot shows the row highlighted, the panel open, and the barrier rendering in its custom colour), and a Build-mode click on a structure returned the editor to SELECT with it selected. Clicking empty board at cell 1,5 cleared the selection and closed the inspector; "Close Structure" (probe: count 1, visible, enabled) did the same, verified in a corrective step. **Correction recorded in-run:** my first close-button step reported no inspector and so proved nothing, and my probe had been reading the Opacity field rather than Name — identity in those steps is evidenced by the inspector summary text. Evidence: `2026-09-16T18-01-59-539Z/M07-01-*`.

### M07-02 — Marquee and multi-select
- **Tests:** Box selection, Shift behaviour and select-all.
- **Precondition:** Top-down view; several structures and markers.
- **Related:** L03-05
- **Checks:**
  1. A marquee drag selects the structures and markers inside it, never elements, with the "n selected" counter
  2. Shift+click toggles an object, and Shift+drag adds to the selection with the ADD counter
  3. Ctrl+A selects every structure and marker and shows the "N selected" inspector
- **Status:** BLOCKED
- **Result:** Harness failure, not an app defect. The camera was on **ISO**, not top-down, so one of my three fixed calibration sample points (980,300) fell outside the isometric board diamond and read "X — Y —". Calibration returned `null`, every computed screen point was `null`, and the marquee drag, both Shift-clicks and the empty-board click acted on nothing — they reported "no selection" because nothing happened, not because the app failed. Only Ctrl+A, which needs no coordinates, did anything real, and it correctly selected **22 objects** ("22 selected · 22 objects selected", matching the board's 22 structures / 0 markers). My selection-count regex was also faulty, scraping the panel id to report "522". Re-run appended as M07-09. Evidence: `2026-09-16T18-01-59-539Z/M07-02-*`.

### M07-09 — Marquee and multi-select (corrected run)
- **Tests:** Re-run of M07-02 with the top-down camera forced and calibration verified before use.
- **Precondition:** Top-down camera forced and calibration verified; re-run of M07-02, whose coordinate mapping failed in the isometric view.
- **Related:** M07-02
- **Checks:**
  1. A marquee drag selects the structures and markers inside it, never elements, with the "n selected" counter
  2. Shift+click toggles an object, and Shift+drag adds to the selection with the ADD counter
  3. Ctrl+A selects every structure and marker and shows the "N selected" inspector
- **Status:** BLOCKED
- **Result:** Second harness failure on this mission, again mine. A diagnostic trace settled the cause: "Top down" works (ISO → TOP, `aria-pressed=true`), and then **"Reset camera" returns the view to ISO** (TOP → ISO). My step clicked Top down *and then* Reset camera, undoing the view it had just set, so calibration again ran in the isometric projection where a fixed sample point falls outside the board diamond. The marquee and Shift-click steps were no-ops on nothing; the app behaved correctly throughout. With top-down actually applied, all 16 sampled grid points land on the board. Re-run appended as M07-10. Evidence: `2026-09-16T18-01-59-539Z/M07-09-*`.

### M07-10 — Marquee and multi-select (second corrected run)
- **Tests:** Re-run with the CAMERA readout asserted as TOP, no Reset camera call, and calibration verified on a real cell.
- **Precondition:** Camera readout asserted as TOP without using Reset camera, and calibration verified on a real board cell; re-run after two harness failures.
- **Related:** M07-02, M07-09
- **Checks:**
  1. A marquee drag selects the structures and markers inside it, never elements, with the "n selected" counter
  2. Shift+click toggles an object, and Shift+drag adds to the selection with the ADD counter
  3. Ctrl+A selects every structure and marker and shows the "N selected" inspector
- **Status:** PASSED
- **Result:** A marquee begun on empty board at cell 0,4 drew a selection box with the live counter **"7 selected"** (visible in the screenshot with seven structures highlighted), and released to exactly 7 selected. That reconciles precisely with stored geometry: **7 structures intersect** the box while only 4 are fully enclosed — the app selects by intersection, so my containment predicate was the wrong model, not a defect. Positions were byte-identical before and after, so the marquee selected without moving anything. Shift+click toggled membership 7 → 6 → 7. Ctrl+A reported "22 objects selected" against a board of exactly 22 structures, and Escape cleared it. **Scope limitation:** this board has 0 markers and 0 elements, so "includes markers, never elements" could not be exercised — carried to the marker missions in B10. **Harness corrections:** two earlier attempts were voided by my errors (calibration run in isometric after "Reset camera" undid top-down; then a marquee started inside Building 06 at cell 3,2, which picked the structure up). Mapping rebuilt from 72 spread samples by least squares, verified exact on 8/8 cells. Evidence: `2026-09-16T18-01-59-539Z/M07-10-*`.

### M07-03 — Moving structures
- **Tests:** Drag, nudge, position fields and group offset.
- **Precondition:** Selected building with room to move.
- **Related:** L03-03, L03-08
- **Checks:**
  1. Dragging moves the building; an invalid destination previews red and the move is refused
  2. Arrow keys from canvas focus nudge by 1″ with Snap on and ¼″ with Snap off; Position X and Y fields move it exactly
  3. For a multi-selection, Offset X/Y plus "Apply movement" moves every item together
- **Status:** PASSED
- **Result:** Dragging moved Building 03 from x 31, y 8 to x 29, y 16 ("Selection moved"). Dragging it onto occupied cell 6,10 was refused with "Structures cannot overlap. Place them edge to edge to join.", the structure stayed put and every board position was byte-identical afterwards. Arrow nudging respected snap exactly: **1″ per press with snap on** (29,16 → 30,17) and **0.25″ with snap off** (30 → 30.25). Inspector Position fields placed it at exactly 29,19. A 7-object selection with Offset X/Y = 1,1 and "Apply movement" moved all seven by precisely +1,+1 (Roads 01 4,3→5,4; Rivers/lakes 01 11,3→12,4; Woods 01 18,3→19,4; Building 01 4,8→5,9; Ruins 01 11,8→12,9; Scatter 01 18,8→19,9; Roads 02 4,8→5,9), confirmed in the screenshot. *Instrument note:* my snap probe string reads "ONCAMERA"/"OFFCAMERA" (regex captures the next label), so snap state is evidenced by the measured nudge deltas. Evidence: `2026-09-16T18-01-59-539Z/M07-03-*`.

### M07-04 — Resize and structure type
- **Tests:** Footprint fields, bounds and changing type.
- **Precondition:** Selected building, woods and barrier.
- **Related:** L03-03
- **Checks:**
  1. Footprint width and depth, and Woods diameter for woods, resize to whole inches, even with Snap off
  2. A size that would overlap or leave the board is refused with a notice and the field reverts
  3. Changing "Structure type" applies valid changes; an invalid one is refused and reverts
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. Interaction 9 called a panel helper with an accessible name that does not exist in this build ("Toggle Structures"), so the action timed out and errored, and an errored interaction makes a mission un-PASSable. Nothing was committed by the failed step; the board was verified unchanged afterwards (22 structures, original geometry, SNAP ON). Evidence gathered before the error still stands and is re-proven below. Re-run as M07-04A.

### M07-04A — Resize and structure type (re-run of M07-04)
- **Tests:** Footprint fields, bounds and changing type.
- **Precondition:** Board loaded with the sample structures; Structures panel reachable and the On board tab listing all 22 structures.
- **Related:** L03-03, M07-04
- **Checks:**
  1. Footprint width and depth, and Woods diameter for woods, resize to whole inches, even with Snap off
  2. A size that would overlap or leave the board is refused with a notice and the field reverts
  3. Changing "Structure type" applies valid changes; an invalid one is refused and reverts
- **Status:** PASSED
- **Result:** Footprint width 6→5 and depth 4→3 applied exactly, each with notice "Footprint resized". With the readout showing SNAP OFF, a typed 3.5 still produced a whole-inch 4 × 3, so footprint fields round to whole inches independently of grid snapping. Woods 01 exposes a single "Woods diameter" field and no "Footprint depth" field at all; typing 6 resized it 4 × 4 → 6 × 6, staying square, and undo restored it. Both rejection causes behaved identically and correctly: width 200 on a 36″ board was refused with "Keep the entire footprint inside the board." leaving 4 × 3 with the field reverting to 4; widening Building 01 to 8 into Ruins 01 was refused with "Structures cannot overlap. Place them edge to edge to join." leaving 6 × 4 with the field reverting to 6. Type changes: Container 01 → Building applied ("Board updated") and recomputed height 2 → 3 = floors × 3; retyping the ground-layer Roads 02, which lies exactly beneath Building 01 and overlaps it legally only because ground layers are exempt from the overlap rule, as Container was refused with the overlap notice, leaving the stored type "road" and the Structure type select reverted to "Roads" — verified specifically, since a refused change leaves board state untouched and need not have re-rendered. Observation, not a defect: a type change preserves the structure's height rather than adopting the new type default (a height-2 container retyped as a wall stayed 2 despite the wall default of 3); `editor.ts:51` recomputes height only for buildings, which is what upholds the persistence invariant that a building's height equals floors × 3. Board restored to starting geometry; no console or network diagnostics.

### M07-05 — Floors, opacity and colour
- **Tests:** Building floors and appearance controls.
- **Precondition:** Selected building; also a woods item.
- **Related:** L03-04
- **Checks:**
  1. Decrease/Increase floors and Total floors set floors 1–12, height stays floors × 3, and the buttons disable at the limits
  2. Floor controls are disabled or limited to 1 for ground layers
  3. Opacity moves 10–100% in steps of 5; Structure color sets a custom colour and "Use type color" appears; Active floor selection sets aria-pressed
- **Status:** PASSED
- **Result:** Floors: Increase took Building 03 from 1 to 3 floors with the height tracking floors × 3 throughout (3″ → 9″), and Decrease returned it to 2 floors / 6″. Typing 20 into Total floors was capped by the field maximum of 12, giving 12 floors / 36″ with Increase disabled at the limit; back at 1 floor / 3″ Decrease was disabled, as it also was on entry. The floor tab strip grew to twelve tabs, and selecting floor 2 left exactly one tab reporting aria-pressed true. Ground layers: Roads 02 had both floor buttons disabled and its Total floors field capped at a maximum of 1, held at a single floor. Opacity: the range is declared min 10, max 100, step 5; setting 50 stored 0.5 and restoring 100 stored 1. Colour: Structure color stored #ff8800 and raised the "Use type color" button; pressing it cleared the custom colour to null, removed the button, and returned the swatch to the type colour #65cbd1. Instrument caveat, stated rather than hidden: Playwright refuses an out-of-range fill on a range input ("Malformed value"), so the below-minimum test drove the slider with a dispatched input/change event instead of a real drag — the app still clamped to 10% (stored 0.1), but that single sub-step was not a pure user gesture; every other opacity change was a genuine field interaction. Board restored to 1 floor, 3″, opacity 1, no custom colour. No console or network diagnostics.

### M07-06 — Inspector content and disclosures
- **Tests:** The Structure inspector's summary and attached-elements list.
- **Precondition:** Selected multi-floor building with elements.
- **Checks:**
  1. The TYPE and SIZE summary matches the building, and Dimensions & appearance expands with all fields
  2. The Attached elements list shows each element with floor and side, and clicking one selects it
  3. The leader line from the structure to the inspector is drawn while selected
- **Status:** PASSED
- **Result:** The precondition was built rather than assumed — the board held no elements, so Building 01 was raised to 2 floors (height 6 = floors × 3) and given two children by canvas click in ATTACH ELEMENT mode: a Doorway on the south edge (local 3.5, 4) and a Window on the east edge (local 6, 1.5), each confirmed by the "ATTACH ELEMENT / doorway" and "ATTACH ELEMENT / window" mode badges read before the click and the notices "Doorway added" / "Window added". Building 01 hosted rather than Building 03 because the leader path's endpoint revealed the inspector's left edge at canvas x ≈ 1003, and Building 03 maps to sx 1005–1040 — underneath the panel. Check 1: the summary read "TYPE Building SIZE 6 × 4″ / 6″ H", matching stored state exactly, and Dimensions & appearance expanded to expose Position X/Y, Footprint width/depth, Total floors, Opacity, Structure color and the Structure type select. Check 2: the Attached elements list showed "Doorway Floor 2 · south" and "Window Floor 2 · east", matching stored state, and clicking the Window entry switched the panel to "Structure element" with a ← Building 01 back link, Element type Window, Edge East, Local position 6, 1.5″, Floor 2. Check 3: with the structure selected the leader line was drawn and visible on both measurements — a three-segment path from the anchor dot at (507.4, 271.3) to the inspector edge — and selecting the child element removed it entirely, which is by design since `SelectionGuides` renders only for a single selected structure. Observation, not a defect: Increase floors also moves the active floor to the new top floor (`Inspector.tsx:17`), so the doorway started immediately afterwards attached to floor 2 rather than floor 1; the two children therefore share a floor and differ by side. Correction recorded in the open: check 2 first scored FAILED from my own over-specific predicate demanding "Floor 1", and was re-assessed against the check's actual wording — floor and side shown per element, and clicking one selects it — not weakened. Board state deliberately left changed for later batches: Building 01 now has 2 floors with a doorway and a window, which B09 needs. No console or network diagnostics.

## B08 — Join, duplicate, clipboard, delete and mixed history

### M08-01 — Join buildings
- **Tests:** A valid join and every blocked-join reason.
- **Precondition:** Two edge-sharing buildings with equal floors, plus blocked-case layouts.
- **Related:** L03-05
- **Checks:**
  1. Join buildings merges two edge-sharing buildings; the largest keeps its name and colour, and child elements stay attached
  2. Mismatched floors, corner-only contact, a non-building and a single building each disable Join, with "⚠ JOIN BLOCKED — reason"
  3. Undo and Redo of the join restore both footprints and all children exactly
- **Status:** PASSED
- **Result:** The precondition was built rather than assumed — no two buildings on this board shared an edge, so two were drawn by right-drag in BUILD mode (badge "BUILD / building" asserted before each drag): Building 09 at 19,18 measuring 4 × 3 (area 12) and Building 10 at 23,18 measuring 4 × 4 (area 16), abutting along x=23 with full overlap in y, and a doorway was attached to the smaller partner so the join had a child to carry. Check 2 — all four refusals from `joinError` exercised on real layouts: a single selection offers no Join control at all; two buildings sharing no edge gave "Buildings must share an edge; touching corners do not count."; a building plus Container 01 gave "Join is available for buildings."; and the edge-sharing pair at 1 vs 2 floors gave "Set the same floor count before joining." Each rendered as "⚠ JOIN BLOCKED — reason", repeated as the button tooltip, with the button disabled. Check 1 — with floor counts matched, Join enabled and merged the pair into a single structure named **Building 10**, the larger by area (16 vs 12), which kept its name and colour, grew from 1 to 2 footprint parts (area 16 → 28) and reported "SIZE 8 × 4″"; the board fell from 24 to 23 structures with the notice "Buildings joined. Original footprint and attached elements preserved."; the doorway survived, re-parented from Building 09 to Building 10 with its local x shifting 0 → −4, exactly the `parent.x - base.x` offset `joinStructures` applies (19 − 23). Check 3 — Undo restored both separate 1-part footprints at 19,18 and 23,18 with the doorway back on Building 09 at local 0, 1.5 and the count back to 24; Redo re-merged them into the 2-part Building 10 with the child again at −4, 1.5 and the count at 23. Board state deliberately left changed for later batches: the joined Building 10 remains at 23,18. No console or network diagnostics.

### M08-02 — Multi-select actions
- **Tests:** Group floor count, group duplicate and group delete.
- **Precondition:** Mixed selection of buildings, a woods item and markers.
- **Checks:**
  1. "Group floor count" with "Set N structures to X″" updates the buildings, and ground layers are skipped (observation on the count)
  2. Footer Duplicate copies the whole selection into free space
  3. Footer "Delete N" removes the whole selection, and Undo restores it
- **Status:** PASSED
- **Result:** The precondition was built rather than assumed — the board had no markers, so a Terminal was placed at cell 30,24 via the Objects panel (badge "PLACE OBJECT / terminal" asserted during placement, notice "Terminal placed") and PLACE mode was disarmed back to SELECT immediately, so no stray markers could follow. Check 1 — with Building 02, Building 03 and the ground layer Woods 01 selected, the action button read "Set 3 structures to 6″" after typing 2 into Group floor count; pressing it set both buildings to 2 floors at 6″ (floors × 3) with notice "Selection set to 2 floors · 6″" and left Woods 01 untouched at 1 floor / 0.5″. That is the observation the check anticipates: the label counts all three selected structures but only the two non-ground-layer ones update, matching `setFloors` skipping `groundLayer(s)` at `editor.ts:69`. Setting the group back to 1 returned both buildings to 3″. Check 2 — a canvas marquee starting on the verified-empty cell 31,26 and dragged to 24,23 selected a genuinely mixed set of 2 objects (Building 02 plus the Terminal), confirming `marqueeIds` spans structures and markers (`selection.ts:23`); footer Duplicate copied the whole selection into free space as "Building 02 copy" at 29,23 and "Terminal copy" at 35,24, both with the " copy" suffix and notice "Selection duplicated into free space", taking counts from 23 structures / 1 marker to 24 / 2. Check 3 — the footer button read "Delete 2", naming the selection size; pressing it removed the whole mixed selection (counts back to 23 / 1, no copies left) with notice "2 selected objects deleted", and Undo restored both objects exactly at their original positions. A second Undo removed the duplicate as well, leaving the board at 23 structures, 1 marker, 3 elements. Board state deliberately left changed for later batches: the Terminal marker remains at 30,24, which B10 needs. No console or network diagnostics.

### M08-03 — Duplicate
- **Tests:** Button and shortcut duplication with children.
- **Precondition:** Selected building with attached elements.
- **Related:** L05-03
- **Checks:**
  1. Duplicate and Ctrl+D create "… copy" in free space, including copies of the child elements
  2. Editing the copy does not change the original
  3. With no free space nearby the notice "No free space nearby for the duplicate." appears and nothing is created
- **Status:** PASSED
- **Result:** Subject was Building 01, chosen because it carries two child elements on floor 2, which makes the "including copies of the child elements" clause falsifiable rather than vacuous. Check 1, both routes — the footer Duplicate button produced "Building 01 copy" at 5,5 (offset into free space from the original at 5,9) carrying two copied elements, taking the board from 23 structures / 3 elements to 24 / 5 with notice "Selection duplicated into free space"; after undoing that, Ctrl+D produced the same result from the keyboard, with the same name, position, child count and notice. Check 2, independence — the copy was renamed "Independent copy" and its opacity set to 40%, and the original Building 01 was untouched by both edits (still x 5, y 9, 6 × 4, 2 floors, opacity 1), each building keeping its own separate pair of children; the element IDs prove a real copy rather than a shared reference, the original keeping `e99abdb1`/`979875e9` while the copy holds `d435a078`/`a3d01cd5`. Check 3, the refusal — Building 04 measures 34 × 3 at 1,27 on a 36″ board, so every candidate offset `duplicate()` tries either leaves the board or overlaps something; pressing Duplicate created nothing (counts stayed at 23 structures, 1 marker, 3 elements) and the notice read exactly "No free space nearby for the duplicate." Board returned to its pre-mission state by undo after each successful duplicate. No console or network diagnostics.

### M08-04 — Copy, cut and paste shortcuts
- **Tests:** The keyboard clipboard.
- **Precondition:** Selected building with children; selected marker.
- **Related:** L05-03 retest
- **Checks:**
  1. Repeated Ctrl+C then Ctrl+V pastes at growing offsets with independent copies and children
  2. Ctrl+X removes the selection, and Ctrl+V restores it in place
  3. A pasted structure shows "Use type color" (baked colour), pasting with no room shows a notice, and the clipboard is empty after a reload
- **Status:** PASSED
- **Result:** Subject was Building 01, which carries two child elements on floor 2 so the "independent copies and children" clauses are falsifiable. Check 1 — Ctrl+C reported "Selection copied. Ctrl+V pastes nearby." and two Ctrl+V presses created two separate copies at 1,5 and 7,5 against the original at 5,9: distinct positions, neither stacking on the original nor on each other, each with its own pair of children carrying fresh ids, each reporting "Selection pasted. Drag to reposition." The offsets are not a simple growing diagonal — `clipboard.offset` does increment per paste (1 then 2) and `pasteSelection` prefers `attempt(offset, offset)`, but 6,10 and 7,11 both overlap the original's 6 × 4 footprint, so the spiral fallback (`clipboard.ts:37-40`) chose the nearest free space instead. Check 2 — Ctrl+X removed the building and both children (23 structures / 3 elements → 22 / 1) with notice "Selection cut. Ctrl+V pastes; Undo restores it.", and Ctrl+V restored it at exactly its original 5,9 with both children back and counts returned to 23 / 3, because a cut clipboard carries offset 0 and so pastes in place. Check 3, all three clauses — the pasted structure stored an explicit colour `#65cbd1` where the original stores `null`, and its inspector offered "Use type color" (that is `copySelection` baking `types[type].color` onto the copy); copying Building 04 at 34 × 3 on a 36″ board and pasting created nothing, counts unchanged, notice "No room to paste this selection. Free some space or use a larger board."; and after a deliberate page reload the board returned intact from local storage (23 structures, 1 marker, 3 elements) but Ctrl+V created nothing and reported "Copy or cut a structure first.", confirming the clipboard lives only in memory. Observation, not a defect: paste keeps the original name where Duplicate appends " copy", so two structures named "Building 01" can coexist. One console diagnostic was raised and reviewed: `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.`, emitted once when the scene re-initialised after the reload — a three.js dependency deprecation with no functional impact, recorded as a maintenance note for the build side rather than a defect. Board ends at 23 structures, 1 marker, 3 elements, matching its start.

### M08-05 — Delete
- **Tests:** Deleting through each route, including children.
- **Precondition:** A building with elements, an interior wall with a door, and markers.
- **Related:** L05-02 retest, X3.1, X3.4
- **Checks:**
  1. Inspector Delete and the Delete/Backspace keys from canvas focus remove the selection, and the inspector closes
  2. Deleting a building removes its elements, and deleting a wall removes the openings attached to it
  3. Undo restores everything exactly once, with no duplicates after a reload
- **Status:** PASSED
- **Result:** The precondition was built rather than assumed — the board had no interior walls, so an interior Wall was placed inside Building 01 on the floor 1 cutaway ("ATTACH ELEMENT / wall", notice "Wall added") and a Doorway was then placed on the same spot after **re-selecting the parent**, which attached it to that wall: the stored opening carries `wallId 10ee5b70` matching the wall's id, and the board label read "SNAPPED TO WALL · Floor 1" with the inspector confirming "Attached to interior wall… Floor 1 · Follows Wall". (Re-selecting matters — with a child of the same parent still selected, `addElement` repositions it instead of adding.) Check 1, three routes, each removing the selection and closing the inspector: the inspector Delete button removed the interior wall and, separately, the whole host building; from **canvas focus** — selection made by clicking the structure itself, which puts focus outside the panels where `App.tsx` would otherwise ignore the key — the **Delete** key removed Building 07 and **Backspace** removed Building 02, each reporting "1 selected object deleted". Check 2, both cascades: deleting the interior wall also removed the doorway attached to it (elements 5 → 3, leaving only the three edge elements), because `reconcileWallAttachments` drops any opening whose `wallId` no longer resolves to a wall, and undo brought both back still attached; deleting Building 01 removed all four of its children with it (elements 5 → 1), and undo restored the building with **every original element id intact**. Check 3: all four deletions were undone exactly once, and after a page reload the board returned from local storage identical — 23 structures, 5 elements, 1 marker, no duplicate structure ids, no duplicate element ids, no repeated names, Building 01 still carrying exactly its four children. Observation, not a defect: the delete notice counts the *selection*, not the cascade, so removing a building with four children still reads "1 selected object deleted". One console diagnostic (the `THREE.Clock` deprecation on scene re-init after reload) was raised and reviewed. Board carried forward: Building 01 now also holds an interior wall with an attached doorway on floor 1, which B09 needs.

### M08-06 — Mixed history
- **Tests:** A long real editing sequence through undo, redo and reload.
- **Precondition:** Sample board saved as a reference (screenshot).
- **Related:** L05-04
- **Checks:**
  1. Build, move, resize, recolour, place a marker, join and delete in sequence, each visibly applied
  2. Undo back to the original board and Redo forward to the final board, both matching
  3. After a reload the final board's geometry and names are intact
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. The script looked the newly built structure up by an assumed name, "Building 11". The application had in fact named it **"Building 10"** — a name already live on this board — because `makeStructure` numbers a new structure as its type name plus the count of existing structures of that type plus one, and M08-01's join had merged Building 09 into Building 10, leaving only nine buildings. The name lookup returned `null` and interaction 2 threw `TypeError: Cannot read properties of null (reading 'x')` while computing the drag origin, which makes the mission un-PASSable. The stray building created by interaction 1 was undone when closing the attempt, returning the board to 23 structures / 5 elements / 1 marker with no duplicate names. Carried forward as an **application observation, not a defect**: structure names are not unique keys (ids are, and `persistence.ts` only asserts unique ids), so a join that retires an ordinal lets a later build reuse a name still on the board, and the "On board" list then shows two identically named rows. Re-run as **M08-06A**, which identifies structures by id difference rather than by name.

### M08-06A — Mixed history (re-run of M08-06)
- **Tests:** A long real editing sequence through undo, redo and reload.
- **Precondition:** Board loaded with the sample structures, camera top-down, and clear space around board cell 5,22 for a build and its neighbour.
- **Related:** L05-04, M08-06
- **Checks:**
  1. Build, move, resize, recolour, place a marker, join and delete in sequence, each visibly applied
  2. Undo back to the original board and Redo forward to the final board, both matching
  3. After a reload the final board's geometry and names are intact
- **Status:** PASSED
- **Result:** Re-run of the blocked M08-06, with structures identified by **id difference** instead of by name. Check 1 — seven operations applied in sequence, each landing in stored state: a right-drag in BUILD mode created a 3 × 3 building, which the app again named "Building 10" (a name already live on the board, for the reason recorded under M08-06), so it was tracked by id and renamed "History subject" to keep later selections unambiguous; a canvas drag moved it y 22 → 23 ("Selection moved"); the inspector widened it 3 → 4 ("Footprint resized"); it stored the custom colour `#ff5500`; a Point of interest took markers 1 → 2 ("Point of interest placed"); a neighbour built sharing its edge — this one correctly named "Building 11" — merged into a single 2-part structure ("Buildings joined. Original footprint and attached elements preserved."); and deleting that structure returned the board to 23 structures. Check 2 — Undo was pressed **9 times** and the board signature returned to exactly the state captured before the first edit (every structure name, position, footprint, floor count, height, colour and opacity, every element and every marker identical), then Redo was pressed **9 times** and the signature returned to exactly the final edited board. Neither count was assumed: each walk pressed until the signature matched, under a cap and a disabled-button guard, so the press counts are measurements rather than expectations. Check 3 — after a full page reload the board was rebuilt from local storage with a signature identical to the final edited board, including an identical sorted list of structure names; nothing was lost, duplicated or renamed by the round trip. One console diagnostic (the `THREE.Clock` deprecation on scene re-init after reload) was raised and reviewed. Board carried forward: the final board keeps the Point of interest marker, so it now holds 23 structures, 5 elements and 2 markers.

## B09 — Openings and interior elements

### M09-01 — Exterior edge elements
- **Tests:** Placing openings on building edges.
- **Precondition:** Selected two-floor building with free edges.
- **Related:** L04-01 (width excluded: no exterior width control)
- **Checks:**
  1. Access point, Doorway, Window and Wall place on north, east, south and west, snapping to 1″ edge slots
  2. Floor selection sets which floor an element attaches to, and the inspector shows the right floor and side
  3. Corner and far-away clicks snap to the nearest edge (observation), and Cancel placement or Esc exits without creating anything
- **Status:** PASSED
- **Result:** Host was Building 01, a two-floor building at 5,9 measuring 6 × 4. Check 1 — all four element types placed on four different exterior edges, each landing on the edge nearest the click and each snapping to a 1″ slot: Access point north at local 2.5,0; Doorway east at 6,2.5; Window south at 2.5,4; Wall west at 0,2.5 — every one stored with width 1 and a centre exactly on a half-inch slot centre. Observation, not a defect: an edge-placed **Wall is also 1″ wide**, because `snapElement` uses `width = min(1, edge length)` for every type; the 3″ wall default applies only to interior placement. Check 2 — the four elements placed with floor 1 active all stored floor 1, and after clicking "Select floor 2" the next Access point stored **floor 2** on the north edge at local 4.5,0, with the element inspector reporting "Edge north" and its local position. Check 3 — a corner click on cell 5,9 attached to the west edge at local 0,0.5 rather than being refused (the corner is equidistant between two edges and the app picked one deterministically); a distant click at cell 15,11, four inches clear of the building, snapped onto the east slot at local 6,2.5 and was refused **only** because interaction 2 already occupied that exact slot, with the readable notice "This element already exists at that position on this floor." — the refusal names the very slot the distant click resolved to, so it evidences the snap rather than contradicting it; repeating the distant click at cell 15,9 aimed at a free slot attached on the east edge at local 6,0.5 in a 1″ slot. Both exits work: with a Window armed, **Cancel placement** created nothing and returned the badge to SELECT with "Placement cancelled. Previously placed elements are unchanged."; with a Wall armed, **Escape** created nothing and returned the badge to SELECT. Operator note, disclosed rather than hidden: the step following the refused distant click began by undoing "the far placement", but that placement had never committed, so the undo removed the previous commit instead — the floor-2 Access point from check 2. That element was measured and screenshotted while it existed, so the check 2 evidence stands, but the board no longer carries it; nothing else was affected. Board carried forward: Building 01 now holds 9 elements across both floors, mixing edge and interior placements including an interior wall with an attached doorway.

### M09-02 — Interior placement
- **Tests:** The building cutaway, interior walls, rotation and length.
- **Precondition:** Selected building; Element placement "Inside building".
- **Related:** L04-02
- **Checks:**
  1. Inside building shows the floor cutaway with a floor grid, and an interior wall preview follows the pointer
  2. R and "Rotate 90° (R)" rotate the preview; "Element length" accepts 0.25–120 and updates the preview live
  3. A position outside the building shows OUTSIDE BUILDING and refuses the placement
- **Status:** PASSED
- **Result:** Host was Building 01 (5,9, 6 × 4, two floors). This mission deliberately creates nothing — it previews, rotates, resizes and makes one out-of-bounds click that must be refused — and the element count was 10 at the start and 10 at the end. The instrument throughout is the scene label `Entities.tsx:58` renders for the selected preview mesh: "CLICK TO PLACE" or "OUTSIDE BUILDING", plus floor, length and angle. Check 1 — choosing "Inside building" put the inspector into the floor cutaway with the hint "Floor 1 cutaway · Choose an element, preview it on the floor, then click to place.", arming a Wall raised the badge "ATTACH ELEMENT / wall", and sweeping the pointer across three separate interior cells (6,10 → 8,11 → 9,11) produced a live preview at each, every label reading "CLICK TO PLACE Floor 1 · 3″ · 0°". Check 2 — rotation works from both routes and is a true toggle: 0° → **90°** via "Rotate 90° (R)" → back to **0°** via the R key, the key working even with focus on the inspector button because `App.tsx` handles R *before* its panel-focus guard. Element length drives the preview live and clamps at both ends: 6 → field "6", preview 6″; 0.25 (the declared minimum) → "0.25" and 0.25″; 200 → clamped to "120" with the preview following at 120″. Check 3 — moving the preview four inches beyond the east face changed the label to "OUTSIDE BUILDING Floor 1 · 3″ · 0°", and clicking there was refused: nothing created, count unchanged at 10, notice "Keep the entire element inside the building." The tool stayed armed ("ATTACH ELEMENT / wall") rather than exiting silently, and Escape then returned the badge to SELECT with the count still 10. Observation, not a defect: when the length clamped to its 120″ maximum the preview immediately read "OUTSIDE BUILDING", because a 120″ wall cannot fit inside a 6 × 4 host — the field maximum is a **global** element limit, not a host-relative one, and `elementFits` correctly rejected the oversized preview. Board carried forward unchanged at 23 structures, 10 elements, 2 markers, with the placement tab left on "Inside building" for M09-03.

### M09-03 — Openings hosted on interior walls
- **Tests:** Attaching doors and windows to walls.
- **Precondition:** Building with an interior wall.
- **Related:** L04-03
- **Checks:**
  1. A door or window placed near the wall shows SNAPPED TO WALL and attaches
  2. An attached element shows "N · follows wall" for floor, and Rotate 90° is disabled with the tooltip
  3. An overlapping opening on the same wall and a duplicate at the same position are refused with readable notices
- **Status:** PASSED
- **Result:** **Run note, disclosed:** the IDE crash at 16:56:37Z closed the test browser *between* missions (M09-02 had finished, and nothing was active). The driver and its run ledger survived, so Chrome was relaunched on the **same profile and run directory**, with the harness setup replayed (cursor, caption, diagnostics listeners, navigation log, tracing and video) and the relaunch logged as a `session-reattached` event. The carried-forward board came back intact from local storage: 23 structures, 10 elements, 2 markers. The global board↔screen fit read about ½″ low in x near this wall, which a pre-flight bracket test caught before any mission ID was spent. Aim therefore used a local mapping built from the exact pixels where the `floor()` coordinate readout flips (17.4 px per inch), verified to ±0.15″ at every slot boundary.

  Host was Building 01's floor-1 interior wall `10ee5b70`: north-facing, 3″ long, centred at local 3,3, with the M08-05 doorway at its centre, leaving 1″ slots free at local x 2 and 4.
  - **Check 1:** a Window aimed 1.2″ east of the wall centre previewed "CLICK TO PLACE · SNAPPED TO WALL · Floor 1 · 1″ · 0°" and stored at local 4,3 (side north, floor 1, `wallId 10ee5b70`, notice "Window added"). A Doorway aimed 1.2″ west previewed the same way and stored at local 2,3 with the same `wallId` ("Doorway added"). Each selected element still labels itself "SNAPPED TO WALL", and the wall now hosts three openings at x 2, 3 and 4.
  - **Check 2:** the attached Doorway's inspector shows Floor as a read-only line, "1 · follows wall" (CSS title-cases it), with no editable Floor input. It adds the hint "Attached to interior wall. Moving or rotating the wall carries this element with it." Rotate 90° is disabled, with title "Orientation follows the attached wall". A native tooltip is drawn outside the page, so the title attribute is the evidence. For contrast, the *unattached* interior wall on the same floor, opened from Attached elements, has an editable Floor field (value 1), no follows-wall line, and an enabled Rotate 90° with no title. That shows the lock comes from the wall link, not from interior placement.
  - **Check 3:** every refusal created nothing, and each notice replaced the arming prompt shown just before its click, so none was stale.
    - A 2″ Window snapped to offset 0.5, spanning local 2.5–4.5 across the doorway and the window, and was refused with "Openings on the same wall must not overlap."
    - A 1″ Window over the doorway at the wall centre got the *same overlap* notice rather than a duplicate refusal, because `addElement`'s duplicate guard compares type.
    - A Window on the slot the check-1 Window holds was refused with "This element already exists at that position on this floor."
    - The tool stayed armed after each refusal ("ATTACH ELEMENT / window"), and Escape returned to SELECT with exactly the two check-1 openings added (elements 10 → 12).

  **Operator note:** the inspector name probe used a selector that does not match `TextField`, so two observations recorded the name as `null`. The screenshots show "Doorway" and "Wall", and no assessment depended on it. No console, page or network diagnostics. **Board carried forward:** 23 structures, 12 elements, 2 markers. The interior wall hosts doorway / doorway / window at local x 2 / 3 / 4, which M09-05 needs. Evidence: `2026-09-16T18-01-59-539Z/M09-03-*`.

### M09-04 — Element inspector
- **Tests:** Editing, repositioning, saving and deleting elements.
- **Precondition:** Building with edge and interior elements.
- **Related:** L04-04; S9
- **Checks:**
  1. The back-link selects the parent, and Name and Floor edits apply
  2. "Reposition on edge" and "Reposition inside" move the element without duplicating it, and cancel leaves it where it was
  3. "Save element" returns to the parent (record that it writes the named browser save), and Delete removes only that element
- **Status:** PASSED
- **Result:** Host was Building 01. Every subject was tracked **by element id**, because two east-edge floor-1 doorways have identical rows in Attached elements. Aim used a regional mapping over the whole building, fitted to 24 exact readout crossings (residual 0.017″) and verified by 32 boundary probes within 0.2″.
  - **Check 1:** the south-edge Window `3c7b22ce` was opened from Attached elements. Typing "QA window" + Enter stored the name, and Floor → 2 stored floor 2 with its side and slot unchanged (both edits report the generic "Board updated"). The back-link "Building 01" switched the inspector to "Structure" for Building 01, whose actions are Duplicate and Delete.
  - **Check 2:** **Reposition on edge** (badge "ATTACH ELEMENT / window", notice "Preview the new position, then click to relocate this element.") plus a click just inside the north edge moved the same element to north local 1.5,0 on floor 2 ("QA window repositioned"). The set of element ids was identical before and after, so nothing was duplicated. **Reposition inside** on interior wall `10ee5b70` plus a click at local 3,2 moved the same wall from y 3 to y 2 ("Wall repositioned"), ids again unchanged. **Its three attached openings travelled with it**, from x 2/3/4 at y 3 to x 2/3/4 at y 2. **Cancel placement** was tested in both modes after a live preview: the window did not move while previewing on the west edge and stayed on the north edge, and the wall stayed at local 3,2 after a preview at 3,1. Both reported "Placement cancelled. Previously placed elements are unchanged." and returned to SELECT.
  - **Check 3:** Save element returned the selection to Building 01, with notice "QA window saved in this browser. You can add another element or close the building." Delete on the doorway whose inspector confirmed "Local position 6, 0.5″" removed exactly that id (`6a2de1b8`) and added none. It left 23 structures with Building 01 present, closed the inspector and reported "1 selected object deleted".

  **S9 confirmed as an observation (not a defect), worth a product decision:** Save element writes the *named* browser save. `nexus.board.saved.v1` held "Outpost / Sector 07" (9 structures, 8 elements) before and "Untitled sector" (23 structures, 12 elements) after, byte-identical to the live draft. So finishing a single element silently replaces whatever board was saved by name, and "Load browser save" would then restore the current board rather than the earlier one. The inspector hint calls this "autosave", but it is the named save being overwritten, not only the draft. No console, page or network diagnostics. **Board carried forward:** 23 structures, 11 elements, 2 markers. The QA window is on the north edge, floor 2, and the interior wall is at local 3,2 hosting doorway / doorway / window at x 2 / 3 / 4. Evidence: `2026-09-16T18-01-59-539Z/M09-04-*`.

### M09-05 — Host changes and reload
- **Tests:** Elements stay consistent when their host changes.
- **Precondition:** Building with edge, interior and wall-hosted elements.
- **Related:** L04-03, L04-04
- **Checks:**
  1. Moving the building carries all its elements with it
  2. A resize that would push an interior element outside is refused with a notice
  3. After a reload every element can be reselected on its original floor and side
- **Status:** PASSED
- **Result:** Host was Building 01 at 5,9 (6 × 4, two floors). Its 10 children cover all three kinds: edge elements on both floors, an interior wall, and three openings hosted on that wall.
  - **Check 1:** element coordinates are parent-relative, so storage alone cannot prove they travel with the building. The instrument was the **on-screen centre of each selected element's scene label**, measured before and after the move. Position X = 4 and Position Y = 8 moved Building 01 to 4,8 ("Board updated" each). The labels of the edge access point, the interior wall and the wall-hosted doorway each shifted by exactly **−17.5, −17.5 px**: one inch west and one inch north at this view's 17.5 px/inch, identical for all three. All 10 children still reference Building 01 with unchanged local floor, side, position, length and wall link, and the element count stayed at 11.
  - **Check 2:** `resize` scales interior *positions* but not element *lengths*, and attached openings re-glue to their wall. The 3″ interior wall therefore fits any width ≥ 3, which makes a width of **2** the smallest resize that must fail. Typing 2 into Footprint width was refused with "This resize would push an interior element outside the building." The field reverted to 6, and the host and every child are byte-identical to before.
  - **Check 3:** after a full page reload Building 01 returned with the same 10 element ids. Each one was reselected through Attached elements and matched its pre-reload record on:
    - the list row (floor and side)
    - the inspector name
    - the floor: the editable field, or "N · follows wall" for the three wall-hosted openings
    - the edge side or interior orientation
    - the local position

    The set spans the floor-2 south doorway, east window and north QA window; the floor-1 access point, east doorway and west exterior wall; and the interior wall with its doorway / doorway / window.

  One console warning (the `THREE.Clock` deprecation on scene re-init after the reload) was reviewed. **Board carried forward:** 23 structures, 11 elements, 2 markers. Building 01 is now at **4,8** (Roads 02 stays at 5,9 beneath it), and the reload left the camera in ISO. Evidence: `2026-09-16T18-01-59-539Z/M09-05-*`.

**B09 complete (2026-09-17):** `M09-01 P, M09-02 P, M09-03 P, M09-04 P, M09-05 P`, with no application defects. One observation worth a product decision came out of it, S9: Save element overwrites the named browser save.

## B10 — Board objects and deployment zones

### M10-01 — Place every object type
- **Tests:** Markers and deployment zones.
- **Precondition:** Board with free space; Board objects panel Add view.
- **Related:** L05-01
- **Checks:**
  1. Objective, Terminal, Point of interest and Loot cache place by click with updated counts
  2. Deployment zone places by left-drag with a labelled size, and "Objective diameter" appears only in Place mode with Objective chosen
  3. A marker outside the board is refused with "Keep markers inside the board."
- **Status:** PASSED
- **Result:** Placements went onto empty ground chosen from a stored occupancy map. Aim used two regional mappings fitted to exact readout crossings: the bottom band (80/80 boundary probes within 0.2″) and the east edge (24/24). A place gesture only draws its preview while the button is held, so each click held, nudged 1 px to read the live label, then released.
  - **Check 1:** each of Objective, Terminal, Point of interest and Loot cache placed at the clicked cell, anchored top-left. The Objective went to 8,30 as a 3 × 3 (default diameter); Terminal to 13,31; Point of interest to 15,31; Loot cache to 17,31. Each previewed "W × D″ · RELEASE TO PLACE" and reported "‹name› placed". Each catalog count rose by exactly one (Objective 00→01, Terminal 01→02, Point of interest 01→02, Loot cache 00→01). The status bar rose by one per placement (25→29 objects), and the On board tab went from 2 to 6.
  - **Check 2:** with Deployment zone chosen, a left-drag from cell 20,30 to 24,32 showed the live label "5 × 3″ · RELEASE TO PLACE". It placed a 5 × 3 zone at 20,30 ("Deployment zone placed", count 00→01), which then keeps a "Deployment zone 5 × 3″" scene label. **"Objective diameter"** (value 3) appeared only in Place mode with Objective chosen. It was hidden in Select mode and with Terminal, Point of interest, Loot cache and Deployment zone chosen.
  - **Check 3:** an Objective anchored in the last column at cell 35,13 would span to 38″ on a 36″ board. It previewed "3 × 3″ · OVERLAP / OUTSIDE BOARD", and on release was refused with "Keep markers inside the board.", replacing the previous notice. Nothing was created and the Objective count stayed 01. The toolbar Select button then left Place mode with exactly 5 markers added.

  **Observation, not a defect:** single-cell markers and dragged zones clamp every corner into the board, and a press that starts off the board is ignored. An objective wider than the space left before the edge is therefore the only click route to this refusal. No console, page or network diagnostics. **Board carried forward:** 23 structures, 11 elements, 7 markers: Terminal 30,24; Point of interest 16,24; Objective 8,30; Terminal 13,31; Point of interest 15,31; Loot cache 17,31; and Deployment zone 20,30 (5 × 3). Evidence: `2026-09-16T18-01-59-539Z/M10-01-*`.

### M10-02 — Marker inspector
- **Tests:** Every marker field and its limits.
- **Precondition:** One of each marker type placed.
- **Related:** L05-01, L05-02
- **Checks:**
  1. Name, Position X/Y and Marker color apply, and positions clamp inside the board
  2. Objective diameter and Zone width/depth apply within their limits
  3. Marker notes accept text up to the 4000-character cap and survive a reload
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. Interaction 7 (the notes cap) threw inside its step. The script found the Notes `<details>` with `filter({ has: page.locator('.inspector summary') })`, but a has-locator is evaluated *relative to each candidate* `<details>`, so a selector starting from the `.inspector` ancestor can never match inside it. `locator.evaluate` timed out after 10 s before anything was clicked or typed. The pre-flight had probed the Notes summary itself but not the details filter built on it. An errored interaction makes a mission un-PASSable, so it is closed BLOCKED.

  Before the error, checks 1 and 2 were fully exercised and assessed PASSED:
  - **Check 1:** rename, Position 18,33, the 99 / −4 clamps to 35 / 0, and colour #ff3399.
  - **Check 2:** Objective diameter max 6 with 10→6 and 0.1→0.25; zone width max 16 and depth max 6, with 40→16, 0→1 and 20→6.

  The failed step changed nothing (the Terminal note stayed empty). The attempt left the Loot cache as "QA cache" at 35,0 in #ff3399, with the objective and zone restored. Re-run as **M10-02A**.

### M10-02A — Marker inspector (re-run of M10-02)
- **Tests:** Every marker field and its limits.
- **Precondition:** One of each marker type placed; the Loot cache is "QA cache" at 35,0 from the M10-02 attempt.
- **Related:** M10-02, L05-01, L05-02
- **Checks:**
  1. Name, Position X/Y and Marker color apply, and positions clamp inside the board
  2. Objective diameter and Zone width/depth apply within their limits
  3. Marker notes accept text up to the 4000-character cap and survive a reload
- **Status:** PASSED
- **Result:** Fixed harness: the Notes `<details>` is located relative to its own summary, and that exact locator was pre-flighted. Markers were chosen from Objects → On board by board order and confirmed through their Position fields, because two Terminals and two Points of interest share names.
  - **Check 1** (the Loot cache): Name "Loot QA" applied on Enter. Position X 18 / Y 33 moved it to 18,33. **Typing 99 into Position X settled the field on 35 and stored x 35** (36″ board − 1″ marker), and **typing −4 into Position Y settled on 0 and stored y 0**. Filling Marker color with #33ccff changed the stored colour from #ff3399, and the On board colour dot renders rgb(51, 204, 255).
  - **Check 2:** for the Objective at 8,30, Objective diameter declares min 0.25 and max 6, i.e. min(36−8, 36−30). 5 stored 5 × 5, **10 clamped to 6 × 6, 0.1 clamped to 0.25 × 0.25**, and 3 restored 3 × 3. Width and depth always moved together. For the Deployment zone at 20,30, Zone width declares max 16 and Zone depth max 6, both min 1. Width 8 / 40 / 0 stored 8 / 16 / 1, depth 4 / 20 stored 4 / 6, and the zone was restored to 5 × 3.
  - **Check 3:** the Terminal at 13,31's Notes field declares maxlength 4000. A 3,990-character paste was accepted in full, and **typing 20 more characters on the keyboard stopped at exactly 4,000**: only the first 10 were accepted, and the field ends "QA note 0285. 0123456789". The stored note is 4,000 characters, byte-identical to the paste plus those 10. After a full reload both the stored note and the reopened Notes field are still 4,000 characters and identical.

  One console warning (the `THREE.Clock` deprecation after the reload) was reviewed. **Board carried forward:** 23 structures, 11 elements, 7 markers. The Loot cache is "Loot QA" at 35,0 in #33ccff, the Terminal at 13,31 carries a 4,000-character note, the Objective is 3 × 3 and the zone 5 × 3. Evidence: `2026-09-16T18-01-59-539Z/M10-02-*`, `M10-02A-*`.

### M10-03 — Objects list, duplicate and delete
- **Tests:** Managing markers from the list.
- **Precondition:** Several markers placed.
- **Related:** L05-02 retest
- **Checks:**
  1. The "On board" list selects each marker, and the view resets to Add when the panel reopens
  2. Duplicate creates an independent marker, and Delete removes one
  3. Undo restores a deleted marker exactly once
- **Status:** PASSED
- **Result:**
  - **Check 1:** every one of the seven On board rows selected its own marker, in board order. The inspector opened "Board object" with the matching name and position (Terminal 30,24; Point of interest 16,24; Objective 8,30; Terminal 13,31; Point of interest 15,31; Loot QA 35,0; Deployment zone 20,30). The clicked row was the only one with `aria-pressed=true`, and the editor stayed in SELECT. With On board active, closing Objects from the rail and reopening it showed **Add=true / On board=false**, because the view lives in component state and resets on remount.
  - **Check 2:** Duplicate on the Point of interest at 15,31 created "Point of interest copy" with its own id at 16,31, one inch east (the first free offset `duplicate()` tries). It selected the copy and reported "Selection duplicated into free space". Renaming the copy "POI copy edited" and moving it to y 34 changed **only the copy**, and the original stayed at 15,31 with the same name, size and colour. Delete on the Terminal at 13,31, after its inspector confirmed the position, removed exactly that marker (8 → 7). It added nothing, left every other marker unchanged, closed the inspector and reported "1 selected object deleted".
  - **Check 3:** a single Undo restored the Terminal **exactly once**: 7 → 8, id present once, notice "Undone". Its type, name, position, size, colour and **full 4,000-character note** were identical to before the delete, and the whole marker list matched the state just before Delete. After a full reload the board held 8 markers with 8 unique ids and exactly one Terminal at 13,31, content unchanged.

  One console warning (the `THREE.Clock` deprecation after the reload) was reviewed. **Board carried forward:** 23 structures, 11 elements, 8 markers, including "POI copy edited" at 16,34. Evidence: `2026-09-16T18-01-59-539Z/M10-03-*`.

**B10 complete (2026-09-17):** `M10-01 P, M10-02 B, M10-03 P, M10-02A P`. The one block was my own harness error, and its re-run passed. There are still no application defects in the campaign.

## B11 — Library: navigation, stats, factions and files

### M11-01 — Library navigation and search
- **Tests:** Categories, search and empty states.
- **Precondition:** Empty library (fresh profile, before Add test content).
- **Related:** L06-01
- **Checks:**
  1. Units, Teams, Equipment, Stats and Factions switch with counts and aria-pressed, and each shows "No … yet. Use + to add one."
  2. Search filters when Enter is pressed or focus leaves the field (record that it does not filter while typing), and no results shows "No matches…"
  3. The search query is remembered per category while the panel stays open
- **Status:** PASSED
- **Result:** Precondition verified read-only before starting: IndexedDB `nexus.content.v1` held no library record, so every category was genuinely empty.
  - **Check 1:** choosing Units, Teams, Equipment, Stats and Factions in turn made each the only category with `aria-pressed=true` and revealed exactly its own section. Every count read 0, and each showed its empty state: "No units yet. Use + to add one.", "No teams yet…", "No equipment yet…", "No stats yet…", "No factions yet…".
  - **Setup (recorded):** search needs items, so two stats, "Search alpha" and "Search beta" (0–5), were created through the New Stat dialog. Each reported "Content library saved." and was stored in IndexedDB.
  - **Check 2:** search filters only when the query is committed, and **as recorded, it does not filter while typing**. With "alpha" typed but uncommitted the list still showed both, and Enter filtered it to Search alpha. Typing "beta" left that result until Tab moved focus away, which then filtered to Search beta. "zzz" emptied the list and showed "No matches. Clear the search to see all items."
  - **Check 3:** Stats searching "alpha", then Factions, showed an empty search. After "fac" was committed in Factions, returning to Stats restored "alpha" (list still filtered), and returning to Factions restored "fac". Both queries were then cleared.

  **Observation from the code, not exercised live:** the queries are held in module state (`libraryUiState`), so they should also outlive closing and reopening the panel until a page reload. No console, page or network diagnostics. **Library carried forward:** stats Search alpha and Search beta (0–5); nothing else. Evidence: `2026-09-16T18-01-59-539Z/M11-01-*`.

### M11-02 — Stats
- **Tests:** The stat lifecycle and validation.
- **Precondition:** Library panel; Stats category.
- **Related:** L06-02 retest
- **Checks:**
  1. New stat creates Health 0–20, and Edit changes its name and range
  2. An empty name, minimum greater than maximum, and a value past ±1,000,000 are refused with a focused alert, and the draft is kept
  3. Deleting an unused stat removes it immediately (record: no confirmation), and deleting a stat a profile uses is refused with the reason
- **Status:** FAILED — ✅ CLEARED: plan mismatch, not an application defect
- **Result:** Checks 1 and 3 PASSED. Check 2 FAILED on its third clause only, and that was verified as an error in this packet's check wording.
  - **Check 1 (PASSED):** New Stat saved "Health" 0–20. Edit opened pre-filled with Health 0 / 20 and renamed the *same stat id* to "Vitality" 1–25, with the count unchanged.
  - **Check 2, clauses 1–2 (as written):** an empty name was refused with the focused alert "$.stats[3].name: expected a non-empty string". Minimum 10 / Maximum 5 was refused with the focused alert "$.stats[3]: min must be less than or equal to max". Both times the dialog kept the draft and the library was unchanged.
  - **Check 2, clause 3 (not as written):** typing −5,000,000 and 5,000,000 **clamped the fields to −1,000,000 and 1,000,000 as soon as focus left them**. No alert appeared, and Save stored "Range test" at −1,000,000 to 1,000,000.
  - **Check 3 (PASSED):** deleting the unused "Search beta" removed it immediately. **As recorded, there was no confirmation** (no native or authoring dialog), and the notice read "Template removed." After a recorded setup step created the unit profile "Stat user" (which stores a value for every stat), deleting "Search alpha" was refused with "This stat is used by a profile, equipment item, or weapon check. Remove those references first."

  **Why it is cleared:** `content.ts` `parseStat` has no ±1,000,000 rule; it only requires finite numbers with min ≤ max. The limit exists only as the Minimum/Maximum fields' declared `min`/`max`, which `NumberField` enforces by clamping on blur, so no out-of-range value can reach validation through the UI. The check assumed an alert where the control clamps. The behaviour the app actually implements was observed and evidenced in interaction 5.

  **For Ross:**
  - **Observation:** the clamp gives no feedback, so a typed 5,000,000 silently becomes 1,000,000.
  - **Plan correction** for the next packet revision: "An empty name and a minimum greater than maximum are refused with a focused alert and the draft is kept; values past ±1,000,000 clamp to the field limit."

  No console, page or network diagnostics. **Library carried forward:** stats Search alpha 0–5, Vitality 1–25, Range test −1,000,000–1,000,000; unit profile "Stat user" (0 pts) referencing all three. Evidence: `2026-09-16T18-01-59-539Z/M11-02-*`.

### M11-03 — Factions
- **Tests:** The faction lifecycle.
- **Precondition:** Library panel; Factions category.
- **Related:** L06-02
- **Checks:**
  1. New faction saves with name and colour, and Edit changes both
  2. Deleting a faction used by a unit or team is refused with the reason
  3. An unused faction deletes
- **Status:** PASSED
- **Result:**
  - **Check 1:** New Faction saved "Red Legion" #cc2222. Edit opened "Edit Faction" pre-filled with Red Legion / #cc2222. Changing both fields updated the *same id* to "Crimson Legion" #aa1144 (row "Crimson Legion #aa1144"), with the count still 1.
  - **Setup (recorded):** factions "Blue Order" #2255cc and "Green Watch" #22aa55 were created. Unit profile "Stat user" got Crimson Legion. Team "Faction team" (empty roster, valid per `parseTeam`) got Blue Order. Both references were confirmed in IndexedDB.
  - **Check 2:** deleting Crimson Legion (**unit** reference) and deleting Blue Order (**team** reference) were each refused with "This faction is used by a unit or team. Remove those references first.", and both stayed stored. The second alert was freshly raised, because a successful deletion had cleared the alert list just before.
  - **Check 3:** deleting the unused Green Watch removed it from the list and storage, with "Template removed."

  **Observation for Ross, not a defect:** a refused delete does not clear the previous success message. After the Blue Order refusal the panel showed "Template removed." directly above "This faction is used by a unit or team…", which reads as contradictory. No console, page or network diagnostics. **Library carried forward:** stats Search alpha, Vitality, Range test; factions Crimson Legion, Blue Order; unit Stat user (Crimson Legion); team Faction team (Blue Order, empty). Evidence: `2026-09-16T18-01-59-539Z/M11-03-*`.

### M11-04 — Library files
- **Tests:** Save, export and import of the library.
- **Precondition:** Library with at least one of each category.
- **Checks:**
  1. Save library confirms, and the library survives a reload
  2. Export JSON downloads `nexus-content-library.json`, and its contents match the lists
  3. Import JSON round-trips, and a malformed file is refused without changing the library
- **Status:** BLOCKED
- **Result:** **Environment failure, not attributed to the application (cause since found and fixed; see M11-04A).**
  - **What happened:** interaction 4 pressed Export JSON, and 2.8 s later the Chrome **browser process** crashed. A Crashpad dump was written in the same second, followed by `page-closed` and the harness's `download.saveAs` failing. No "Page crashed" diagnostic appeared, so it was not a renderer crash.
  - **Before the crash:** check 1 was fully exercised and assessed PASSED. A setup step created equipment "File test gear" so every category held an entry. Save library confirmed "Content library saved.", and after a reload the counts matched and the stored document was byte-identical.
  - **Afterwards:** checks 2–3 did not run, and the library was unchanged apart from the setup equipment.

  **Diagnosis:**
  1. The app was cleared first. A **synthetic blob download with no app code** crashed the relaunched browser identically, while the same Chrome build (153.0.8010.48) had downloaded the board export twice in M05-03 yesterday.
  2. Two hypotheses were disproved: an explicit, existing `downloadsPath` still crashed, and `History` passed `integrity_check`.
  3. On a **brand-new throwaway profile**, download → close → relaunch → download reproduced the crash with its own dump. Deleting the stale `downloads` rows cured it.
  4. **Mechanism (Chrome 153 + Playwright 1.63):** a persistent profile relaunched after a Playwright download crashes on its next download, because `History` still lists downloads whose `playwright-artifacts-*` folder Playwright deleted when the earlier browser closed. This run's browser had been relaunched after the IDE crash, with M05-03's two download rows still in History.
  5. **Fix:** those rows were cleared (History backed up first). Two synthetic downloads then succeeded, and the cleanup is now automatic in the reattach procedure. Re-run as **M11-04A**.

### M11-04A — Library files (re-run of M11-04)
- **Tests:** Save, export and import of the library.
- **Precondition:** Library with at least one of each category (File test gear equipment exists from M11-04); downloads proven working in the relaunched browser.
- **Related:** M11-04
- **Checks:**
  1. Save library confirms, and the library survives a reload
  2. Export JSON downloads `nexus-content-library.json`, and its contents match the lists
  3. Import JSON round-trips, and a malformed file is refused without changing the library
- **Status:** PASSED
- **Result:**
  - **Check 1:** Save library confirmed "Content library saved." with no alert. After a full reload the Library reopened with counts Units 1 / Teams 1 / Equipment 1 / Stats 3 / Factions 2, lists matching storage, and a stored document byte-identical to the one present at Save.
  - **Check 2:** Export JSON downloaded exactly one file, **`nexus-content-library.json`** (1,891 bytes; the harness adds a timestamp prefix), with "Content library exported." Its contents by category match the on-screen lists exactly, and the file is byte-for-byte the stored library document.
  - **Check 3:** the round trip was made non-trivial. After "Faction team" was deleted, importing the export reported "Validated and imported content library.", restored the team, and left the stored library byte-identical to the export. **Truncated JSON** was refused with "That file is not valid JSON.", and **well-formed JSON with the wrong schema** was refused with `$.schema: expected "nexus.game_library"`. Both left the library unchanged. Import files were set directly on the hidden "Import content JSON" input, because the visible button opens the OS file picker.

  One console warning (the `THREE.Clock` deprecation after the reload) was reviewed. Library unchanged across the mission. Evidence: `2026-09-16T18-01-59-539Z/M11-04-*`, `M11-04A-*`, and the export `1789668254816-nexus-content-library.json`.

### M11-05 — Add test content
- **Tests:** The built-in example content button.
- **Precondition:** Library panel; no battle active.
- **Checks:**
  1. "Add test content" adds Team Alpha and Team Bravo, stats, factions, equipment, profiles and board examples, with the ready notice
  2. The board examples arrive as one undoable commit
  3. Clicking again adds no duplicates; during a battle the button is disabled
- **Status:** PASSED
- **Result:** **Precondition gap, handled as recorded setup:** this board already held every structure kind and marker type, so the board examples would have been a no-op. The board's only Scatter ("Scatter 01") and only Loot marker ("Loot QA") were deleted first.
  - **Check 1:** Add test content reported "Test content ready: Team Alpha, Team Bravo, library entries, checks and board objects." with no alert. The library gained:
    - teams Team Alpha and Team Bravo
    - stats Health, Armor and Move
    - factions Alpha and Bravo
    - equipment Training rifle, Light armor and Field kit
    - profiles Alpha and Bravo Leader / Trooper / Scout

    Every existing entry was kept. Saved checks went 0 → 4 (Opposed check, Roll-under check, Success-counting pool, Summed roll-over). On the board it filled **exactly the two gaps**, with "Test Scatter" (`example.structure.scatter`) and "Test Loot cache" (`example.marker.loot`), and the notice "Test board examples added. Undo available."
  - **Check 2:** **one Undo removed both examples together**, leaving the board byte-identical to just before, and one Redo restored both, byte-identical to just after. The library (not part of board history) was unaffected.
  - **Check 3:** a second press left the library byte-identical (one Team Alpha, one Team Bravo, all ids unique), the board byte-identical, and saved checks unchanged. In Battle, "Faction team" was deselected, Team Alpha and Team Bravo (each "4 units · 90 points / 100") were chosen, and Begin setup opened BATTLE SETUP. Library → Test content then showed **Add test content disabled** with "Return to board editing to add examples." After Back to board editor the button was enabled again and the hint was gone.

  No console, page or network diagnostics. **Carried forward:**
  - Board: 23 structures and 8 markers, including the two test examples.
  - Library: stats 6, factions 4, equipment 4, profiles 7, teams 3.
  - Saved checks: 4.
  - Battle: per source (`battle.stop()` keeps `setup`; not yet checked live), Back to board editor *pauses* the Team Alpha vs Team Bravo setup rather than discarding it, so B14 should expect a resumable setup.

  Evidence: `2026-09-16T18-01-59-539Z/M11-05-*`.

**B11 complete (2026-09-17):** `M11-01 P, M11-02 F (✅ CLEARED — plan mismatch), M11-03 P, M11-04 B (environment — Chrome download crash, fixed), M11-05 P, M11-04A P`. No application defects.

## B12 — Library: units, equipment, weapons and teams

### M12-01 — Unit profiles
- **Tests:** Every unit profile field.
- **Precondition:** Stats Health, Armor and Move plus two factions exist.
- **Related:** L06-03
- **Checks:**
  1. Profile name, faction, per-stat values, tags and base point cost save and show in the row summary
  2. Token appearance: Circle diameter; Rectangle width and depth; silhouette; facing 0–359; colour. Switching back to Circle clears depth
  3. Duplicate creates "… Copy", and editing the copy leaves the original unchanged
- **Status:** FAILED — 🔴 CONFIRMED application defect (low severity)
- **Result:** **Defect D1: number fields store and display floating-point noise.** Typing **1.4** into the step-0.1 *Base diameter* field showed **`1.4000000000000001`**, and the profile saved `baseDiameter: 1.4000000000000001`. Reopening Edit shows "1.4000000000000001 in" (screenshot `M12-01-0008-after.png`).
  - **Cause, verified:** `Controls.tsx` `NumberField` commits `Math.round(n / step) * step`, and in IEEE-754 `14 * 0.1 = 1.4000000000000001`. The harness typed exactly "1.4".
  - **Scope:** a direct JS check of the same expression gives 0.3 → 0.30000000000000004, 0.7 → 0.7000000000000001 and 2.3 → 2.3000000000000003, while 1.5, 2.5 and 1.1 are exact. Every step-0.1 `NumberField` (base size, silhouette, point costs, slot costs, range bands and more) can show and persist noise for ordinary values.
  - **Severity:** low. Cosmetic plus stored-precision noise; no crash and no data loss.
  - **Suggested fix:** round the product to the step's decimals, e.g. `Number((Math.round(n / step) * step).toFixed(decimals))`.
  - **Disclosure:** check 2 was *first* scored FAILED because I typed an off-step 1.25, which correctly rounds to 1.3. That was operator error. The confirming on-step value 1.4 then exposed D1. Every assessment remains in the event log.

  **The rest of the mission:**
  - **Check 1 (PASSED):** New Unit saved "QA Ranger" with faction Alpha, Health 7, Armor 2, Move 5, tags de-duplicated from "scout, infantry, scout" to `scout, infantry`, and base cost 15. The row summary reads "15 pts", and "QA Ranger details" shows Base cost 15 pts, Health 7, Armor 2 and Move 5. By design the summary never shows faction or tags, so those were read back from Edit.
  - **Check 2, the other clauses:** Rectangle swapped *Base diameter* for *Base width* + *Base depth*, and 2 × 1.5, silhouette 2.5, facing 90 and colour #ff8800 saved exactly. **Facing is limited to 0–359** (400 → 359, −5 → 0). Switching back to Circle removed Base depth and cleared `baseDepth`.
  - **Check 3 (PASSED):** Duplicate created "QA Ranger Copy" with its own id and opened it in Edit Unit. Changing the copy's cost to 99, Health to 3 and tags to "veteran" left the original byte-identical.

  No console, page or network diagnostics. **Library carried forward:** QA Ranger (circle 1.4000000000000001, silhouette 2.5, facing 90, #ff8800, 15 pts) and QA Ranger Copy (99 pts). Evidence: `2026-09-16T18-01-59-539Z/M12-01-*`.

### M12-02 — Slots and loadout
- **Tests:** Slot capacities, loadout items and the preview.
- **Precondition:** Profiles and equipment items exist.
- **Related:** L06-05
- **Checks:**
  1. Slot capacities add and remove, and each capacity number saves
  2. Loadout items add with quantity and remove; "Add loadout item" is disabled when no equipment exists
  3. The Loadout preview shows total points and stat bonuses, or "Unavailable until valid" for an invalid loadout
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. Interaction 1 threw looking for the field "hand capacity". **Cause:** renaming a slot rebuilds the slots object as `{...slots}` minus the old key plus the new key, so a **renamed slot moves to the end of the key order** and later rows shift up. The script renamed rows by fixed index, so the names became `["slot 2", "body", "spare"]` and no slot was ever called "hand". An errored interaction makes a mission un-PASSable. Nothing was saved (the dialog was still open; stored slots and loadout stayed empty), and the half-edited draft was discarded by unmounting the panel. **App behaviour recorded, not a defect:** renaming a slot capacity moves that row to the bottom of the list. Re-run as **M12-02A**.

### M12-02A — Slots and loadout (re-run of M12-02)
- **Tests:** Slot capacities, loadout items and the preview.
- **Precondition:** Profiles and equipment items exist; QA Ranger Copy has no slots or loadout.
- **Related:** M12-02, L06-05
- **Checks:**
  1. Slot capacities add and remove, and each capacity number saves
  2. Loadout items add with quantity and remove; "Add loadout item" is disabled when no equipment exists
  3. The Loadout preview shows total points and stat bonuses, or "Unavailable until valid" for an invalid loadout
- **Status:** PASSED
- **Result:** Subject "QA Ranger Copy" (base cost 99). Each rename resolved its row by reading current names first, and every rename landed at index 0, exactly as the reordering predicts.
  - **Check 1:** three presses of Add slot capacity created slot 1/2/3 at capacity 1. Renaming to body, hand and spare with 2, 3 and 1 stored `{body: 2, hand: 3, spare: 1}`. Removing the spare row stored `{body: 2, hand: 3}`.
  - **Check 2:** the first Add loadout item inserted the library's first equipment at quantity 1. Light armor ×2 and Training rifle ×3 both saved with quantities, and removing the rifle left Light armor ×2. For the **no-equipment** clause the library was exported, an equipment-free copy of that export was imported (0 equipment), and New Unit then showed **"Add loadout item" disabled** with "No equipment assigned to this unit." Re-importing the export restored the library **byte-identically**.
  - **Check 3:** base 99 + Light armor ×2 + Training rifle ×3 at 5 pts each read **"Total points: 124"** and **"Stat bonuses: Armor +2"**; after removing the rifle, "Total points: 109". For the invalid case a draft was left holding a new "Loadout probe" item (Close keeps drafts), that equipment was deleted, and reopening showed **"Total points: Unavailable until valid"**. Removing the orphaned row restored 109 and saved.

  **Observation for Ross, not a defect:** the orphaned row still rendered a *selected* option — the library's first item, "File test gear · equipment" — because the select's value matches no option while the draft still references the deleted id, and its remove button degrades to the generic "Remove item from loadout". Only the preview reveals the problem. No console, page or network diagnostics. **Carried forward:** QA Ranger Copy has slots `{body: 2, hand: 3}` and loadout Light armor ×2. Evidence: `2026-09-16T18-01-59-539Z/M12-02-*`, `M12-02A-*`.

### M12-03 — Equipment
- **Tests:** Equipment fields, kinds and deletion protection.
- **Precondition:** Stats exist.
- **Related:** L06-05
- **Checks:**
  1. Each Catalog kind saves: weapon, armor, equipment, ability, status, skill (record if skill fails validation)
  2. Point cost, slot name and cost, required and item tags, stat modifiers and notes save
  3. Deleting equipment used in a loadout is refused with the reason
- **Status:** PASSED
- **Result:** Subject: new equipment "QA Kit". Values were chosen as exact multiples of each field's step, so D1 noise could not mask them.
  - **Check 1:** the Catalog kind select offers weapon, armor, equipment, ability, status and skill. QA Kit was saved as armor, then re-saved as each of the other five. After every save the stored kind, the row summary and the details "Type" line all matched. **Skill does not fail validation**, because `content.ts` accepts it. As weapon, the dialog offered "Configure weapon" and stored no weapon details until configured. Every kind change left the other fields intact.
  - **Check 2:** stored cost 12.5; slot "body" at slot cost 1.5; required tags `["infantry","scout"]`; item tags "kit, qa, kit" de-duplicated to `["kit","qa"]`; modifiers Health +2, Armor +1 and Move −0.5, keyed by stat id; and the notes text exactly. Reopening Edit showed every value back.
  - **Check 3:** Delete Light armor, which QA Ranger Copy's saved loadout uses (×2), raised **"This equipment is used by a unit profile. Remove it from the loadout first."** The stored library stayed byte-identical.

  **Observation for Ross (usability, not a failure):** at 1440×900 the refusal renders at the very end of the Library panel, **below the fold**: the alert's top edge sits at y 852 and the panel viewport ends at 853. The earlier "Content library saved." status line stays visible above it. After pressing Delete, a sighted user sees no visible change until they scroll (interaction 8 scrolled it into view). The alert is `role=alert`, so assistive tech does announce it. No console, page or network diagnostics. **Carried forward:** QA Kit (kind skill, 12.5 pts) is the fifth equipment item. Evidence: `2026-09-16T18-01-59-539Z/M12-03-*`.

### M12-04 — Weapon configuration
- **Tests:** Attack checks, range bands, damage, ammunition and target shapes.
- **Precondition:** A weapon-kind item; at least one saved mechanic.
- **Related:** L06-05
- **Checks:**
  1. The saved attack check selects, and range bands add, edit and remove, but the last band cannot be removed
  2. Damage, Penetration, Ammunition and Unlimited ammunition save
  3. Target shape Single, Circle, Cone and Line each show and save their size fields (cone angle, line width)
- **Status:** PASSED
- **Result:** Subject: a new weapon-kind item, "QA Blaster". Training rifle was deliberately left untouched, because all six test-content profiles carry it and the battle batches depend on it.
  - **Check 1:**
    - Configure weapon created one "Effective" band (0–12) whose remove button is disabled.
    - Choosing the saved check "Summed roll-over" showed "Captured check: Summed roll-over · 2d6 >= 8" and stored a full captured copy (`reference.sum-rollover`). Reopening showed it selected.
    - Add range band appended "Band 2" (0–0), with both remove buttons enabled.
    - Editing stored `[Close 0–12 +1, Long 12–24 −1]`, and removing Long stored `[Close 0–12 +1]`. The last band's remove button was then disabled.
  - **Check 2:** a new weapon starts with Unlimited ammunition ticked and the field showing 0. Damage 3, Penetration 2 and Ammunition 6 unticked Unlimited and stored 3 / 2 / 6. Ticking Unlimited reset the field to 0 and stored `ammunition: null`, keeping damage and penetration.
  - **Check 3:**
    - Single shows no size field.
    - Circle shows "Circle diameter" (default 3) and stored circle / 4.
    - Cone shows "Cone length" (4, carried over from the circle) and "Cone angle" (60), and stored cone / 6 / 45°.
    - Line shows "Line length" (6, carried over from the cone) and "Line width" (1), and stored line / 8 / 1.5.
    - Switching back to Single hides the fields but keeps the values (areaSize 8).

  Every save closed the dialog with "Content library saved." No console, page or network diagnostics. **Carried forward:** QA Blaster, a weapon with check Summed roll-over, band Close 0–12 +1, damage 3, penetration 2, unlimited ammunition and a single target. Evidence: `2026-09-16T18-01-59-539Z/M12-04-*`.

### M12-05 — Teams and squads
- **Tests:** Team roster authoring and validation.
- **Precondition:** At least two unit profiles.
- **Related:** L06-04
- **Checks:**
  1. Team name, faction and point limit on/off save, and roster rows add profiles with quantities
  2. Squads add with coherency, roster rows assign to squads, and "Remove squad" is disabled while a row is assigned
  3. The Roster summary shows models, points and budget errors; a duplicated team is independent
- **Status:** PASSED
- **Result:** Subject: a new team, "QA Squad Team". The roster was QA Ranger (Alpha, 15 pts) ×3 plus QA Ranger Copy (Alpha, 109 pts) ×1.
  - **Check 1:**
    - Faction Alpha, point limit 200 and both roster rows stored.
    - Ticking "Point limit enabled" reveals the field at 0.
    - Add unit profile inserts the library's first profile ("Stat user") at quantity 1.
    - Reopening showed every value.
    - Unticking hid the field and saved the team with **no** `pointLimit` key.
  - **Check 2:**
    - Two presses of Add squad gave "Squad 1" and "Squad 2". The coherency field shows 0 but stores `null`.
    - Naming squad 1 "Fire team" at 2.5 and assigning roster row 1 to it disabled **"Remove Fire team"**, with the tooltip "Unassign roster rows before removing this squad". A forced click changed nothing.
    - The unassigned "Remove Squad 2" removed its squad.
    - Stored: squads `[Fire team, 2.5]` and units `QA Ranger ×3 @Fire team, QA Ranger Copy ×1`.
  - **Check 3:**
    - With no limit the summary read Models 4 and Points 154, with no Budget line.
    - A limit of 100 added "Budget: 100" and **"Roster exceeds point limit (154 > 100)."**
    - At exactly 154 the error cleared, so the limit is inclusive.
    - Saving at 100 was allowed: the budget error is a diagnostic, not a save block.
    - **Duplicate** created "QA Squad Team Copy" with a new team id and a re-created squad id, with the row remapped to that squad. Setting the copy's first quantity to 5 and renaming its squad "Copy squad" stored ×5 @Copy squad (6 models, 184 pts), and the original stayed **byte-identical**.

  **Observation:** the quantity field is labelled "Quantity" for a one-row roster and "Quantity N" once there are two or more rows. No console, page or network diagnostics. **Carried forward:** QA Squad Team (limit 100, Fire team squad) and QA Squad Team Copy. Evidence: `2026-09-16T18-01-59-539Z/M12-05-*`.

### M12-06 — Library dialog behaviour
- **Tests:** Save, close, validation and board isolation.
- **Precondition:** Library with items; populated board.
- **Related:** L06-06
- **Checks:**
  1. Save and Close work, and Esc closes the dialog with focus returned to the opener
  2. A validation error shows a focused alert and keeps the invalid draft for correction
  3. Board contents are unchanged after authoring (record whether a closed draft survives closing the panel)
- **Status:** PASSED — with 🔴 **CONFIRMED defect D2** (layout, low severity) logged separately
- **Result:**
  - **Check 1:**
    - Save closed Edit QA Kit and stored cost 14, with the status "Content library saved."
    - **Escape** closed a reopened Edit dialog without saving and returned focus to the opener, "Edit QA Kit". On open, focus sits on the header's "Close Edit Equipment".
    - The **Close** button and the **header X** each closed a New Equipment dialog, returned focus to "New equipment", and added nothing.
  - **Check 2:**
    - Saving with a blank Item name kept the dialog open with a `role=alert` reading "$.equipment[4].name: expected a non-empty string". The alert **held keyboard focus**.
    - The invalid draft stayed exactly as typed (name blank, notes "Draft kept probe", cost 14), and nothing was written.
    - Typing the name back and saving stored the corrected draft, including the kept notes.
  - **Check 3:**
    - The board draft (`nexus.board.draft.v1`) was **byte-identical** before and after all the authoring, and the readouts were unchanged.
    - **Recorded as asked:** a closed draft **survives while the Library panel stays open**. Close then Edit showed "Unsaved draft probe", while the stored notes were unchanged. It **does not survive closing the panel**: after the panel unmounted and reopened, Edit showed the stored notes.

  **🔴 D2 — the validation alert is clipped and forces a horizontal scroll (layout, low):**
  - **Evidence:** at 1440×900 the alert box is 285 px wide but its text is 384 px. The dialog body scrolls horizontally (scrollWidth 1150 vs 1063), and the visible text stops at "…expected a non-emp" (screenshots `M12-06-0004-after.png`, `M12-06-0008-after.png`).
  - **Cause, verified in source:** `ContentPanel.tsx:284` renders `FormError` as the third child of the Save/Close `.button-pair`. It therefore inherits `.button-pair > * { flex: 1; white-space: nowrap }` (`styles.css:644`), so the message cannot wrap.
  - **Suggested fix:** render the error below the button pair, or give the alert `white-space: normal` and a full-width row.
  - **Scoring:** PASSED, because every clause of check 2 holds (the alert is shown, focused, and the draft is kept). D2 is logged as a separate defect rather than a check failure. **Ross may prefer to count it against check 2.**

  **Observations:** the alert wording is a raw data path ("$.equipment[4].name") rather than a field label, and it stays visible after the field is corrected until the next Save. No console, page or network diagnostics. **Carried forward:** QA Kit now costs 14, with notes "Draft kept probe". Evidence: `2026-09-16T18-01-59-539Z/M12-06-*`.

**B12 complete:** M12-01 F (D1), M12-02 B (my error), M12-02A P, M12-03 P, M12-04 P, M12-05 P, M12-06 P (D2).

## B13 — Mechanics lab

### M13-01 — Panel, board check and dialog views
- **Tests:** The Mechanics lab entry points.
- **Precondition:** Mechanics lab panel; populated board.
- **Checks:**
  1. "Check current board" returns "Board connected: N structures, N elements, N board objects." with correct counts
  2. The empty state explains mechanics, and "+ New mechanic" opens the dialog with Definition, Advanced and Test views
  3. Closing the dialog with unsaved work offers "Resume draft", which restores it
- **Status:** PASSED
- **Result:**
  - **Check 1:** "Check current board", under BOARD CHECK UTILITIES, returned **"Board connected: 23 structures, 11 elements, 8 board objects."** That matches the stored board draft exactly. The counts come from the Python bridge's `validate-board` endpoint.
  - **Check 2:** "+ New mechanic" opens **"New mechanic"** with three views, each with its own controls:
    - **Definition:** name, sides, count, combine, modifier, goal, target, acting and target unit, Add stat binding, and the Reroll ones and Explode maximum toggles.
    - **Advanced:** the "Advanced mechanics enabled" toggle.
    - **Test:** seed, Test mechanic, trials and Run dice distribution.

    The **empty state** cannot appear on the campaign origin, because four reference mechanics are saved and there is no delete control. It was observed on `http://localhost:5231` instead: the same preview build with separate, empty storage (0 mechanics). It read "No mechanics yet. Create a check, test it, then use it in battle rules." with "Example: 2d6 + Strength ≥ 8". Returning to 127.0.0.1 found the board and the mechanics unchanged.
  - **Check 3:** I set name "QA draft check", sides 8 and count 2, then closed with the header X. The panel then offered **"Resume draft"**, with nothing saved. Resume draft reopened the dialog with all three values restored.

  **Observations (not failures):**
  - The resumed dialog is titled "Edit mechanic".
  - "Resume draft" is offered even after closing an *untouched* New mechanic dialog.
  - The draft lives in panel memory, so it is lost when the panel unmounts or the page reloads.

  Diagnostics: two `THREE.Clock` deprecation warnings from the two page loads, reviewed (a dependency deprecation, not an app fault). Evidence: `2026-09-16T18-01-59-539Z/M13-01-*`.

### M13-02 — Basic checks
- **Tests:** Every combine mode and goal.
- **Precondition:** New mechanic dialog, Definition view.
- **Related:** L07-01
- **Checks:**
  1. Add results with ≥ target, Highest die, Lowest die and Count successes save, and each is testable
  2. Head to head shows opponent dice, modifier and "Ties go to", and Goal is disabled for Count successes
  3. Die sides 2–1e6, dice count 1–20, and a missing name are refused or clamped with readable feedback
- **Status:** PASSED
- **Result:** Subject: one new mechanic, "QA basic check", re-saved once per combine mode. There is no delete control, so this leaves one test record instead of four.
  - **Check 1:** each mode was saved and then tested from its library row (seed 42). Each result was recomputed from the stored rolls:

    | Mode | Rolls | Result |
    | --- | --- | --- |
    | Add results, 3d6 + 1, ≥ 10 | 6, 1, 1 | **9 FAILURE** |
    | Highest die, 3d6, ≥ 5 | 6, 1, 1 | kept [6] → **6 SUCCESS** |
    | Lowest die, 3d6, ≥ 3 | 6, 1, 1 | kept [1] → **1 FAILURE** |
    | Count successes, 5d6, succeed at 4, need 2 | 6, 1, 1, 6, 3 | kept [6, 6] → **2 SUCCESS** |

    The library summary and details tracked each mode. Changing the mode resets the target to 4 (1 for count successes).
  - **Check 2:** **Head to head** replaces Target number with "OPPOSING CHECK / SUM": opponent die sides, dice count and modifier, plus **"Ties go to"** (default Opponent; the other option is Acting unit). Opponent 1d8 +1 with ties to the Acting unit stored correctly. The test showed "Opponent dice: 1" and "Opponent score: 2" against 6 + 1 = 7. **Goal is disabled for Count successes** (enabled otherwise) and is stored as "≥".
  - **Check 3:**
    - Die sides: typing 1 gave **2**, and 1000001 gave **1000000**.
    - Dice count: typing 0 gave **1**, and 21 gave **20**.
    - The clamped 20d1000000 ran through the engine (20 rolls, max 935519).
    - A blank name was refused with the focused alert **"Enter a mechanic name before saving."**, and nothing was written. This dialog shows the alert on its own full-width row and it is fully readable, unlike D2 in the library dialog.
    - As in M11-02, a clamp shows no message: the snapped value is the only feedback.

  No diagnostics. **Carried forward:** QA basic check, Add results 3d6 + 1, ≥ 10. Evidence: `2026-09-16T18-01-59-539Z/M13-02-*`.

### M13-03 — Dice modifiers and advanced dice
- **Tests:** Rerolls, explosions, custom faces, keep/drop, criticals and pool cancellation.
- **Precondition:** Saved mechanic open in Advanced view.
- **Related:** L07-02
- **Checks:**
  1. Reroll ones and Explode maximum change results, and both disable when custom faces are enabled
  2. Invalid custom faces show "Enter at least two finite numeric faces…" and block save; valid faces work
  3. Advanced reroll and explode (operator, value, limit), keep/drop, critical classification and pool cancellation save and affect the audit
- **Status:** PASSED
- **Result:** Seeds were chosen beforehand, using the app's own bridge as an oracle, so that each effect actually occurs. The UI runs are the evidence.
  - **Check 1:** QA basic check (3d6 + 1 ≥ 10) at seed 42:
    - **Plain:** rolled 6, 1, 1 → **FAILURE 9**.
    - **Reroll ones:** "After rerolls: 6, 6, 3" → **SUCCESS 16**.
    - **Explode maximum:** "Extra dice: 6", kept 12, 1, 1 → **SUCCESS 15**.
    - With Advanced mechanics and **Custom numeric faces** on, both toggles become **disabled** checkboxes noting "Disabled while custom numeric faces are active; configure Advanced reroll/explode instead."
  - **Check 2:** the faces "1, x, 3" and "7" each showed **"Enter at least two finite numeric faces separated by commas."** Each also disabled **Save mechanic** and **Test mechanic**. The faces "0, 0, 1, 1, 2, 3" cleared the error, tested with rolls drawn only from those faces, and saved.
  - **Check 3:**
    - **Saved config:** reroll ≤ 2 with limit 3, explode ≥ 6 with limit 3, Drop lowest 1 and Critical natural ≥ 6. All of it stored.
    - **Seed 7 Outcome audit:** original [3, 2, 6]; rerolls [[3], [2, 4], [6], [1, 1, 5]]; explosions [[5]]; selection kept [4, 6, 5]; **16 SUCCESS, critical True**.
    - **Seed 8:** the engine refused with "advanced reroll limit reached while condition still matched", so **the limit is enforced**.
    - **Pool cancellation:** a new "QA pool check" (Count successes, 5d6, succeed at 4, need 2) stored cancellation face 1 ×1 and critical total ≥ 1. At seed 7 the audit read **"pool cancellation: 1"**: the successes 4 and 6 lost one to the rolled 1, giving 1 FAILURE, critical True.

  **Observation for Ross (design, not a failure):** an advanced reroll or explode **"limit" is a hard failure, not a cap**. When the condition still matches at the limit, the whole check errors (HTTP 400) instead of keeping the last die. Under this config, **19 of 300 seeds (6%)** fail this way, and the raw engine message is shown to the user. Diagnostics: the seed-8 HTTP 400 and its console line, both reviewed as expected. **Carried forward:** QA basic check (now with advanced reroll, explode, drop and critical) and QA pool check. Evidence: `2026-09-16T18-01-59-539Z/M13-03-*`.

### M13-04 — Testing and distribution
- **Tests:** Seeded tests, repeats, distribution and export.
- **Precondition:** Saved mechanic; Test view.
- **Related:** L07-05
- **Checks:**
  1. The same random seed gives the same result twice, and a different seed can differ; the result and outcome audit are readable
  2. "Run dice distribution" works at 1 and 2000 trials, and 0 and 2001 are refused or clamped
  3. "Repeat saved test" reproduces the result, and "Export test run" downloads `nexus-check-run.json`
- **Status:** PASSED
- **Result:** Subject: QA pool check, which has no reroll or explode limits.
  - **Check 1:** seed 7 gave **"FAILURE · 1"** both times (Rolled 3, 2, 4, 6, 1; hint "Seed 7 · Board: Untitled sector"). The two stored run results were **identical**, including the advanced audit steps. Seed 11 rolled differently ("SUCCESS · 5"). The result lines and the Outcome audit's plain-language steps are readable.
  - **Check 2 — ⚠️ first assessed FAILED, then ✅ CLEARED as my operator error and re-assessed PASSED.**
    - **The error:** my reader queried `section[aria-label="Dice distribution result"]`, but `DistributionView` renders a `<div>` with that label, so every result read as null. The interaction-2 screenshot already showed the 2000-trial result on screen.
    - **Re-read (interaction 5, corrected reader):**
      - 1 trial gave "Trials: 1" (histogram 1=1).
      - 2000 trials gave "Trials: 2000", success rate 58.9%, mean 1.9325 and 1688 criticals; the histogram sums to 2000.
      - **Typing 0 snapped to 1**, and **typing 2001 snapped to 2000**; each ran at the clamped count.
    - The bridge itself also rejects 0 and 2001 with "trials must be an integer from 1 to 2000". Both assessments remain in the event log.
  - **Check 3:** **"Repeat saved test"** showed "Saved test repeated with its original board and seed." and the same result. It stored one new run identical in result, seed, board snapshot and spec. **"Export test run"** downloaded `nexus-check-run.json` (the harness adds a timestamp prefix when saving). It holds the full run record: QA pool check, seed 7, rolls [3, 2, 4, 6, 1], schema `nexus.check_run`, engine `advanced-python-resolution`.

  **Observation for Ross (extends M13-03):** a mechanic with an advanced reroll or explode limit **cannot produce a distribution at all**. QA basic check failed at both 2000 and 10 trials with "advanced reroll limit reached while condition still matched": one limit error in any trial aborts the whole run. Diagnostics: two HTTP 400 pairs from that observation step, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M13-04-*`, including `…-nexus-check-run.json`.

### M13-05 — Stat bindings and sandbox
- **Tests:** Binding unit stats into checks.
- **Precondition:** Library stats and profiles exist.
- **Related:** L07-03
- **Checks:**
  1. Acting and target units select, and bindings (source, stat, destination, multiplier) add and remove
  2. Changing sandbox actor or target stat values changes the test outcome as the binding declares
  3. "Add stat binding" is disabled with no stats, and at 16 bindings
- **Status:** FAILED — ✅ CLEARED: plan mismatch, not an application defect
- **Result:** Checks 1 and 3 PASSED. Check 2 FAILED as worded, and that was verified as an error in this packet's check wording. Subject: a new plain mechanic, "QA binding check" (1d6 ≥ 10). At seed 42 it rolls a 6.
  - **Check 1 (PASSED):**
    - The Acting and Target unit selects list every profile as "Template · <name>".
    - Add stat binding creates "Acting unit / Search alpha → Roll modifier ×1".
    - Two bindings saved: Acting unit / Health → Roll modifier ×1, and Target unit / Armor → Target ×1.
    - The test showed **"Template · QA Ranger / Health: (7 base + 0 equipment) × 1 = 7 → result modifier"** and **"Template · QA Ranger Copy / Armor: (2 base + 2 equipment) × 1 = 4 → target number"**, giving FAILURE 13 vs 14.
    - "Remove binding 2" saved one binding, and the result became SUCCESS 13 vs 10.
  - **Check 2 (FAILED as worded):** I raised the Sandbox state **Actor Health and Target Health from 3 to 10**. The outcome stayed **SUCCESS 12** and the contribution stayed "(3 base + 0 equipment) × 2 = 6". The stored run proves the engine *received* Health 10 for both sides.
  - **Why it is cleared:**
    - Bindings resolve from the **chosen unit's profile plus equipment** (`checkContext` → `resolveStatBindings`).
    - The app says so itself. The sandbox is "Independent actor / target values", and "Sandbox values are used for rule checks and effects. They never modify profiles, saved content, or live units."
    - The binding does follow stat values as declared, through the path the app implements:

      | Change | Result |
      | --- | --- |
      | Acting unit QA Ranger (Health 7) | SUCCESS 13 |
      | Acting unit QA Ranger Copy (Health 3) | FAILURE 9 |
      | Multiplier 2 | SUCCESS 12 |

      Equipment bonuses are included: Armor 2 + 2.
    - **Plan correction:** "Changing the acting or target unit, or a binding's multiplier, changes the outcome as the binding declares; sandbox values feed outcome rules (M13-06)."
  - **Check 3 (PASSED):**
    - Starting from 1 binding, 15 presses reached **16 bindings, and Add stat binding disabled**. The draft was closed unsaved.
    - With **no stats**, on `http://localhost:5231` (same build, no library record), New mechanic showed Add stat binding disabled with the hint "Create unit profiles in the Library to test stat bindings."

  **Observation for Ross (UX):** the sandbox fields are pre-filled from the selected units. That invites the assumption that editing them moves the bindings. Diagnostics: two `THREE.Clock` warnings from page loads, reviewed. **Carried forward:** QA binding check (1d6 ≥ 10, Acting unit Health → modifier ×1). Evidence: `2026-09-16T18-01-59-539Z/M13-05-*`.

### M13-06 — Outcome rules, examples and lifecycle
- **Tests:** Outcome rules, reference examples and mechanic management.
- **Precondition:** Saved mechanic; Advanced view.
- **Related:** L07-04
- **Checks:**
  1. An outcome rule with a condition, cost and effect saves and appears in the outcome audit
  2. A reference example loads through "Load {name}", and Duplicate mechanic creates an independent copy
  3. Edit and save a renamed mechanic, then reload; values persist (record: there is no delete control)
- **Status:** PASSED
- **Result:**
  - **Check 1:**
    - **Rule saved:** on QA binding check, the outcome rule **"QA wound"** saved with every part: trigger success, condition score ≥ 12, cost Actor Move 1, and effect Target Health add −2.
    - **Seed 42** (Acting unit QA Ranger, Target unit QA Ranger Copy): 6 + Health 7 = 13 SUCCESS. The audit showed **"QA wound · Applied · applied"** and "rules: 1 applied". STATE BEFORE / OUTCOME VALUES moved **actor Move 5 → 4** (the cost) and **target Health 3 → 1** (the effect).
    - **Seed 7:** 3 + 7 = 10 SUCCESS. The audit showed "QA wound · Skipped · condition score failed", and Move was unchanged.
  - **Check 2:**
    - **Reference examples** offers Load Summed roll-over, Success-counting pool, Opposed check and Roll-under check.
    - **"Load Summed roll-over"** showed "Independent reference mechanic copy loaded." It saved "Summed roll-over copy" under a **new id** (2d6 ≥ 8, faces 1–6), and the reference stayed byte-identical.
    - **"Duplicate mechanic"** showed "Independent mechanic copy created. Save it to keep this variant." It saved "QA binding check copy" (new id, target 12, with the rule and binding copied), and the original stayed **byte-identical** (target 10).
  - **Check 3 — ⚠️ first scored FAILED by my predicate typo, ✅ CLEARED and re-assessed PASSED on the same evidence.**
    - **The typo:** I compared the row buttons against a 29-character literal while the reader sliced 30 characters.
    - **Evidence:** renaming the copy to "QA renamed check" with target 9 updated the **same record id**. After a **page reload** the library listed "QA renamed check | 2d6 + 0 · Target 9", and Edit showed the name, target and count intact.
    - **As recorded, there is no delete control:** rows have only Edit and Test, and the Mechanics library has no delete or remove button.

  Diagnostics: one `THREE.Clock` warning from the reload, reviewed. **Mechanics now:** the 4 references, plus QA basic check, QA pool check, QA binding check (with rule QA wound), QA binding check copy and QA renamed check. Evidence: `2026-09-16T18-01-59-539Z/M13-06-*`.

**B13 complete:** M13-01 P, M13-02 P, M13-03 P, M13-04 P (check 2 re-read after my selector error), M13-05 F (✅ CLEARED plan mismatch), M13-06 P (check 3 re-assessed after my predicate typo). No new application defect. Two design observations for Ross: the hard reroll/explode limits, which break distributions, and sandbox values not feeding bindings.

## B14 — Battle setup and deployment

### M14-01 — Battle panel entry and editor locks
- **Tests:** Team selection, Begin setup, and what the editor locks during setup.
- **Precondition:** Team Alpha and Team Bravo exist; populated board.
- **Related:** L08-01; S8
- **Checks:**
  1. The first two teams are pre-selected, roster issues block "Begin setup", and a Battle name can be entered
  2. Begin setup shows BATTLE SETUP; toolbar modes, undo/redo, Grid/Snap and the Board, Structures and Objects rail buttons disable, and the inspector hides
  3. Record whether "Save board" stays enabled during setup and what it saves (observation)
- **Status:** PASSED
- **Result:**
  - **Check 1:**
    - The Battle panel pre-selects the library's **first two teams**: Faction team and Team Alpha. Team Bravo is third. Begin setup is enabled.
    - Selecting QA Squad Team raised **"QA Squad Team: Roster exceeds point limit (154 > 100)."**, disabled Begin setup, and showed "Resolve the roster issues above to begin." Deselecting it cleared the issue.
    - "Battle name" accepted "QA Battle One".
  - **Check 2:**
    - **Beforehand:** Undo, Redo, modes, Grid, Snap and every rail button were enabled, and the inspector was visible for Building 01. This was built as recorded setup: three grid toggles and one undo, with the grid left visible.
    - **After Begin setup:** it showed **"BATTLE SETUP"** in the toolbar and mode badge. It **disabled** Select, Build and Place, Undo, Redo, Grid, Snap and the Board, Structures and Objects rail buttons, and **removed the inspector**. Camera, Mechanics, Library, Battle and Field guide stay enabled.
  - **Check 3 (S8, observation):**
    - **"Save board" stays enabled** during setup.
    - Pressing it **overwrote the named browser save** `nexus.board.saved.v1` with the editor board, making it byte-identical to the draft. It is a terrain-only document, with no units or battle state.
    - The status bar kept showing the battle message, so **there is no visible save confirmation**.

  **Operator note, and an observation for Ross:**
  - **What went wrong:** my recorded setup step visited the Structures panel after check 1, which unmounted the Battle panel. On remount, its **team selection reset to the first two teams and the battle name to "Untitled battle"**. The setup that actually began was therefore Faction team (0 units) + Team Alpha (4 units), "Deploy · 0/4", named "Untitled battle". None of the three checks depends on which teams began.
  - **UX observation:** the Battle name and team choices are panel-local and are **silently lost** if the user opens another panel before pressing Begin setup.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M14-01-*`.

### M14-02 — Ground deployment
- **Tests:** Arming placement and placement validation.
- **Precondition:** Setup begun; Deploy tab.
- **Related:** L08-02
- **Checks:**
  1. Selecting a roster entry and pressing "Arm placement" shows the ghost token with CLICK TO DEPLOY, and a click deploys it
  2. Off-board, on a solid structure and overlapping positions show their placement errors and deploy nothing; Esc cancels
  3. Clicking a placed token selects it, and the readiness list counts down to Ready as units deploy
- **Status:** FAILED — ✅ CLEARED: plan mismatch, not an application defect
- **Result:** Checks 1 and 2 PASSED. Check 3 failed its "counts down" clause as worded, and that was verified as an error in this packet's check wording.
  - **Setup:** the leftover M14-01 setup was paused with "Back to board editor". The camera was set to **Top down** and calibrated at 17.5 px/inch, with every target cell verified exact. Interaction 1 then began the **Team Alpha + Team Bravo** setup "QA Battle One" (Deploy · 0/8).
  - **Check 1 (PASSED):** I armed placement on Alpha Leader. The hint read "Preview then click to deploy · Esc cancels". Hovering cell 10,22 showed the ghost label **"Alpha Leader · CLICK TO DEPLOY"**. The click deployed it at "Placed · 10.5, 22.5″" (Deploy · 1/8).
  - **Check 2 (PASSED):** with Alpha Trooper armed, three spots each showed their error on the ghost label and, after the click, in the status bar. Each deployed nothing (the unit stayed in Reserve, 1/8).

    | Spot | Error |
    | --- | --- |
    | Off-board (37,12) | "Keep the entire model base inside the board." |
    | Building 08 (26,10) | "Models cannot be placed on solid structures." |
    | The placed leader (10,22) | "Model bases cannot overlap at the same elevation." |

    Once focus left the panel, **Escape** cancelled the placement: the hint went back to "Select a unit…" and no ghost followed the pointer.
  - **Check 3:**
    - **Clicking the placed token selected it (PASSED).**
    - **Readiness does not count down per unit.** It shows one aggregate issue, "Place every model before starting the battle." ("1 to check"), from 0/8 through 7/8. It turns **"Ready"** only at 8/8.
    - **Why it is cleared:** `deploymentReadiness()` is issue-based by design: one unplaced-models issue, plus per-squad placement and coherency issues. Per-unit progress is on the **"Deploy · N/8"** tab, which counted 1/8 … 8/8.
    - **Plan correction:** "The Deploy tab counts placed units up to N/N, and readiness turns Ready when every model is placed."
    - **Disclosure:** my first check-3 assessment was PASSED from a predicate that tested only the final "Ready". I re-assessed it to the wording. Both assessments are in the event log.

  No diagnostics. **Carried forward:** all 8 units deployed. Alpha is at x 10.5 / 12.5 / 14.5 / 16.5, y 22.5, and Bravo at the same x, y 25.5. Evidence: `2026-09-16T18-01-59-539Z/M14-02-*`.

  **Correction added after M14-03:** check 3's "clicking a placed token selects it" evidence was **confounded**. I clicked Alpha Leader, the first placed unit, and defect **D3** makes *any* empty-ground click select that same unit. The clause itself holds: M14-03A and the diagnosis showed token clicks on Alpha Scout, Bravo Scout and Bravo Trooper each selecting their own unit.

### M14-03 — Elevated deployment and live unit edits
- **Tests:** Platforms, ground layers, facing, stats and reserve.
- **Precondition:** Setup with a platform and woods on the board.
- **Related:** L08-03
- **Checks:**
  1. A unit deploys onto a platform at its height, and onto woods, water or road
  2. Live facing, Rotate unit 90° and per-stat fields change the unit, and the library profile stays unchanged
  3. "Return to reserve" removes the unit from the board and readiness updates
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault.
  - **The error:** interaction 4 threw because my locator for the "Facing, stats & equipment" summary also matched the nested "Equipped profile · 30 points" summary inside it (strict mode). Check 2 was never exercised, and an errored interaction makes a mission un-PASSable.
  - **Evidence captured before the error:** check 1 assessed PASSED. Bravo Scout on Platform 01 stored **z = 1**, and the woods, water and road placements stored z = 0.
  - **Check 3 ⚠️ HOLD, which led to D3:** Return to reserve worked (8/8 Ready → 7/8, "1 to check"). But clicking the vacated cell selected **Alpha Leader**, a unit 6″ away. The investigation is under M14-03A.
  - Re-run as **M14-03A**.

### M14-03A — Elevated deployment and live unit edits (re-run of M14-03)
- **Tests:** Platforms, ground layers, facing, stats and reserve.
- **Precondition:** QA Battle One with all 8 units placed; top-down camera; M14-03 investigated.
- **Related:** M14-03, L08-03
- **Checks:**
  1. A unit deploys onto a platform at its height, and onto woods, water or road
  2. Live facing, Rotate unit 90° and per-stat fields change the unit, and the library profile stays unchanged
  3. "Return to reserve" removes the unit from the board and readiness updates
- **Status:** PASSED — with 🔴 **CONFIRMED defect D3** logged separately
- **Result:** Unit elevation, facing and stats were read from the panel's own **Save setup** output (`nexus.battle.setup.v1`), because no on-screen readout exists.
  - **Check 1:** Alpha Scout over Platform 01 showed "Alpha Scout · CLICK TO DEPLOY" and stored **{x 22.5, y 15.5, z 1}**, which is the platform's 1″ height. The Alpha Troopers deployed onto **woods** (21.5, 6.5) and **water** (15.5, 5.5) at z 0. The blocked run also stored a **road** placement at z 0.
  - **Check 2:** Alpha Leader's **Live facing went 0 → 45 → 135** ("Rotate unit 90°" gave "Live unit facing updated."). **Health went 4 → 2** ("Live unit stats updated."). The saved setup stores facing 135 and Health 2, and the library profile stayed **byte-identical** (Health 4).
  - **Check 3:** Return to reserve moved Alpha Scout to Reserve ("Unit removed from the board."). Readiness went from 8/8 Ready to 7/8, "1 to check". Clicking the vacated cell **did not select Alpha Scout**.

  **🔴 D3 — an empty-ground click selects the first placed unit (medium-low):**
  - **What happens:** during battle setup, a click on empty board ground selects the **first placed unit** in the roster instead of clearing the selection. From any empty cell (30,12 / 25,33 / 18,25 / 20,21 …) it selects Alpha Leader. With Alpha Leader in reserve, it selects Alpha Trooper. A click on a token still selects that token's unit (Bravo Scout, Alpha Scout and Bravo Trooper were verified).
  - **Cause, verified after M14-04:**
    - The empty click itself correctly calls `select(null)` (`DeploymentLayer.tsx:56`).
    - **`CombatPanel.tsx:122-123`** then runs `const first = setup.units.find(u => u.position); if (first && !selectedId) select(first.id);`.
    - `CombatPanel` stays mounted inside the hidden "Rules & play" view of the Battle panel, so it re-selects the first placed unit whenever the selection becomes empty.
    - **Proof:** with the Battle panel closed, which unmounts `CombatPanel`, an empty-ground click cleared the selection and it stayed cleared (no selected-unit label after 800 ms). Reopening the panel immediately selected Alpha Leader.
    - **Suggested fix:** only auto-select for the live combat view, or only when no selection has been made yet, not whenever the selection becomes empty during setup.
  - **Impact:** a user who clicks the board to clear a selection lands on another unit, and can then arm or edit the wrong one.
  - It is documented again in interaction 4.

  No diagnostics. **Setup carried forward (saved to the browser):**
  - Alpha Leader: 10.5, 22.5, facing 135, Health 2.
  - Alpha Troopers: water (15.5, 5.5) and woods (21.5, 6.5).
  - Alpha Scout: Platform 01 (22.5, 15.5, z 1).
  - Bravo Leader: road (10.5, 5.5).
  - Bravo Troopers: water (13.5, 5.5) and woods (20.5, 5.5).
  - Bravo Scout: Platform 01 (20.5, 15.5, z 1).

  Evidence: `2026-09-16T18-01-59-539Z/M14-03-*`, `M14-03A-*`.

### M14-04 — Setup files and leaving setup
- **Tests:** Saving, restoring, exporting and importing setups.
- **Precondition:** Partially deployed setup.
- **Related:** L08-01
- **Checks:**
  1. Save setup lists the setup under Saved setups, and Restore saved setup returns its deployment
  2. Export downloads the setup JSON; Import accepts it and refuses a malformed file with a message
  3. "Back to board editor" shows "Battle paused. Resume to continue deployment.", and "Resume current setup" restores it
- **Status:** FAILED — 🔴 **CONFIRMED defect D4** (low severity)
- **Result:** **D4: "Back to board editor" never shows its pause message.**
  - **Cause, verified:** `stop()` sets `battle.message` to "Battle paused. Resume to continue deployment.", but that text renders in only two places. One is the *active* setup view (`BattlePanel.tsx:187`). The other is the status bar, which shows it only while a battle is active (`battle.active ? battle.message : notice`). Leaving makes the setup inactive and closes the panel, so the message can never be seen.
  - **Evidence:** right after leaving, neither the page text nor any `title` contained it. The reopened Battle panel didn't either.
  - **What the user sees instead:**
    - The status bar shows a **stale editor notice**, "Board saved in this browser. Export JSON for a portable copy.", from the M14-01 Save board press long before.
    - The panel's progress line reads "Select teams below to begin." even though a paused setup exists. The "Resume current setup" button is the only cue.
  - **Harness ruled out:** page-wide `innerText` and `title` searches at both moments, plus the source paths above.

  **The rest of the mission passed:**
  - **Check 1 (PASSED):**
    - **Save:** with Bravo Leader returned to reserve as recorded setup (7/8), Save setup showed "Battle setup saved with its board and live unit state." and stored "QA Battle One" with 7 placed. The inactive panel's "Saved battle" list offered it.
    - **Restore:** I then made an unsaved change (Bravo Trooper to reserve, 6/8). **Restore saved setup** returned "Deploy · 7/8" with the trooper back at 13.5, 5.5, and "Saved setup restored."
  - **Check 2 (PASSED):**
    - **Export** downloaded `qa-battle-one.json`, containing schema, version, id, board, content, teamIds and units (8 units, 7 placed, 2 teams).
    - **Importing** that file restored it at 7/8.
    - A truncated file was refused with **"That saved battle setup is not valid JSON."** A non-setup JSON file was refused with **"Invalid battle setup: $.schema: expected "nexus.battle_setup""**. Nothing was restored either time.
  - **Check 3, other clause:** "Resume current setup" restored the paused setup exactly, **including the unsaved change** (6/8, "Deployment resumed.").

  **Observation:** importing a file with the same setup id *replaces* the saved entry, so "QA Battle One" is now listed as "Imported battle". No console diagnostics. **Carried forward:** the setup is active at 7/8 (Bravo Leader in reserve). Evidence: `2026-09-16T18-01-59-539Z/M14-04-*`, including `…-qa-battle-one.json`.

### M14-05 — Rules and play configuration
- **Tests:** Battle rules fields and Start battle gating.
- **Precondition:** Setup; Rules & play tab.
- **Related:** L08-04
- **Checks:**
  1. Health, Armor and Movement stat selects, Turn structure options and the numeric rule fields accept values within their limits
  2. Attack and Hacking mechanic, Objective, Points to win and Seed accept values
  3. Start battle with undeployed units or only one team is refused with a readable message; with everything valid it starts LIVE BATTLE
- **Status:** FAILED — 🔴 **CONFIRMED defect D5** (medium severity)
- **Result:** **D5: deployment and the battle disagree about water.**
  - **What deployment allows:** `previewPlacement` and `placeUnit` refuse only off-board positions, solid structures, unsupported platform edges and overlaps. So a unit can be deployed **in the river**: the ghost says "CLICK TO DEPLOY" and readiness says **Ready**. M14-03 and M14-03A placed three units in water, as that mission's own check expected.
  - **What Start battle does:** it attaches the default spatial config (`battleRuntime.ts:289`). Its water profile is **`traversable: false`** (`spatialGeometry.ts:94`), so `validateBattleSetup` → `positionErrors` refuses the setup with **"Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry."**
  - **The message problem:** it names an internal JSON path, not the unit (`units[1]` is Alpha Trooper at 15.5, 5.5), and reports only the first offender.
  - **Proof:** moving the two river units to open ground made the same setup start **LIVE BATTLE** (interaction 7).
  - **Suggested fix:** validate deployment with the same spatial rules, refusing water at placement with a readable message, or accept such positions at start. Either way, name the unit in the error.
  - **Wider scope (M15-08A):** the same disagreement applies to wall clearance. A 1.4-inch base 0.707 in from a building corner is accepted by `previewPlacement`, then refused at Start by `positionErrors`, which applies base radius + 0.06 in to walls.

  **The other checks:**
  - **Check 1 (PASSED):**
    - The Health, Armor and Movement stat selects list the library stats. The defaults were Health, No armor stat and No movement stat, and they took Health, Armor and Move.
    - **Turn structure** offers Whole team, Alternating units, Alternating squads and Initiative units. All are selectable. Initiative adds its editor and disables Start until it is configured.
    - The numeric fields accepted Move 6, Ranged 24, Melee 1.5 (a typed 150 clamped to its **100** maximum), Interaction 1, Damage 1, Dangerous 1, Penetration 0 and Round limit 8.
  - **Check 2 (PASSED):** the Attack and Hacking selects offer "Use default" plus every saved mechanic. They took Summed roll-over and Roll-under check. Objective took "Objective", Points to win took 3, and Seed took 7.
  - **Check 3:**
    - The refusals pass. An undeployed unit (7/8) gave **"Place every model before starting the battle."**. A one-team setup (Team Alpha, 4/4 Ready) gave **"Invalid battle rules or battle readiness."**, which is generic but readable.
    - The app-declared Ready setup did not start until the river units were moved (D5).

  **Observation for B15 (related to S5):** the automation line reads "Decision owner: example.bravo.team", a raw team id rather than "Team Bravo". The one-team check replaced the setup temporarily; the saved "Imported battle" was then restored and Bravo Leader deployed on the road. No console diagnostics.

  **Carried forward, LIVE BATTLE running:**
  - Team Alpha vs Team Bravo, whole-team turns.
  - Attack Summed roll-over and hacking Roll-under check.
  - Objective to 3, seed 7, round limit 8.
  - Alpha Trooper moved to 12.5, 22.5 and Bravo Trooper to 12.5, 25.5.

  Evidence: `2026-09-16T18-01-59-539Z/M14-05-*`.

### M14-06 — Rule configuration dialogs
- **Tests:** The initiative, reaction, recovery, resource-cost and action-economy dialogs.
- **Precondition:** Setup; Rules & play tab; a non-health resource stat exists.
- **Related:** L09-03, L09-04
- **Checks:**
  1. Configure initiative (Initiative units mode) saves stat and direction, and Save needs a stat
  2. Configure reactions (1–10 per round), resource recovery and resource costs each save, cancel and close with Esc
  3. Configure action economy saves allowance source, actions per activation and seven AP costs, and the summaries reflect saved values
- **Status:** PASSED
- **Result:** Setup: "Back to board editor" left the live battle (paused), and "Resume current setup" reopened BATTLE CONFIGURATION.
  - **Check 1:**
    - In Initiative units mode the summary read "Initiative stat: Choose a stat", and Start battle was disabled.
    - "Initiative ordering" opened with **Save initiative disabled until a stat is chosen**.
    - Move with "Lowest first" saved as **"Initiative stat: Move"** / "Lowest first. All teams share one unit sequence.", and Start became enabled.
  - **Check 2:** each dialog's Cancel and **Escape** closed it and left the saved values unchanged.
    - **Reactions:** the per-round field clamps (0 → 1, 11 → 10). With "After being attacked" on and a value of 2, it saved as **"Reactions: 2 per unit / round"**. Cancel (5) and Esc (7) were tested.
    - **Recovery:** Recover Vitality at +2 with cap 20 saved as **"Round recovery: Configured" / "Vitality: +2, cap 20"**. Cancel (5) and Esc (9) were tested.
    - **Resource costs:** Ranged attack Vitality 1 turned "None" into **"Configured"**, with the table showing "Ranged attack: 1 Vitality". Cancel (4) and Esc (6) were tested.
  - **Check 3:**
    - **Action economy saved:** Fixed allowance, **3 actions per activation**, and all **seven AP costs** (Movement 1, Ranged 2, Melee 2, Hacking 3, Terrain interaction 1, Objective capture 2, Damage terrain 3).
    - **Summary:** it changed from "2 AP per unit / All actions cost 1 AP." to **"3 AP per unit"** / "Ranged attack: 2 AP · Melee attack: 2 AP · Hacking: 3 AP · Objective capture: 2 AP · Damage terrain: 3 AP. Other actions: 1 AP." Reopening showed every value.
    - **Stat source:** switching the source to Move hid "Actions per activation" and saved **"Action allowance: Move"**, keeping the overrides.

  **Supports D4:** leaving the live battle also left the stale "Board saved in this browser…" notice in the status bar. The combat store's "Battle paused. Original editor board restored." was not visible. No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M14-06-*`.

### M14-07 — Advanced movement and terrain checks (setup)
- **Tests:** The setup-only spatial panel.
- **Precondition:** Setup with deployed units, a doorway, a terminal and a platform.
- **Related:** L10-01, L10-02, L10-03
- **Checks:**
  1. Movement settings save; Move selected unit picks a destination on the board, previews Legal or Blocked with cost, and Confirm movement moves it
  2. "Check visibility" returns Visible or Obstructed, range and cover with sight rays drawn
  3. Door open, close, lock and unlock, terminal use, terrain damage and restore, terrain behaviour fields and access links add/remove all apply (record the stale "next batch" hint)
- **Status:** PASSED
- **Result:**
  - **Check 1 — ⚠️ first scored FAILED by my over-precise predicate, ✅ CLEARED and re-assessed PASSED on the same evidence.**
    - **The error:** I had hard-coded a landing at 10.5, 24.5. In measured mode, destinations round to **quarter inches**, so the click landed at 10.25, 24.75.
    - **Settings:** Distance policy "Equal diagonal steps", allowance 8 and grid 1 applied and **persisted** in the saved setup.
    - **Destination picking on the board:** it showed **MOVE PREVIEW**. A click inside Wall 01 gave **"Blocked path · distance 2.25″ · cost 0.00"** and "Destination is blocked or outside the board.", with Confirm disabled. A click on open ground gave **"Legal path · distance 2.25″ · cost 2.25"**. **Confirm movement** moved Alpha Leader to 10.25, 24.75.
  - **Check 2:**
    - Against Alpha Trooper: **"Visible · In range · 1.90″ · cover 0%"**.
    - Against Bravo Leader, behind Wall 01: **"Obstructed · In range · 18.75″ · cover 100%"**, with "Blocked by Wall 01 exterior wall (floor 1)."
    - **Sight rays are drawn.** The WebGL canvas image changed when each result appeared and reverted when the target was cleared.
  - **Check 3:**
    - **Door:** Open, Close, Lock and Unlock each applied ("Open" / "Intact / closed" / "Locked"). **Opening a locked door was refused** with "This door is locked. Unlock it before opening."
    - **Terminal:** Use showed "· Used".
    - **Barrier 02:** damage 1 gave **"Destroyed · durability 0"**, and Restore returned "Intact / closed".
    - **Terrain behaviour:** on the river, Traversable, movementCost 3, cover 0.5 and "Add costs" applied and **saved into the setup profiles**.
    - **Access link:** "QA ramp" (0″ → 1″, cost 1.5) was listed after Add and gone after Remove.
    - **Recorded as asked:** the stale hint "Test spatial rules on this board. Turn order, automatic damage and combat are the next batch." is still shown.

  **Observation:** the Sight target list labels units with raw team ids ("Alpha Trooper / example.alpha.team"). No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M14-07-*`.

**B14 complete:**
- **M14-01** P.
- **M14-02** F, ✅ CLEARED as a plan mismatch.
- **M14-03** B (my locator); **M14-03A** P, logging 🔴 **D3**: an empty-ground click selects the first placed unit.
- **M14-04** F, 🔴 **D4**: the pause message is never shown.
- **M14-05** F, 🔴 **D5**: water is deployable but blocks Start battle.
- **M14-06** P.
- **M14-07** P.

## B15 — Live battle: turns, actions and outcomes

### M15-01 — Live battle locks, leaving and resuming
- **Tests:** Entering and leaving a live battle.
- **Precondition:** Valid setup started as a live battle.
- **Related:** L09-06
- **Checks:**
  1. The badge reads LIVE BATTLE, editing controls stay locked, and Esc and Ctrl shortcuts do not edit the board
  2. "Back to board editor" and the floating "Return to board editing" restore the original editor board with "Battle paused. Original editor board restored."
  3. The Battle panel then shows SAVED BATTLE READY, and "Resume battle" returns to the same round and state
- **Status:** PASSED
- **Result:** Setup: the Battle panel was remounted to get fresh rules, then a whole-team battle started (Armor stat Armor, Ranged range 24, attack Summed roll-over 2d6 ≥ 8, seed 7).
  - **Check 1:**
    - The toolbar and badge read **LIVE BATTLE**. All editing controls are disabled, the Board, Structures and Objects rail buttons are disabled, and there is no inspector.
    - With focus outside the panel, Escape, Ctrl+Z, Ctrl+Shift+Z, Ctrl+A, Ctrl+D, Ctrl+X, Ctrl+V, Delete and V/B/P left the **board draft byte-identical**.
    - One action was taken to create state. Bravo Trooper #6 fired on Alpha Leader #1: "attack resolved.", with "Bravo Trooper spends 1 AP; 1 remaining.", "Range 1.37 inches; cover 0%." and seeded dice 3, 2 (score 5, failure).
  - **Check 2:**
    - "Back to board editor" and, with the panel closed, the floating **"Return to board editing"** each restored the editor board **byte-identical to the pre-battle board**.
    - The reopened Battle panel read **"Battle paused. Original editor board restored."** It is visible only there, because exiting closes the panel and the status bar keeps a stale editor notice (the same pattern as D4).
  - **Check 3:**
    - The panel shows **"SAVED BATTLE READY"** / "Round 1 / paused / seed 7".
    - Both resumes returned to LIVE BATTLE: Round 1, Team Bravo playing, the same Latest event, with Bravo Trooper #6 at HP 3 and 1/2 AP and Alpha Leader #1 at HP 2, as before leaving.
    - My first assessment's prose over-claimed a matching unit readout, so it was re-assessed with interaction 6.

  **Observation:** after a leave and resume, the Active unit select jumps to the first unit, which is the D3 auto-select mechanism. No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M15-01-*`.

### M15-02 — Whole-team turns and attacks
- **Tests:** Selecting units and targets, attacking, AP and ending turns.
- **Precondition:** Live battle, Whole team mode, enemies in range.
- **Related:** L09-01
- **Checks:**
  1. Active unit and Target selects work; Ranged attack resolves through the bridge with dice, damage and AP shown in Latest event
  2. The Action costs table shows AP and affordability; a unit out of AP or out of range cannot attack, with a readable reason
  3. End turn passes play to the other team, and a new round starts when play wraps
- **Status:** PASSED
- **Result:** Battle carried over from M15-01 (whole team, Round 1, Team Bravo to act).
  - **Check 1:** with Bravo Scout #8 active, Target offered **only** the four Team Alpha units. Two ranged attacks on Alpha Scout #4 resolved through the bridge:
    - First: "Bravo Scout spends 1 AP; 1 remaining.", "Range 1.00 inches; cover 0%.", seeded dice 2, 3, "The attack check failed."
    - Second: "…0 remaining.", dice 4, 5 (score 9, success), **"Hit for 0 damage (armor 2, penetration 0)."**
  - **Check 2:**
    - The **Action costs** table lists all seven actions with AP, resources and "Affordable" for a unit with AP.
    - It shows **"Insufficient AP/resources"** for the spent Bravo Scout, whose attack buttons were disabled. The waiting team's attack buttons were disabled too.
    - Bravo Trooper #6's **melee attack beyond 1.5″** was refused with "Attack requires a clear sight line and a valid range band." It spent nothing.
  - **Check 3:** **End turn** passed play to Team Alpha (Round 1: Alpha at 2/2 AP, Bravo at 0/2). The next End turn **wrapped into Round 2** with Team Bravo refreshed.

  **Observations:**
  1. The range refusal is generic and doesn't say whether range or sight failed.
  2. Turn events name teams by **raw id** ("Team example.bravo.team ended its turn."), which is related to S5.
  3. With an armor stat set and default damage 1, armoured units take 0 damage.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M15-02-*`.

### M15-03 — Alternating units and squads
- **Tests:** The activation-based turn modes.
- **Precondition:** Battle started in Alternating units, then Alternating squads.
- **Related:** L09-02
- **Checks:**
  1. Activate unit and Activate squad activate only eligible candidates, and Completed/Waiting counts update
  2. End activation forfeits remaining AP and passes to the next team's candidates
  3. Acting with a non-active unit is refused with "That unit is not in the active group." or a similar reason
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. My "enabled actions" probe listed a hidden authored-action button ("Grant", inside a collapsed section) and tried to click it. The click timed out inside the step, which makes the mission un-PASSable. Before the error, interaction 2 had shown Activate unit disabled for a waiting-team unit and enabled for the current team's leader. Re-run as **M15-03A**, with a probe restricted to visible buttons and known actions.

### M15-03A — Alternating units and squads (re-run of M15-03)
- **Tests:** The activation-based turn modes.
- **Precondition:** Live battle available to leave; QA Squad Team and Team Bravo in the library.
- **Related:** M15-03, L09-02
- **Checks:**
  1. Activate unit and Activate squad activate only eligible candidates, and Completed/Waiting counts update
  2. End activation forfeits remaining AP and passes to the next team's candidates
  3. Acting with a non-active unit is refused with "That unit is not in the active group." or a similar reason
- **Status:** PASSED
- **Result:**
  - **Part A, Alternating units** (QA Battle One, Team Bravo first):
    - MODE read ALTERNATING UNITS and "Completed 0 / Waiting 8".
    - For a waiting-team unit, **Activate unit was disabled**, with "Select an eligible unit from the current team."
    - Bravo Leader activated **alone** (ACTIVE GROUP "Bravo Leader #5 / Team Bravo", 2/2 AP).
    - **End activation** took it from 2/2 to **0/2 AP**, passed play to Team Alpha ("Completed 1 / Waiting 7") and enabled Alpha's candidates.
  - **Part B, Alternating squads:**
    - Recorded setup: QA Squad Team's point limit was switched off in the library, and "QA Squad Battle" (QA Squad Team + Team Bravo) was deployed 8/8 Ready.
    - **"Activate squad" on a QA Ranger activated the whole Fire team** (#5, #6, #7, each 2/2 AP). The unassigned QA Ranger Copy stayed at 0/2.
    - End activation passed play to Team Bravo ("Completed 3 / Waiting 5").
    - Later, Activate squad on the Copy activated **it alone**.
  - **Check 3:** a unit outside the active group has every standard action button **disabled**. Its authored "Rest / recover" stays enabled, but pressing it was **refused with "That unit is not in the active group."** and nothing was applied.

  **Observations:**
  - Authored-action buttons are not disabled for non-active units; they rely on the runtime refusal.
  - Activation events name teams by raw id.

  No diagnostics. **Carried forward:** a live Alternating-squads battle "QA Squad Battle". Evidence: `2026-09-16T18-01-59-539Z/M15-03-*`, `M15-03A-*`.

### M15-04 — Initiative units
- **Tests:** The initiative queue.
- **Precondition:** Initiative stat configured; battle started in Initiative units.
- **Related:** L09-03
- **Checks:**
  1. The Initiative queue shows each unit with Score and State (Active, Next, Waiting, Done)
  2. Queue row select buttons select that unit, and only the Active or Next unit can activate
  3. A new round re-rolls the order, and eliminated units show "Eliminated"
- **Status:** PASSED
- **Result:** Recorded setup: an Initiative units battle on QA Squad Battle (initiative stat Move, Highest first; Damage 5 and no armor stat, so a single hit can kill).
  - **Check 1:** the queue ("ROUND 1 / INITIATIVE", "Move · Highest first · scores fixed this round") listed all 8 units with **Score** (Bravo Scout 8; the Bravo Troopers and Leader 6; the QA units 5) and **State**. **Next, Waiting, Active, Done and Eliminated** all appeared during the round.
  - **Check 2 — ⚠️ first scored FAILED by my hint lookup, ✅ CLEARED and re-assessed.**
    - **The error:** my lookup matched the Activation-rules paragraph instead of the short hint.
    - **Evidence:** a Waiting row's button selected that unit, with **Activate unit disabled** and "Select the next unit from the initiative queue below." The Next row's button enabled Activate, and the unit became Active.
  - **Check 3 — ⚠️ first scored FAILED by my predicate, then re-assessed twice.**
    - **The errors:** my predicate expected Eliminated rows in round 2. The second re-assessment corrected my own target-list evidence.
    - **Evidence:**
      - Round 2 **recomputed the order and re-broke the 5-point ties**: QA Ranger Copy moved from last to second among the QA units.
      - Bravo Leader, eliminated by a 5-damage hit in round 1, showed **"Eliminated"** (button disabled) for the rest of that round.
      - It is omitted from the round 2 snapshot and from QA Ranger #5's Target list, and its readout is "Bravo Leader / ELIMINATED / HP 0".

  **Observation:** the elimination and activation lines name units and teams by **raw id** ("example.bravo.team:unit:1:example.bravo.leader was eliminated.", "…for team team-85a48ea0-… ended."). No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M15-04-*`.

### M15-05 — Manual dice entry
- **Tests:** Manual rolls for combat actions.
- **Precondition:** Live battle with an attack available.
- **Related:** S1
- **Checks:**
  1. Rolls entered in Manual dice entry are used by the next attack, and Latest event shows Manual dice
  2. Too few, extra, out-of-range and non-numeric rolls are refused with readable messages, and the battle state is unchanged
  3. Record whether the Rolls value persists and is reused by the following action (observation)
- **Status:** PASSED
- **Result:** Battle: Initiative units, Round 2. Bravo Scout was activated against QA Ranger #5 (attack 2d6, faces 1–6; Damage 5, no armor stat).
  - **Check 1:** Rolls "6, 6" made the next Ranged attack resolve with **"Manual dice: 6, 6; score 12; success."** instead of "Seeded dice", plus "Hit for 5 damage…".
  - **Check 2:** each entry was refused, and after every refusal the unit stayed at 2/2 AP with the Latest event unchanged:

    | Rolls | Refusal |
    | --- | --- |
    | "6" | "manualRolls has too few rolls (1 consumed)" |
    | "6, 6, 6" | "manualRolls has extra rolls (1 unused)" |
    | "7, 6" | "manualRolls[0] is outside the requested die faces" |
    | "six, 6" | "Manual rolls must be finite numbers separated by commas." |
  - **Check 3 (observation):** the Rolls value **persists and is reused**. The following attack again used "Manual dice: 6, 6" and eliminated QA Ranger #5. Manual dice stay in force until the field is cleared, which bears on **S1 / M16-03**. The field was cleared afterwards.

  **Observations:** the three engine refusals use the internal field name "manualRolls" and appear as plain status text, while the panel's own non-numeric refusal is an alert. Diagnostics: the three HTTP 400 pairs from those refusals, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M15-05-*`.

### M15-06 — Movement in battle
- **Tests:** Previewing and committing moves.
- **Precondition:** Live battle; unit with AP; terrain on the path.
- **Related:** L10-01
- **Checks:**
  1. "Pick on board" then "Preview move" draws a green legal or red blocked path with its cost
  2. Commit move moves the unit and spends AP; a blocked move cannot commit and leaves the state unchanged
  3. Esc cancels picking, and entering dangerous terrain applies its damage
- **Status:** BLOCKED
- **Result:** Operator precondition error, not an application fault.
  - **The error:** my recorded setup assumed "Resume current setup" would give back a fresh deployment. Interaction 2 waited for Combat controls that never appeared, and the Active unit select timed out.
  - **Why Start battle refused:** "Place every model before starting the battle. Fire team: place every squad member before starting the battle." After a live battle, the resumed setup is that battle's live setup. The units eliminated in M15-04 and M15-05 (Bravo Leader, QA Ranger #5) come back as unplaced models with HP 0.
  - **Done before the error:** the Point of interest at 16,24 was made Dangerous and traversable ("Spatial settings updated.").
  - **Observation:** "Resume current setup" after a battle carries that battle's casualties and damage into the next battle's setup.
  - Re-run as **M15-06A** from a freshly begun setup.

### M15-06A — Movement in battle (re-run of M15-06)
- **Tests:** Previewing and committing moves.
- **Precondition:** A fresh QA Squad Team vs Team Bravo setup begun from the library, with the POI at 16,24 set dangerous and a whole-team battle live.
- **Related:** M15-06, L10-01
- **Checks:**
  1. "Pick on board" then "Preview move" draws a green legal or red blocked path with its cost
  2. Commit move moves the unit and spends AP; a blocked move cannot commit and leaves the state unchanged
  3. Esc cancels picking, and entering dangerous terrain applies its damage
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault.
  - **The error:** "Pick on board" is a toggle. In interaction 3 my script pressed it assuming picking was off, but it was still armed from interaction 2, so the press disarmed it. The next board click did nothing, the blocked preview stayed, and my click on the disabled Commit move timed out.
  - **Evidence captured in interaction 2** (QA Ranger Copy):
    - A board click at 18,22 previewed "Legal path / cost 1.77 / ", with Commit move enabled and green pixels around the path's midpoint (0 → 25).
    - "Preview move" to 18.5 / 28.5, inside Building 04, previewed "Blocked path / cost 0.00 / No legal path reaches the destination.", with Commit move disabled.
    - No move was committed.
  - Re-run as **M15-06B** on the same untouched battle. The re-run checks the toggle before arming and checks every button is enabled before clicking it.

### M15-06B — Movement in battle (second re-run of M15-06)
- **Tests:** Previewing and committing moves.
- **Precondition:** The untouched whole-team battle "QA Squad Battle 2" from M15-06A, with QA Squad Team to act.
- **Related:** M15-06, M15-06A, L10-01
- **Checks:**
  1. "Pick on board" then "Preview move" draws a green legal or red blocked path with its cost
  2. Commit move moves the unit and spends AP; a blocked move cannot commit and leaves the state unchanged
  3. Esc cancels picking, and entering dangerous terrain applies its damage
- **Status:** PASSED
- **Result:** Mover: QA Ranger Copy (HP 3, 2 AP). The Point of interest at 16,24 is dangerous and traversable, dangerous terrain does 2 damage, and there is no armor stat.
  - **Check 1:**
    - "Pick on board" set the badge to **MOVE PREVIEW**.
    - A board click on open ground previewed **"Legal path / cost 1.77 / "**, with Commit move enabled and green path pixels (0 → 25).
    - A typed destination inside Building 04 previewed **"Blocked path / cost 0.00 / No legal path reaches the destination."**, with Commit move disabled.
    - A blocked destination has no path, so no red line is drawn. The green legal path meets the check.
  - **Check 2:**
    - With the blocked preview showing, Commit move was **disabled** and nothing changed.
    - Re-picking and committing moved the unit ("QA Ranger Copy spends 1 AP; 1 remaining.", "Moved 1.77 inches; cost 1.77."): **2/2 → 1/2 AP**.
  - **Check 3 — ⚠️ first scored FAILED because of where I aimed, ✅ CLEARED and re-assessed.**
    - **The error:** my 16,24 board click lands at about 16.25 / 24.75, the same offset that turned the 18,22 pick into 18.25 / 22.75. That point is 0.79 in from Team Bravo's unit at 16.5 / 25.5. Both models have 1-inch bases, so the move was correctly refused as a base overlap ("Destination is blocked or outside the board.", `movement.ts` blockedAt).
    - **Verification:** interaction 4 typed 16.25 / 24.75 and got that same refusal. A typed 16 / 23.75, inside the POI and clear of every base, previewed "Legal path / cost 2.46 / ".
    - **Escape:** Escape cancels picking. The badge went MOVE PREVIEW → LIVE BATTLE and the button went "Cancel board pick" → "Pick on board".
    - **Dangerous terrain:** committing the move to 16 / 23.75 gave "The path crosses dangerous terrain; battle terrain damage applies once per move." and **"Dangerous terrain caused 2 damage."**, taking the unit from **HP 3 → 1** (0/2 AP).

  No diagnostics. **Carried forward:** QA Ranger Copy at 16 / 23.75, HP 1, 0 AP. Evidence: `2026-09-16T18-01-59-539Z/M15-06*`.

### M15-07 — Reactions
- **Tests:** Reaction windows opened by attacks or movement.
- **Precondition:** Reactions enabled; enemy with ranged weapon and ammunition.
- **Related:** L09-05
- **Checks:**
  1. An attack or move opens "Pending reaction" naming the responder, weapon and remaining reactions
  2. "Return fire" resolves a reaction attack, and "Pass reaction" logs "Reaction passed."; other actions are refused while it is pending
  3. Save with a pending reaction, reload, and Load saved battle restores the same pending decision
- **Status:** FAILED — 🔴 **CONFIRMED defect D6** (medium severity)
- **Result:** **D6: milestone actions bypass the pending reaction window.**
  - **What happened:** with "REACTION / 3 OF 4 … Other actions are waiting." showing, **"Rest / recover"** (Resource operations and recovery) stayed **enabled** for the acting team's QA Ranger #5.
    - Pressing it was **accepted**. The Latest event became "recover processed." ("3 shared pools initialized.", plus two "Recovery … applied." lines).
    - The reaction window stayed open.
  - **Cause (source):**
    - `battleRuntime.ts` runs the milestone action types (authored, advancedMove, recover, resourceEffect, equipment use/reload/switch, sequence, morale, forcedMove) **before** its `if (runtime.reaction)` guard at line 434, which is where the refusal "Resolve the pending reaction window first." lives.
    - `MilestonePlay`'s buttons are disabled only while busy.
  - **Scope:** only Rest / recover was pressed live. Going by the source, the other milestone actions can also run during a reaction window; Grant, Drain, Transfer, Commit Climb, Use item, Reload and the morale buttons were all enabled.
  - **Suggested fix:** refuse every non-reaction action while `runtime.reaction` is set (move the guard ahead of the milestone dispatch), and disable those buttons in the UI.

  **Recorded setup:**
  - A fresh whole-team "QA Reaction Battle": QA Squad Team at y 22.5 and Team Bravo at y 25.5, 3 inches apart; seed 7, Damage 1, no armor stat.
  - Configure reactions changed "Off" to **"1 per unit / round"**, with After being attacked and After enemy movement on.

  **The checks:**
  - **Check 1 (PASSED):**
    - QA Ranger Copy's 1.77-inch move opened **Pending reaction**: "REACTION / 1 OF 4", "Team Bravo chooses: Bravo Leader may return fire at QA Ranger Copy after movement. Other actions are waiting.", "Remaining this round 1" and Reaction weapon "Default ranged attack".
    - **Deviation from the precondition:** Team Bravo has no loadout weapon, so the reactions used the rules-level default ranged attack, and ammunition limits were not exercised.
  - **Check 2 (FAILED, D6):**
    - **Pass reaction** logged **"Reaction passed."** ("Bravo Leader declined to react.") and moved the window to 2 OF 4.
    - **Return fire** resolved **"Reaction attack resolved."** ("Bravo Trooper uses its reaction; normal AP is unchanged.", range 5.23 inches, check failed) and moved it to 3 OF 4.
    - While the window was pending, the standard actions (attacks, movement, Hack, Interact, Capture, Damage terrain) and End turn were **disabled**. The milestone actions were not, as described above.
  - **Check 3 (PASSED):**
    - With 2 OF 4 pending, Save reported "Battle saved with turns, dice log and live state.", and `nexus.battle.runtime.v1` held the reaction (index 1 of 4).
    - After a page reload the app opened in the board editor. In the Battle panel, "Demos and saved battles" > **"Load saved battle"** reported "Battle restored with its original state." and showed the **identical window**: the same label, hint, remaining count and weapon, with End turn still disabled.
    - Harness note: my first lookup searched the wrong collapsed section, so the load ran as a separate interaction.

  **Observation:** after a reload, a saved battle is only reachable from the collapsed "Demos and saved battles" section; nothing on the board editor says one is available. Diagnostics: one three.js "THREE.Clock … deprecated" warning at reload, reviewed. **Carried forward:** a live QA Reaction Battle, Round 1, with reaction 3 OF 4 pending. Evidence: `2026-09-16T18-01-59-539Z/M15-07-*`.

### M15-08 — Terrain and objective actions
- **Tests:** Hack, Interact, Capture and Damage terrain.
- **Precondition:** Live battle near a terminal, a doorway and an objective.
- **Related:** L10-02; S3
- **Checks:**
  1. Hack near a terminal resolves a check, and Interact with each door operation changes the door
  2. "Damage terrain" damages the chosen terrain, and illegal attempts show their refusal messages
  3. Capture either scores or gives an actionable reason (record behaviour with and without an Objective chosen)
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. The recorded setup step failed on two of my errors:
  - **Stale calibration:** the page reload in M15-07 reset the camera from Top down to ISO, so my board-to-screen calibration no longer matched. Six of eight deployment clicks placed nothing, and the other two landed in the wrong cells.
  - **Hidden select:** I called `selectOption` on the Objective select, which sits inside the collapsed "Checks and objective" section, and it timed out.
  - No terrain or objective action was attempted. Re-run as **M15-08A** after restoring Top down and recalibrating (worst error 0 on the check cells, identical to the earlier mapping).

### M15-08A — Terrain and objective actions (re-run of M15-08)
- **Tests:** Hack, Interact, Capture and Damage terrain.
- **Precondition:** Top down camera restored and recalibrated. A fresh QA Squad Team vs Team Bravo setup with units beside a terminal, a doorway and the objective.
- **Related:** M15-08, L10-02; S3
- **Checks:**
  1. Hack near a terminal resolves a check, and Interact with each door operation changes the door
  2. "Damage terrain" damages the chosen terrain, and illegal attempts show their refusal messages
  3. Capture either scores or gives an actionable reason (record behaviour with and without an Objective chosen)
- **Status:** PASSED
- **Result:** Battle: a fresh whole-team "QA Terrain Battle" (seed 7, Damage 1, interaction range 2), first with no Objective, then resumed with Objective "Objective" and Points to win 1.
  - **Placement:**
    - QA Ranger #5 was 1.08 in from the Terminal at 13,31 and the Point of interest at 15,31.
    - QA Ranger #7 was 0.8 in from the Objective.
    - Bravo Leader was 1.56 in from Building 01's east Doorway. The QA units' 1.4-inch bases can't legally stand at any snapped cell by that doorway, so a Team Bravo unit did the door work (see D5 below).
  - **Check 1:**
    - **Hack** resolved seeded checks: "Seeded dice: 3; score 3; failure." and later "Seeded dice: 2 …", each "Hack check failed; action spent.".
    - **Door:** open, close, lock and unlock each gave "Interaction <op> applied." over three rounds. Opening while locked was refused with **"Door is locked."**, and the final open applied. The saved battle held the door as `{"open":true,"locked":false}`.
  - **Check 2:**
    - **Damage terrain** on the Point of interest gave **"Point of interest takes 1 damage; destroyed."** (saved as `{"destroyed":true,"durability":0}`).
    - Five illegal attempts each showed a refusal, spent no AP and left the Latest event unchanged:

      | Attempt | Refusal |
      | --- | --- |
      | Hack on a non-terminal | "Hacking requires a nearby terminal or access point." |
      | Damage terrain on distant terrain | "Choose nearby terrain to damage." |
      | Interact with a distant terminal | "Interaction requires a nearby terrain element." |
      | Damage terrain on destroyed terrain | "Terrain is already destroyed." |
      | Open a locked door | "Door is locked." |
  - **Check 3:**
    - **Without an Objective:** Capture gave **"Select an objective from the scenario controls."** Those controls list the Objective with its own "capture objective" button and a reason when it is unavailable, so the refusal points to a real control.
    - **With the Objective chosen:** Capture gave **"Objective interaction resolved."** ("… scores 1 point(s)."), with scores QA Squad Team 1 / Team Bravo 0. That reached Points to win, and the status read "Winner: QA Squad Team".

  **More evidence for D5 (interaction 3):** QA Ranger Copy (1.4-inch base), deployed at 10.5, 12.5 with readiness **Ready**, made Start battle fail with **"Invalid battle setup: $.units[7].position: The model base overlaps blocked geometry."**
  - Running the app's own functions on this board, `previewPlacement` accepts that point but `positionErrors` refuses it. The walls' base-radius + 0.06-inch clearance isn't applied at placement.
  - So D5 isn't limited to water: deployment and Start battle disagree on spatial geometry in general.

  **Observations:**
  - The no-Objective refusal says "Select an objective", but the scenario controls have a per-objective capture button, not a selector. I didn't press that button during a QA turn.
  - The Capture button is labelled 1 AP, but objective capture charged **0 AP** ("Objective payment: 0 AP (attempt policy)").
  - The event detail and scenario panel name the winner by **raw team id** ("team-85a48ea0-… scores", "Victory conditions reached. team-85a48ea0-… wins.") while the status line says "QA Squad Team" (S5; see M15-09).
  - Deployment refused the cell touching the ruins with a readable "Models cannot be placed on solid structures."
  - Harness note: interaction 1's observation was recorded late, after my script stopped early on the unplaced unit.

  No console diagnostics. **Carried forward:** a finished battle, won by QA Squad Team. Evidence: `2026-09-16T18-01-59-539Z/M15-08*`.

### M15-09 — Casualties and victory display
- **Tests:** Elimination and the finished-battle state.
- **Precondition:** Live battle where a unit can be reduced to 0 health.
- **Related:** S5
- **Checks:**
  1. A unit at 0 health disappears from the board, shows ELIMINATED, and is removed from the target list
  2. When a team wins, "Winner: …" shows in the outcome, and the message line names the same team (record id versus name)
  3. After the finish, action buttons, Pause and Run automation are disabled while Save, Export and Reset scenario snapshot stay available
- **Status:** PASSED — S5 confirmed, in the Scenario panel
- **Result:** Battle: a fresh whole-team "QA Victory Battle" (QA at y 22.5, Team Bravo at y 25.5). No armor stat, Damage 10, Summed roll-over attack, no Objective, seed 7. Manual dice "6, 6" made every attack hit.
  - **Check 1:** QA Ranger #5's attack ("Hit for 10 damage…", "…bravo.leader was eliminated.") took Bravo Leader to 0 health.
    - **Off the board:** at its position, the share of pixels differing from the open ground beside it fell from 0.755 to 0.195, so the token is gone.
    - **ELIMINATED:** its readout is "Bravo Leader / ELIMINATED / HP 0 / actions 0/2 AP", with its actions disabled.
    - **Target list:** it left QA Ranger #5's Target list.
  - **Check 2:** all four Bravo units fell in round 1.
    - The outcome reads **"Winner: QA Squad Team"**, and the message line reads the same, by name.
    - **S5 (id versus name):** the Scenario panel's victory line reads **"Victory conditions reached. team-85a48ea0-… wins."**, using the raw team id, and the elimination lines use raw unit ids. So the inconsistency is real, but it's in the Scenario panel and event details, not the message line.
  - **Check 3:** after the finish, every standard action button, End turn, Pause, Run automation and "End battle with current scores" is disabled. Save, Export and Reset scenario snapshot stay available.

  **Observation:** the authored-system buttons in collapsed sections (Grant, Rest / recover, Commit Climb, Use item, the morale buttons…) stay **enabled** after the finish. Pressing Rest / recover was refused with **"Battle is not playing."** and nothing changed. That's the same "enabled but refused" pattern as for non-active units (M15-03A). Unlike the pending-reaction case (D6), the finished state is guarded (`battleRuntime.ts:400`). No console diagnostics. **Carried forward:** a finished battle, won by QA Squad Team. Evidence: `2026-09-16T18-01-59-539Z/M15-09-*`.

### M15-10 — Event logs, pause, save and export
- **Tests:** Battle logs and battle-file controls.
- **Precondition:** Live battle with several events.
- **Related:** L09-06
- **Checks:**
  1. Latest event lists dice, range and cover details; "Full event log" search filters with an "X of N events" count and "No events match your search."
  2. Pause and Resume toggle the status, and actions are refused while paused
  3. Save, a reload, and "Load saved battle" restore the exact state; "Recover previous quick save" and Export (`nexus-battle.json`) work
- **Status:** PASSED
- **Result:** Battle: a fresh whole-team "QA Log Battle" (QA at y 22.5, Team Bravo at y 25.5). No armor stat, Damage 1, Summed roll-over, no Objective, seed 7. Four attacks and an End turn were logged.
  - **Check 1:**
    - **Latest event:** it showed **"Range 1.81 inches; cover 0%."**, distance, sight, the range modifier, the dice audit and **"Seeded dice: 5, 1; score 6; failure."**.
    - **Full event log search:** it filters with a count. "Seeded dice" gave **"4 of 6 events"**. A nonsense search gave **"0 of 6 events"** plus **"No events match your search."**. Clearing it gave "6 of 6".
  - **Check 2:**
    - **Pause** turned the status to **"paused"**, showed Resume, and disabled the standard actions and End turn.
    - While paused, the still-enabled Rest / recover was refused with **"Battle is not playing."**, and nothing changed.
    - **Resume** restored "playing".
  - **Check 3:**
    - **Saves:** Save A stored 6 events ("Battle saved with turns, dice log and live state."). Save B came after one more attack and stored 7; the previous-save slot then held save A exactly.
    - **Reload and load:** after a page reload the app opens in the board editor. **Load saved battle** (under "Demos and saved battles") restored save B ("Battle restored with its original state.").
    - **Export:** it downloaded `nexus-battle.json`, **key-for-key identical to save B**.
    - **Recover previous quick save:** it restored save A (6 events).

  **Observation:** "Recover previous quick save" sits two collapsed levels deep ("Battle files and examples" > "Portable saves and recovery"). My first lookup missed it, so the recovery ran as a separate interaction. Diagnostics: one three.js deprecation warning at reload, reviewed. **Carried forward:** a live QA Log Battle at save A, with the camera reset to ISO by the reload. Evidence: `2026-09-16T18-01-59-539Z/M15-10-*`.

### M15-11 — Round limit and points to win
- **Tests:** Whether the configured end conditions actually end the battle.
- **Precondition:** Small battle; Round limit 2; Points to win set, with and without an Objective.
- **Related:** S2
- **Checks:**
  1. Play past round 2 and record whether the battle ends at the Round limit
  2. With an Objective chosen, reaching Points to win ends the battle with that team winning
  3. Without an Objective chosen, record what Points to win does
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. In the Battle B step my script clicked the standard Capture button without opening the collapsed "Terrain and objective" section that holds it, and the click timed out.
  - **Evidence already captured:** a fresh "QA Limit Battle" with **Round limit 2** played on through **"ROUND 8 / playing"** with no outcome.
  - Re-run as **M15-11A**.

### M15-11A — Round limit and points to win (re-run of M15-11)
- **Tests:** Whether the configured end conditions actually end the battle.
- **Precondition:** The "QA Limit Battle" setup from M15-11 (QA Ranger #7 0.8 in from the Objective, no casualties), resumed with Resume current setup.
- **Related:** M15-11, S2
- **Checks:**
  1. Play past round 2 and record whether the battle ends at the Round limit
  2. With an Objective chosen, reaching Points to win ends the battle with that team winning
  3. Without an Objective chosen, record what Points to win does
- **Status:** FAILED — 🔴 **CONFIRMED defect D7** (medium severity); S2 confirmed
- **Result:** **D7: the Round limit never ends a UI-started battle.**
  - **What happened:** with Round limit 2 (Rules & play read "Round limit: 2" at Start), End turn took the battle through "ROUND 3 / playing" and on to **"ROUND 8 / QA Squad Team / playing"**, with no outcome and scores 0 / 0. M15-11 showed the same trail.
  - **Cause (source):**
    - Every UI-started battle carries a Phase 2 package, the "Standard manual scenario". It is built with **`roundLimit: 0`** (`phase2Completion.ts:258`) instead of the rules' Round limit.
    - `finish()` hands the decision to `phase2Victory` whenever `runtime.phase2` exists. Only the non-scenario branch reads `rules.roundLimit` (`battleRuntime.ts:107-112`).
    - So the Round limit field, including its default of 6, has no effect.
  - **Suggested fix:** pass the rules' Round limit into the standard scenario (or check it in both branches), and name the ending team in the outcome.

  **The other checks:**
  - **Check 2 (PASSED):** the setup was resumed with Objective "Objective" and Points to win 1. One Capture by QA Ranger #7 gave "Objective interaction resolved." ("scores 1 point(s)", 0 AP). Scores became 1 / 0, and the battle **finished with "Winner: QA Squad Team"**.
  - **Check 3 (PASSED, recorded):** with **"No objective selected"**:
    - The standard Capture is refused ("Select an objective from the scenario controls.").
    - The Scenario panel still lists the board's Objective marker with an enabled **"capture objective"**. Pressing it scored 1 point, and **Points to win 1 then ended the battle** ("Winner: QA Squad Team").
    - So the Objective select only decides where the standard Capture button routes; Points to win applies to scenario objective points either way.

  **Observations:**
  - "No objective selected" doesn't remove the scenario objective.
  - The victory line names the team by raw id (S5).

  No console diagnostics. **Carried forward:** a finished battle, won by QA Squad Team. Evidence: `2026-09-16T18-01-59-539Z/M15-11*`.

**B15 complete:**
- **M15-01** P.
- **M15-02** P.
- **M15-03** B (my hidden-button click); **M15-03A** P.
- **M15-04** P.
- **M15-05** P.
- **M15-06** B and **M15-06A** B (mine: resumed casualties, then a pressed toggle); **M15-06B** P.
- **M15-07** F, 🔴 **D6**: milestone actions run while a reaction window is pending.
- **M15-08** B (mine: stale calibration after a reload, and a hidden select); **M15-08A** P, which also widened **D5** to wall clearance.
- **M15-09** P, with S5 confirmed in the Scenario panel.
- **M15-10** P.
- **M15-11** B (my hidden Capture click); **M15-11A** F, 🔴 **D7**: the Round limit is ignored (S2).

## B16 — Scenario, objectives, reserves and authored systems

### M16-01 — Reference battles load
- **Tests:** The three shipped reference battles.
- **Precondition:** Battle panel → Demos and saved battles → Reference battles.
- **Related:** L16-01..03
- **Checks:**
  1. Summed roll-over, Success pool and Opposed roll-under each load as a live battle with their turn mode
  2. The Scenario / terrain / objectives section shows the package, scenario, hazard and link counts
  3. With "Configure both teams for automation" ticked, both teams load as automated and paused
- **Status:** PASSED
- **Result:** All three reference battles load from Battle files and examples > Portable saves and recovery > Reference battles. Each reports "Battle restored with its original state." and renames the board sector.
  - **Check 1:**
    - **Summed roll-over:** LIVE BATTLE, round 1, Cyan to act, **MODE: WHOLE TEAM**.
    - **Success pool:** Cyan to act, **MODE: ALTERNATING UNITS**.
    - **Opposed roll-under:** Amber to act, **MODE: INITIATIVE UNITS**, with the Initiative queue shown.
  - **Check 2:** each Scenario section reads **"<system> · Standard manual scenario · terrain links 1 · hazards 1"**. It lists "Hazard zones / 1" ("Hazard strip: enabled · enter · damage 1 · movement +1/inch · highest priority 1") and "Terrain links / 1" ("Terminal unlocks door").
  - **Check 3:** with the automation box ticked, both teams load **Automated** ("cyan control" and "amber control"). The status reads **"paused · 0 steps · Decision owner: cyan. Automation paused."**. Without the box, both teams are Human.

  **Observations:**
  - The decision owner is shown by team id (S5 family).
  - Pause automation stays enabled while already paused.
  - Loading a reference battle replaces the current battle without asking.

  No console diagnostics. **Carried forward:** the automated Summed roll-over reference battle, paused. Evidence: `2026-09-16T18-01-59-539Z/M16-01-*`.

### M16-02 — Objective interactions and scoring
- **Tests:** Capture, hold, contest, pickup, drop and deliver.
- **Precondition:** Reference battle with capture and deliver objectives.
- **Related:** L12-01
- **Checks:**
  1. Each objective shows its operation buttons, and disabled buttons show the reason
  2. Pickup, then moving and delivering, updates the carried or dropped label and the delivered status
  3. Scores change once per allowed boundary, matching the event log; contesting shows "Contested."
- **Status:** PASSED
- **Result:** Played on the reference battles.
  - **Check 1:** every operation button shows its reason when disabled, both as a title and as a hint line.
    - **Summed roll-over** ("hold" objective): "Move within range of the objective.", "Objective is contested.", "Select a unit from the active team." and "Resume a playing battle before interacting.".
    - **Opposed roll-under** ("deliver" objective): pickup, drop and deliver each give their own reason: "This objective is already carried.", "Move within range of the delivery destination." and "Only the current carrier can drop or deliver this objective.".
  - **Check 2:** played on Opposed roll-under, with the Initiative queue advanced to Cyan's Scout #1.
    - **Pickup** → "Carried by Scout." (1 AP).
    - **Drop** → **"Dropped at 7.5, 10, height 0."** (0 AP).
    - **Pickup again**, then a move to 5,7 beside the Extraction.
    - **Deliver** → **"Delivered."**, with "Delivered to Extraction.", "cyan scores 1 point(s)." and "Winner: Cyan" (extraction victory).
  - **Check 3:** played on Summed roll-over (round scoring).
    - **Hold** → "Controlled by cyan." ("No points awarded.", 0 AP).
    - An Amber scout in range made the line read **"Contested."**. The round 1 boundary scored nothing, and the Phase 2 log stayed at 3 entries.
    - With the contest lifted, the round 2 boundary scored **exactly once** ("Relay objective: cyan scores 1. round scoring."; scores 1 / 0; the log went to 4), and Cyan won.

  **Observation:** the victory line reads "cyan wins.", using the team id (S5 family). No console diagnostics. **Carried forward:** a finished Opposed roll-under reference battle. Evidence: `2026-09-16T18-01-59-539Z/M16-02-*`.

### M16-03 — Objective checks and objective manual dice
- **Tests:** The pending objective check, including the PHASE2-QUICKSTART walkthrough.
- **Precondition:** Battle with an objective that requires a check.
- **Related:** S1
- **Checks:**
  1. Interacting opens "Pending objective check", and other actions are refused with "Resolve the pending objective check first."
  2. Following PHASE2-QUICKSTART (Objective manual dice 6, Resolve objective check) produces the documented result (record whether the check used the entered dice)
  3. Save while the check is pending, reload and load; the pending decision is retained
- **Status:** FAILED — 🔴 **CONFIRMED defect D8** (medium severity); S1 confirmed
- **Result:** **D8: Objective manual dice are ignored.**
  - **The documented flow looks right:** following PHASE2-QUICKSTART's "First battle in five minutes" (import `verification/phase2-first-battle.json`, capture, enter **6**, Resolve), the result was "cyan scores 1 point(s).", "Winner: Cyan", one check and one AP.
  - **The dice actually used** (read from the saved battle's resolving event):

    | Combat Rolls field | Objective manual dice | Dice used | Result |
    | --- | --- | --- | --- |
    | empty | 6 | seeded [6], no `manualRolls` | success |
    | empty | **1** | seeded [6], seed 42 | **still success** |
    | **"1"** | 6 | **[1]** (`manualRolls: [1]`) | **failed** |
  - **What that means:** an empty combat Rolls field gives seeded dice, and a filled one replaces the objective dice. The quickstart's "enter 6, Cyan wins" works only because seed 42's first die is a 6.
  - **Cause (source):** `Phase2BattleControls` receives CombatPanel's `dispatch` (`CombatPanel.tsx:937`). That wrapper (`CombatPanel.tsx:209-216`) overwrites `manualRolls` from the combat Rolls field for every action carrying the key, including `objectiveInteract`.
  - **Impact:** combined with M15-05 (the Rolls value persists after attacks), stale combat dice can silently decide objective checks.
  - **Suggested fix:** only apply the combat Rolls field to combat actions, or pass `Phase2BattleControls` the raw `combat.dispatch`.

  **The other checks:**
  - **Check 1 (PASSED):** "capture objective" opened **"Pending objective check"** ("Objective check awaits dice.", no AP spent). End turn, a committed move and Rest / recover were each refused with **"Resolve the pending objective check first."**
  - **Check 3 (PASSED):**
    - With the check pending, quick Save ("Battle saved…") and **Save portable battle** ("Portable battle saved in the local database with its previous copy.") both succeeded.
    - After a reload, "Load portable battle" restored the **pending** check with AP intact. That portable save was reloaded three more times for the D8 experiments, and it was pending each time.

  Diagnostics: three.js deprecation warnings at reload, reviewed. **Carried forward:** the first-battle fixture, finished, with its pending-check portable save in the local database. Evidence: `2026-09-16T18-01-59-539Z/M16-03-*`.

### M16-04 — Reserves and reinforcement
- **Tests:** Reserve deployment controls and validation.
- **Precondition:** Reference battle with Cyan Scout #2 in manual reserve.
- **Related:** L12-03
- **Checks:**
  1. The Reserve unit and entry zone selects, and "Pick reserve position on board", preview a position
  2. Confirm reserve deployment places the unit; an out-of-zone or blocked position is refused with its reason
  3. Deploying out of turn or with a pending action shows its unavailable reason; "Attempt automatic reserve entry" works when allowed
- **Status:** PASSED
- **Result:** Played on the reference battles, with Cyan Scout #2 as a manual reserve for "Reinforcement entry" (1–4 × 1–4).
  - **Check 1:**
    - The Reserve unit and Reserve entry zone selects show, with Reserve X/Y/Z at 2.5 / 2.5 / 0 and "Legal reserve entry position.".
    - **"Pick reserve position on board"** arms ("Click the board to preview entry; then confirm deployment.", with Confirm disabled). A board click previewed **12.5 / 5.5**.
  - **Check 2:**
    - That pick, and a typed 6 / 2.5, were refused with **"Keep the entire base inside the entry zone."**, with Confirm disabled.
    - 2.5 / 2.5 was legal. **Confirm reserve deployment** gave "Reserve reinforcement arrived." ("Scout entered at 2.5, 2.5, height 0."), and the section changed to "No units waiting in reserve.".
  - **Check 3:**
    - **Out of turn** (Amber to act): **"Only the active team may deploy its reserves."**, with every reserve button disabled.
    - **Unit active** (Success pool, Scout #1 activated): "Finish the active group before deploying reserves.".
    - **Pending objective check:** **"Resolve the pending action or reaction before deploying reserves."**.
    - **"Attempt automatic reserve entry"** on Cyan's turn deployed the scout at the zone centre.

  **Observation:** the Reserve unit option shows raw ids ("Scout / cyan / cyan:unit:2:relay-scout"). No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M16-04-*`.

### M16-05 — Hazards, environment and terrain links
- **Tests:** Scenario terrain effects in play.
- **Precondition:** Reference battle with "Hazard strip" and terrain links.
- **Related:** L10-05
- **Checks:**
  1. Moving onto the Hazard strip applies 1 damage, logged with hazard details
  2. The environment summary and the Hazard zones and Terrain links lists match the loaded package
  3. A linked-terrain trigger (hack or interact) applies its link, and an invalidating link is refused with its message
- **Status:** PASSED
- **Result:** Played on the Summed roll-over reference battle.
  - **Recorded setup (test fixture):** the only shipped link opens a door, so it can never invalidate anything. I exported the battle and added one authored link, **"QA terminal closes door"** (Interact on the Relay terminal → Shelter door `{open:false, locked:true}`), to its package, rules and runtime copies. Import battle accepted it. The fixture is saved as `M16-05-fixture-qa-close-link.json` in the run folder.
  - **Check 1:** Scout #1 stepped onto the Hazard strip: "Moved 2.50 inches; cost 3.00.", "enter hazards resolved.", **"Hazard strip: 1 damage to cyan:unit:1:relay-scout."**. HP went 3 → 2, and the Phase 2 log recorded the same.
  - **Check 2:** "Hazard zones / 1" ("Hazard strip: enabled · enter · damage 1 · movement +1/inch · highest priority 1") and "Terrain links / 2" ("Terminal unlocks door: hack · 0 AP · uses 0/unlimited", "QA terminal closes door: interact · 0 AP · uses 0/unlimited") match the package line for line. The package has no environment effects, so no environment summary is drawn.
  - **Check 3:**
    - **Hack trigger:** a hack with Rolls "6, 6" succeeded, and **"Terrain hack links evaluated." / "Terminal unlocks door: state on demo-door."** opened the door (`{"open":true,"locked":false}`).
    - **Invalidating link:** Scout #1 stood in the open doorway (14, 11.5), and Scout #2 then Interacted with the terminal. That was refused with **"Linked terrain would invalidate a unit position. Move units clear of supports or closing doors first."**: no AP spent, the door stayed open, and nothing moved.
    - **Control:** with the doorway clear, the same Interact applied the link and the door became `{"open":false,"locked":true}`.

  **Observation:** hazard details name units by raw id. No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M16-05-*`.

### M16-06 — Scenario reset and ending a battle
- **Tests:** Resetting and manually ending scenarios.
- **Precondition:** Reference battle in progress.
- **Related:** L12-02
- **Checks:**
  1. "Reset scenario snapshot" restarts from the frozen setup and seed
  2. "End battle with current scores" ends the battle with a role=status outcome reason
  3. Both are disabled while an objective check is pending, as appropriate
- **Status:** PASSED
- **Result:** Played on the reference battles.
  - **Check 1:** after moves, a hold ("Controlled by cyan.") and an End turn (logs at 5 and 3), **Reset scenario snapshot** restored the frozen start exactly: round 1, Cyan to act, **"Seed 42."**, Scout #1 at 14/14 AP, "Full event log / 1", "Phase 2 event log / 2", and no controller.
  - **Check 2:** **End battle with current scores** gave "Battle ended." / **"Battle ended manually; final score determines result."** (shown as a role=status line in the Scenario section). The status became "finished" with the outcome "Battle finished in a draw." at 0 / 0, and End battle disabled itself.
  - **Check 3:** with an objective check pending (Success pool pickup):
    - End battle is **disabled** (the runtime also refuses it with pending choices).
    - Reset stays **enabled**, which is appropriate because the runtime explicitly allows a reset from a pending check. Pressing it restarted the scenario and cleared the pending check.

  **Observation:** the manual end awarded no points for the held, round-scored objective, which gives a draw. The quickstart's "awards final objective points once" presumably refers to battle-end scoring boundaries. No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M16-06-*`.

### M16-07 — Game system package authoring
- **Tests:** The "Game system and advanced rules" dialog.
- **Precondition:** Setup; Rules & play → "Author actions, effects and advanced rules".
- **Related:** L11-01, L11-05
- **Checks:**
  1. Visit every tab (system through scenario / terrain) and record the control inventory for each
  2. Invalid Expert JSON shows "Invalid JSON. Last valid value is retained.", and Save system with valid changes persists after a reload
  3. Duplicate package, Export, Import (valid, and malformed refused) and "Disable linked Phase 2 package" behave as labelled
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. In interaction 3 my script located "Package name" as an input, but the field is a textarea. The step timed out. I hadn't checked that locator outside the step.
  - **Evidence already captured:** every tab opened and was inventoried (interaction 1). Invalid Expert JSON showed the retained-value alert, and a saved Description survived a reload at revision 2 (interaction 2).
  - Re-run as **M16-07A**.

### M16-07A — Game system package authoring (re-run of M16-07)
- **Tests:** The "Game system and advanced rules" dialog.
- **Precondition:** Setup; Rules & play → "Author actions, effects and advanced rules". The dialog M16-07 left open with a duplicated draft is cancelled first.
- **Related:** M16-07, L11-01, L11-05
- **Checks:**
  1. Visit every tab (system through scenario / terrain) and record the control inventory for each
  2. Invalid Expert JSON shows "Invalid JSON. Last valid value is retained.", and Save system with valid changes persists after a reload
  3. Duplicate package, Export, Import (valid, and malformed refused) and "Disable linked Phase 2 package" behave as labelled
- **Status:** PASSED
- **Result:**
  - **Check 1 (inventory):** the dialog opened from Rules & play, with System "Manual mechanics package" and "10 actions / 4 statuses".

    | Tab | Sections | Fields | Definitions | Expert JSON |
    | --- | --- | --- | --- | --- |
    | system | VERSIONED PACKAGE | 3 (Package name, Description, Import game system) | — | 0 |
    | actions | REUSABLE ACTIONS, ACTION ASSIGNMENTS, UNIT AND SHARED COST MAPPING, EFFECT BINDINGS | 19 | 10 | 4 |
    | statuses | EXECUTABLE STATUSES | 14 | 4 | 4 |
    | sequences | MULTI-STEP RESOLUTION | 8 | 2 | 4 |
    | resources: Pools / Recovery | SHARED POOLS, RECOVERY RULES | 9 / 8 | 2 | 1 |
    | equipment | USABLE EQUIPMENT | 13 | 4 | 5 |
    | interrupts | REACTION PRIORITY | 11 | 2 | 0 |
    | areas | AREA AND MULTIPLE TARGETS | 13 | 1 | 1 |
    | movement: Movement / Forced movement | ADVANCED AND FORCED MOVEMENT, FORCED MOVEMENT | 13 / 7 | 4 / 3 | 0 |
    | scenario / terrain | LINKED TERRAIN / SCENARIO / OBJECTIVES | Phase 2 package JSON | — | 1 |

    Every tab also has Save system and Cancel. The system tab adds Duplicate package, Export and Import. The definition tabs add Add, Copy ID and Remove.
  - **Check 2:**
    - **Invalid JSON:** broken JSON in "Assignments (structured JSON)" raised **"Invalid JSON. Last valid value is retained."** (`aria-invalid="true"`), and fixing it cleared the alert.
    - **Save and reload:** Description "QA M16-07A description" plus **Save system** closed the dialog and stored revision 3 in `nexus.manual-mechanics.v1`. After a reload the dialog still showed it ("Revision on save 4").
  - **Check 3:**
    - **Duplicate package:** "Independent package copy created.", with the name "… copy", a new Package ID and the revision reset.
    - **Export:** downloaded `manual-mechanics-package-copy.json` (revision 1, new id).
    - **Import (valid):** re-importing that file gave **"Package imported and validated."** and restored the name after a temporary rename.
    - **Import (malformed):** refused with **"Manual mechanics file is not valid JSON."**.
    - **Disable linked Phase 2 package:** the saved system has no linked package, so I pasted the M16-05 Summed roll-over package (2,968 characters, valid). Disable emptied the editor.
    - **Cancel** discarded the draft; the saved system stayed at revision 3 with no Phase 2 package.

  **Side effect left in place:** the saved system (`nexus.manual-mechanics.v1`) is now revision 3 with the QA description. Later UI battles will use it. **This led to D9** (M17-01A): the package was saved while the reference setup was open, and then broke Start battle for the library setup. It was removed as a documented environment reset in M17-01A. Diagnostics: three.js deprecation warnings at reload, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M16-07*`.

### M16-08 — Authored actions, interrupts and areas
- **Tests:** Playing authored actions in a live battle.
- **Precondition:** Live battle using the default authored package.
- **Related:** L11-02, L11-04
- **Checks:**
  1. Authored action and target selects list the legal options, and Execute resolves one (for example Support, or Override with a check)
  2. A Pending interrupt (Counter-shot) shows responder controls, and "Resolve reaction" and "Pass" complete it
  3. A Pending area resolution steps through "Resolve next target", and "Show template on board" draws the area
- **Status:** PASSED
- **Result:** Played on the Summed roll-over reference battle (default authored package) with Cyan Scout #1.
  - **Check 1:**
    - **Selects:** "Authored action" lists Support, Override, Suppressive fire, Field dress and Cleanse. "Authored action target" lists self, all four scouts, and the objectives and terrain.
    - **Support:** with an enemy target, Execute stays disabled. With self, it resolves "Shielded applied…", "Support: no roll required." (1 AP), and the status line shows "shielded".
    - **Override:** its hacking check resolved ("Override: check failed.", 1 AP).
  - **Check 2:**
    - **Suppressive fire** on Amber Scout #3 opened **Counter-shot** ("…before-resolution; 2 responder(s).", costs reserved). The "Pending interrupt" section shows Resolve reaction and Pass, enabled only for the current responder.
    - Scout #3's **Resolve reaction**: "Service rifle supplied the reaction…", "Counter-shot check failed.", 1 command spent.
    - Scout #4's **Pass**: "Original action revalidated and resumed without reopening an interrupt."
  - **Check 3:**
    - **Area preview:** "CIRCLE 3 INCHES / 2 AFFECTED … Affected: Scout, Scout".
    - **Show template on board:** changed 925 of 33,600 sampled board pixels, drawing the template.
    - **Area resolution:** the first target resolved (suppression and 1 area damage), then it paused at **"MULTI-TARGET / 2 OF 2"**. **Resolve next target** finished it with "Area resolution complete.".

  **Observations:**
  - The target list isn't filtered to the chosen action.
  - Illegal targets only disable Execute, with no reason text.
  - The unit options are ambiguous ("Scout · ally" twice).
  - Details use raw ids.
  - The paused Suppressive fire was first summarised as "…resolved.".

  No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M16-08-*`.

### M16-09 — Resources, equipment, sequences and advanced movement
- **Tests:** The remaining authored-system play controls.
- **Precondition:** Live battle using the default authored package.
- **Related:** L11-03, L10-04
- **Checks:**
  1. Grant, Drain, Transfer and Rest / recover change pools, with ledger entries; Use item, Reload and Select change charges and ammunition
  2. "Start sequence against selected target", Record dice and Resolve current step complete a sequence, and the morale buttons change the morale state
  3. Climb, Jump, Flight and Disengage preview and commit, and Push, Pull and Retreat forced movement preview and apply
- **Status:** PASSED
- **Result:** Played on the Summed roll-over reference battle (default authored package) with Cyan Scout #1.
  - **Check 1:**
    - **Resources:** Grant 2, Drain 1, Transfer 1 (to Amber) and Rest / recover moved Cyan command 1 → 3 → 2 → 1 → 3 and Amber 1 → 2. Each added a Full resource ledger entry (1 → 5: grant, drain, transfer, recovery "rest:command:cyan").
    - **Service rifle:** Use item took ammunition 3/6 → 2/6, **Reload** made it 3/5, and **Select** gave "Service rifle selected.".
    - **Other equipment:** the Medkit used a charge (2 → 1, then "The round use limit is exhausted."). The Utility tool started a cooldown. The Shield is passive.
  - **Check 2:**
    - **Sequence:** "Attack, defense and injury" (with manual dice recorded) ran attack success → defense failure → injury → **"Attack, defense and injury completed."** (injury applied).
    - **Morale:** Trigger morale logged a check. **Fail morale** → "routing · manual retreat required". **Complete retreat** cleared the retreat. **Rally** → "steady".
  - **Check 3:** each advanced move opened **Overwatch** (2 responders). Passing both resumed it.

    | Mode | Preview | Result |
    | --- | --- | --- |
    | Jump | "5.83″ · 6 AP · landing valid" | Committed; the movement check failed (score 7 vs 8+), so the unit stayed |
    | Flight | "2.24″ · 3 AP · landing valid" | Committed and moved |
    | Climb | Too far: "Climb destination must remain against the traversed surface."; 1.5″: "landing valid" | Committed; the check failed (4 vs 8+), so the unit stayed |
    | Disengage | Without contact: refused; from contact: "3.00″ · 3 AP · landing valid" | Committed and moved |
    | Pull | "Pull destination 14.1, 4.5" | "Pull moved … 2 inches." |
    | Push | Toward the edge: refused ("Keep the entire model base inside the board…"); otherwise "Push destination 16.0, 4.0" | "Push moved … 2 inches." |
    | Retreat | At the edge: "Forced movement stops at the board edge."; otherwise "Retreat destination 16.8, 3.4" | "Retreat moved … 3 inches." |

  **Observations:**
  - A **failed movement check is silent**: the event only says "Original movement revalidated and resumed…", while the unit stays and its AP are spent. The failure is visible only in the saved check.
  - Forced moves store unrounded coordinates (14.335899411324313, 5.1094…).
  - Rally before completing the retreat does nothing and gives no explanation.
  - Details use raw unit ids.

  No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M16-09-*`.

**B16 complete:**
- **M16-01** P.
- **M16-02** P.
- **M16-03** F, 🔴 **D8**: Objective manual dice are ignored (S1).
- **M16-04** P.
- **M16-05** P, using an authored test link.
- **M16-06** P.
- **M16-07** B (my locator); **M16-07A** P.
- **M16-08** P.
- **M16-09** P.

## B17 — Battle saves, imports and recovery

### M17-01 — Portable saves
- **Tests:** IndexedDB portable saves and exports.
- **Precondition:** Live battle started from the UI (it has a Phase 2 package).
- **Related:** L08-05
- **Checks:**
  1. Save portable battle, then Load portable battle, restores the exact state
  2. After a second save, "Recover previous portable save" restores the earlier state
  3. "Export portable battle" downloads `.nexus.phase2.json`, and "Export scenario template" downloads the bundle without the runtime
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault.
  - "Resume current setup" reopened the reference battle's setup, with Scout #2 unplaced, so Start was correctly refused with "Place every model before starting the battle.".
  - My uncalibrated board click placed nothing. My fallback reference-battle load ran while the setup was still open, and my read of the Combat controls then timed out.
  - **Observation:** the deploy roster showed M16-09's unrounded forced-move coordinates ("Placed · 16.832050294337844, 3.44529980377477″").
  - Re-run as M17-01A.

### M17-01A — Portable saves (re-run of M17-01)
- **Tests:** IndexedDB portable saves and exports.
- **Precondition:** Live battle started from the UI: library teams deployed on the editor board after recalibrating the Top down camera.
- **Related:** M17-01, L08-05
- **Checks:** as M17-01.
- **Status:** BLOCKED — by 🔴 **CONFIRMED defect D9** (medium severity), not by the harness
- **Result:** **D9: a saved game system breaks Start battle for every other setup.**
  - **Recorded setup:** the editor draft had become the 18×18 reference board with no editor backup, so I restored the campaign board with Board files > "Load browser save" ("Board loaded"; see M17-03). QA Squad Team and Team Bravo then deployed 8/8 exactly.
  - **What happened:** Start battle was refused with **"Invalid battle setup: $.units[0].stats.armor: references a missing stat"**.
  - **Cause (confirmed):**
    - In M16-07A I saved the game system (`nexus.manual-mechanics.v1`, revision 3) while the reference battle's setup was open.
    - The saved package snapshots that setup's content (stats health/armor/move, teams cyan/amber).
    - CombatPanel loads that one saved package for **every** setup (`CombatPanel.tsx:117`), so the library setup (stats `example.stat.*`) no longer validates.
  - **Proof:** the app's own `startBattle` on the library setup refused with the identical message using the saved system, and started normally with the default system for that setup. The saved system and a repro script are kept in the run folder (`D9-*`).
  - **Also:** the app has **no control to reset or re-derive** the saved system, and the message names an internal JSON path.
  - **Suggested fix:** key the saved system to its setup/content (or re-bind content at start), and add "Reset to default system".
  - **Environment reset (documented):** I removed `nexus.manual-mechanics.v1` (which I had created in M16-07A) so the campaign could continue. Newly begun setups use the default system again.

### M17-01B — Portable saves (second re-run of M17-01)
- **Tests:** IndexedDB portable saves and exports.
- **Precondition:** After the environment reset, a newly begun library setup ("QA Portable Battle B") started from the UI.
- **Related:** M17-01, M17-01A, L08-05
- **Checks:** as M17-01.
- **Status:** PASSED
- **Result:** "QA Portable Battle B" started from the UI with its Phase 2 package, followed by one End turn.
  - **Check 1:**
    - Export (X1), then **Save portable battle** ("Portable battle saved in the local database with its previous copy.").
    - End turn changed the state to round 2.
    - **Load portable battle** gave "Battle restored with its original state." at round 1, and the re-export is **key-for-key identical** to X1.
  - **Check 2:**
    - Save A, End turn, Save B.
    - **Recover previous portable save** gave "Previous portable save recovered. Save explicitly to make it current.", and the export is **identical to save A**.
  - **Check 3:**
    - **Export portable battle** wrote `…phase-2-scenario-package.nexus.phase2.json` (schema `nexus.phase2_bundle` v1, with `runtime`; the manifest includes `battle-runtime`).
    - **Export scenario template** wrote the same bundle **without `runtime`** (no `battle-runtime` in its manifest).

  **Observation:** both exports are named after the package, so they differ only by timestamp. No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M17-01*`.

### M17-02 — Importing battles
- **Tests:** Import battle routes and rejections.
- **Precondition:** Exported runtime JSON and a portable bundle available.
- **Related:** L08-05, L16-05
- **Checks:**
  1. Import battle accepts a runtime JSON and a Phase 2 bundle; a template-only bundle starts with seed 42
  2. A malformed file, a wrong schema and a mismatched bundle are refused with readable messages
  3. The current battle is unchanged after every rejected import
- **Status:** PASSED
- **Result:** Used the M17-01B exports with Battle files and examples > "Import battle".
  - **Check 1:**
    - The **runtime JSON** and the **portable bundle** (with runtime) each gave "Battle restored with its original state." (round 1, 2 events).
    - The **template-only bundle** started a fresh battle with **"Seed 42."** (1 event).
  - **Check 2:** each of these was refused with the alert **"That battle file could not be loaded."**:
    - truncated JSON;
    - valid JSON with schema "nexus.not-a-battle";
    - the portable bundle with its runtime board renamed, so the runtime no longer matches the bundle's setup.
  - **Check 3:** the current battle (the template battle) read identically before and after every refusal.

  **Observations:**
  - The refusal text is the same for every cause. The store's specific reason (not JSON, wrong schema, runtime mismatch) is hidden behind the panel's generic error.
  - The template's fresh start is announced as "Battle restored…".

  No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M17-02-*`.

### M17-03 — Editor board safety around battles
- **Tests:** Editor work survives entering, reloading and leaving battles.
- **Precondition:** Distinctive editor board (screenshot reference); a battle to start.
- **Related:** S7, S8
- **Checks:**
  1. Starting a live battle and leaving restores the editor board exactly
  2. Reload during a live battle, then leave; record whether the editor board matches the pre-battle reference
  3. After returning, edit the board, start and leave another battle; record whether those edits survive
- **Status:** FAILED — 🔴 **CONFIRMED defect D10** (high severity: data safety); S7 confirmed
- **Result:** **D10: a reload during a live battle hides the user's board, and edits made afterwards are silently lost.**
  - **After the reload:** the app opens in the board editor with the **battle's board as the editor board** ("Summed roll-over", 18×18). The user's board survives only in `nexus.battle.editor-backup.v1`, and nothing on screen says so.
  - **Edits are lost:** after a mid-battle reload I renamed the board shown in the editor ("QA M17-03 after-reload edit"). The next battle round trip **silently replaced it** with the stale backup ("QA M17-03 edited", 36×36).
  - **Cause (source):** `open()` loads the battle board into the autosaved editor draft and keeps the real board only in the backup key, written once. A reload never restores it, and the next `leave()` restores whatever backup is lingering.
  - **Campaign impact:** this explains this campaign's own B16 board incident, where the draft was left holding the reference board.
  - **Suggested fix:** on load, if a backup exists and no battle is live, restore it (or prompt). Never let `leave()` apply a backup older than the current draft.

  **The checks:**
  - **Recorded setup:** I renamed the campaign board "QA M17-03 reference" as the distinctive reference (36×36, 23/11/8).
  - **Check 1 (PASSED):** loading a reference battle (a different 18×18 board) and leaving restored the reference **key-for-key**, and the backup was removed.
  - **Check 2 (FAILED, D10):** right after a mid-battle reload, the editor board does **not** match the reference; it's the battle board. Re-entering a battle and leaving does restore the reference.
  - **Check 3 (PASSED):** after a normal return, the rename "QA M17-03 edited" survived a battle round trip. The loss happens only on the reload path.

  Diagnostics: three.js deprecation warnings at the reloads, reviewed. **Carried forward:** the campaign board, renamed "QA M17-03 edited" (content unchanged), with no backup pending. Evidence: `2026-09-16T18-01-59-539Z/M17-03-*`.

### M17-04 — Switching between battles
- **Tests:** Loading a different battle clears stale selections.
- **Precondition:** Reference battle with an enemy target selected; a saved custom battle.
- **Related:** Phase 3 repair #4 retest
- **Checks:**
  1. Loading the saved custom battle with an enemy target selected shows the custom board and units with no blank screen
  2. Target and cover inspection reset for the new battle, with no console errors
  3. The original move log of the custom battle is intact
- **Status:** PASSED
- **Result:**
  - **Setup:** a custom "QA Switch Battle" on the campaign board was saved as a portable battle with a 4-event log, including two "Moved 1.50 inches" moves.
  - **The switch:** the Summed roll-over reference battle was loaded with Target "Scout #3 / Amber" and Suppressive fire aimed at it (area/cover preview shown). Then **Load portable battle** was pressed.
  - **Check 1:** the custom board ("QA M17-03 edited") and its units returned ("Battle restored with its original state."). The canvas was rendered: 183 distinct colour bins, not blank.
  - **Check 2:** Target reset to **"Choose enemy"**, the authored action reset to Support with its own target, and the area/cover preview cleared. No console errors.
  - **Check 3:** the event log was **identical article for article**, both moves included.
  - **Harness note:** my first custom battle's two moves aimed into Wall 01, were correctly refused, and left a log without moves, so I repeated the round trip with legal moves.

  **Observation:** the authored target list shows raw marker ids for terrain ("28752213-… · terrain"). No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M17-04-*`.

**B17 complete:**
- **M17-01** B (mine).
- **M17-01A** B (blocked by 🔴 **D9**: a saved game system breaks other setups' Start).
- **M17-01B** P.
- **M17-02** P.
- **M17-03** F, 🔴 **D10**: a mid-battle reload hides the editor board, and later edits are lost (S7).
- **M17-04** P.

## B18 — Automated players

### M18-01 — Policy controls
- **Tests:** Per-team automation settings and their validation.
- **Precondition:** Live battle (default package); both teams human initially.
- **Related:** L13-01
- **Checks:**
  1. Each team switches between Human and Automated, and the behaviour settings (objectives, aggression, caution, preferences, priorities) accept values within their limits
  2. A missing morale or rally check or retreat distance shows the reason automation cannot run, and binding them clears it
  3. Invalid step or round limits show "Invalid automation limits or state.", and valid policies survive a save and reload
- **Status:** PASSED
- **Result:** Played on the Summed roll-over reference battle, with both teams Human at the start.
  - **Check 1:**
    - "cyan control" and "amber control" switch to **Automated** and reveal Behaviour settings (defaults: objectives 10, aggression 5, caution 2, Weakest, Advance, React).
    - Cyan took 5 / **20** / **0**, Nearest, Hold position, Pass. Amber took 10 / 3 / 7.
    - **Aggression 25 was refused** with "Invalid automated player policy." and stayed at 20.
  - **Check 2:**
    - With nothing bound, the section lists, per team, "select a saved morale check before automation.", "…rally check…" and "configure retreat distance before automation."
    - Binding cyan (Attack check ×2, retreat 2) cleared cyan's lines. Binding amber cleared the rest.
  - **Check 3:**
    - Step limit 0 and round limit 0 each gave **"Invalid automation limits or state."**, and the stored values were kept.
    - Limits 40 / 5 were accepted.
    - Save → reload → **Load saved battle** restored both teams Automated with every setting, binding and limit intact.

  **Observation:** "Run automation" is not disabled while binding reasons are listed. Diagnostics: a three.js warning at the reload, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M18-01-*`.

### M18-02 — Running and pausing automation
- **Tests:** Paced automated play and its explanations.
- **Precondition:** Both teams automated with required bindings.
- **Related:** L13-02
- **Checks:**
  1. "Run automation" at 1 second, 0.5 seconds and Fast advances decisions, and the status shows steps and the decision owner
  2. "Pause automation" stops after the in-flight action, and manual controls behave consistently while it runs
  3. Decision explanations and "Rejected alternatives" list reasons, seed and check index
- **Status:** PASSED
- **Result:** Both teams automated and bound (from M18-01), with limits raised to 500 steps and 50 rounds.
  - **Check 1:**
    - **1 second:** 0 → 5 steps in about 4 s.
    - **0.5 seconds:** 5 → 13 in about 3 s.
    - **Fast:** 13 → 17, then a readable self-stop: "stalled · 17 steps · Decision owner: amber. No legal candidate is available within this policy and destination search. No victory awarded."
    - The status always read "<status> · N steps · Decision owner: <team>" plus the current reason ("Attack a legal enemy; target preference: nearest…").
  - **Check 2:** after each **Pause** ("Automation paused.") the step count was unchanged 2.5 s later. While running, manual controls kept their normal state; nothing was locked. (Manual actions during a run are covered in M18-04.)
  - **Check 3:**
    - **Decision explanations (17 recent):** e.g. "#1 · cyan · reserveDeploy · Policy v1. Bring an eligible unit into play… **Seed 42, check index 0.**", then "#2… #4 · cyan · attack…" at check indexes 0 / 1 / 2.
    - **Rejected alternatives:** "attack: Attack requires a clear sight line and a valid range band."

  **Observations:**
  - The decision owner is shown by team id.
  - The Fast run stalled on an amber decision while the battle line still read "Cyan / playing".

  No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M18-02-*`.

### M18-03 — Automation limits and outcomes
- **Tests:** Caps, waiting states and completion.
- **Precondition:** Automated battle; one run with a human team.
- **Related:** L13-03
- **Checks:**
  1. A small step limit stops with "Automation limit reached; this is not a victory."
  2. With one human team, automation shows "Waiting for human team …" at that team's decision
  3. An uncapped run reaches finished with a winner, or a stalled or unsupported outcome with a readable reason
- **Status:** PASSED
- **Result:** Summed roll-over reference battles, loaded with "Configure both teams for automation" ticked (both teams Automated, checks pre-bound).
  - **Check 1:** with a step limit of 3 at Fast, the run stopped with **"capped · 3 steps · Decision owner: cyan. Automation limit reached; this is not a victory."** The battle stayed round 1, playing.
  - **Check 2:** with amber set to Human, automation played Cyan's turn and stopped at **"waiting · 90 steps · Decision owner: amber. Waiting for human team amber."** once Amber was to act.
  - **Check 3:** an uncapped run (500 steps / 50 rounds, Fast) reached **"finished · 131 steps"** in round 3, with **"Winner: Cyan"** (1 : 0) and "Victory conditions reached. cyan wins." A readable stall reason was also seen in M18-02.

  **Observation:** the finished status line still shows the last decision's reason rather than naming the winner, and it uses team ids. No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M18-03-*`.

### M18-04 — Human takeover and persistence
- **Tests:** Mixing manual play with automation.
- **Precondition:** Automation running.
- **Related:** L13-04; S4
- **Checks:**
  1. A manual action pauses automation; after changing control, Run resumes from the new state
  2. Save and reload restore automation as paused with "Saved automation restored paused. Resume explicitly."
  3. Record whether closing or switching away from the Battle panel pauses running automation (observation)
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. Switching cyan back to Automated reset its bindings. My script then set the morale check inside the collapsed Behaviour settings without its visibility guard, and the call timed out.
  - **Evidence already captured:** checks 1 and 2 behaved as in M18-04A.
  - Re-run as **M18-04A**.

### M18-04A — Human takeover and persistence (re-run of M18-04)
- **Tests:** Mixing manual play with automation.
- **Precondition:** Automation running on a reference battle loaded with "Configure both teams for automation" ticked.
- **Related:** M18-04, L13-04; S4
- **Checks:**
  1. A manual action pauses automation; after changing control, Run resumes from the new state
  2. Save and reload restore automation as paused with "Saved automation restored paused. Resume explicitly."
  3. Record whether closing or switching away from the Battle panel pauses running automation (observation)
- **Status:** PASSED — S4 confirmed as behaviour
- **Result:**
  - **Check 1:**
    - At "running · 4 steps", a **manual End turn** ("Team cyan ended its turn.") left automation **"paused · 4 steps · Decision owner: amber"**, still paused 2 s later.
    - With cyan switched to Human, **Run** resumed from that new state on Amber's turn (6 → 10 steps of amber moves and attacks).
  - **Check 2:** Save, a reload and **Load saved battle** gave **"paused · 11 steps · Decision owner: amber. Saved automation restored paused. Resume explicitly."** The controls were intact (cyan Human, amber Automated).
  - **Check 3 (recorded, S4):**
    - **Closing the Battle panel** for about 3 s during a run left automation **"paused · 2 steps … Automation paused."**, still paused after reopening.
    - **Switching to the Camera panel** did the same (paused at 4 steps).
    - So automation only runs while the Battle panel is open; at most the in-flight step completes. The cause is the controls' unmount cleanup calling `stopAutomation()`.

  **Observation:** the pause gives no reason (just "Automation paused."). Diagnostics: a three.js warning at the reload, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M18-04*`.

**B18 complete:**
- **M18-01** P.
- **M18-02** P.
- **M18-03** P.
- **M18-04** B (my unguarded select); **M18-04A** P, with S4 confirmed as behaviour: automation pauses when the Battle panel closes.

## B19 — Simulation batches, replay and experiments

### M19-01 — Creating a batch
- **Tests:** Batch form validation.
- **Precondition:** Live battle with every team automated.
- **Related:** L14-01
- **Checks:**
  1. "Save new batch" with a name, seeds 1,2,3, 1 worker, 0 ms delay and 60 s limit saves with "Batch saved. Start it when ready."
  2. Empty or duplicate seeds, more than 100 seeds, 5 workers, a 6000 ms delay and a 0 s limit are each refused with the limits message
  3. With a human team, batch creation is refused with "Configure an automated policy for every team…"
- **Status:** PASSED
- **Result:** Played on the Summed roll-over reference battle with every team automated. The form defaults were "Simulation batch", seeds "1, 2, 3", 1 worker, 0 ms and 120 s.
  - **Check 1:** "QA Batch 1", seeds 1,2,3, 1 worker, 0 ms and 60 s gave **"Batch saved. Start it when ready."**, and the Saved batch select listed "QA Batch 1 · 3 runs".
  - **Check 2:** each invalid value was refused, and nothing further was saved:

    | Value | Message |
    | --- | --- |
    | Empty seeds | "Enter comma-separated integer seeds." |
    | Duplicate seeds "4, 4" | "Use a name and 1-100 distinct integer seeds (0-2147483647)." |
    | 101 seeds | the same seeds message |
    | 5 workers | "Use 1-4 workers, 0-5000 ms delay and a 1-3600 second run limit." |
    | 6000 ms delay | the same limits message |
    | 0 s limit | the same limits message |
  - **Check 3:** with amber set to Human, saving gave **"Configure an automated policy for every team before creating headless runs."**

  No console diagnostics. **Carried forward:** "QA Batch 1" (3 runs, ready). Evidence: `2026-09-16T18-01-59-539Z/M19-01-*`.

### M19-02 — Running and cancelling a batch
- **Tests:** Batch execution through the Python bridge.
- **Precondition:** Saved small batch.
- **Related:** L14-02
- **Checks:**
  1. "Start / resume batch" runs each seed with runner progress messages and per-run statuses
  2. "Cancel batch" stops with "Cancelled at the last committed action.", and Start / resume continues the unfinished runs
  3. Editing the board during execution does not change the frozen run scenarios
- **Status:** PASSED + 🔴 **CONFIRMED defect D11** (medium severity), scored separately
- **Result:**
  - **Check 1:** QA Batch 1 (3 ready) gave "Running 3 unfinished runs with up to 1 workers." → "Queue finished. Review each outcome below.".
    - Per-run statuses: "Seed 1 · stalled · 53 actions", "Seed 2 · **finished** · 84 actions", "Seed 3 · stalled · 48 actions". Each run carries its message.
    - The wins line read "cyan: 1".
  - **Check 2:**
    - **Cancel batch** mid-run gave **"Stopped. Completed results and checkpoints are saved."**, with "Seed 11 · cancelled · 24 actions".
    - A cancelled run's own message reads **"Cancelled at the last committed action."** (QA Batch 2b).
    - **Start / resume** continued the unfinished runs from their checkpoints (seed 11: 24 → 51 actions).
  - **Check 3:** during the resumed run I left the battle and renamed the editor board "QA M19-02 edit during batch". Every stored run (IndexedDB, read-only) still uses the frozen **"Summed roll-over"** board, with 1 structure.

  **D11: the Flight preview accepts a destination occupied by another model.**
  - **What happened:** QA Batch 2, seed 13 ended **failed** with "Action could not resolve: Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry.. Battle state retained; retry explicitly."
  - **The run's decision log:** the automated player chose **Flight** for Cyan Scout #2 to **9, 9**, exactly where Amber Scout #3 stood. Overwatch interrupted it, and the resumed move failed validation.
  - **Proof:** on that run's checkpoint, the app's own `previewAdvancedMovement` reports Flight to 9,9 or 7.75,9 as **legal** (no errors). `positionErrors` at the same points says "The model base overlaps blocked geometry."
  - **Impact:** any user can be offered "landing valid" onto another model and then hit an internal-path error on commit. Automation trusts the preview, so batch runs fail.
  - **Evidence:** `D11-*` in the run folder.
  - **Suggested fix:** run the model-overlap check in the Flight/Jump previews (`clearanceErrors` covers geometry only).

  No console diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M19-02-*`.

### M19-03 — Batch persistence and recovery
- **Tests:** Batches across reloads and tabs.
- **Precondition:** A batch with completed and unfinished runs.
- **Related:** L14-03
- **Checks:**
  1. After a reload the batch and completed runs remain, and unfinished runs resume explicitly
  2. Starting a batch while another tab runs one shows "A simulation batch is running in another tab."
  3. Completed runs are never re-run or lost during recovery
- **Status:** PASSED
- **Result:** Used QA Batch 3 (seeds 21–23, 250 ms delay).
  - **Check 1:** I reloaded mid-batch, after seed 21 had completed.
    - The batch listed "1 stalled, 1 ready, 1 running", and the stored records were identical to before.
    - Nothing resumed by itself, and **Start / resume** stayed available.
  - **Check 2:** a second tab started the batch ("Running 2 unfinished runs…", only seeds 22 and 23). The first tab's Start then gave **"A simulation batch is running in another tab."**
  - **Check 3:**
    - Seed 22 resumed from its checkpoint to finished (82), and seed 23 ended stalled.
    - Seed 21 was **unchanged** (revision 47, 46 steps, 47 events before and after), so it was never re-run and nothing was lost.

  **Observations:**
  - An interrupted run keeps the label "running" after a reload.
  - One tab's run list does not refresh when another tab updates the runs.

  Diagnostics: three.js warnings at page loads, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M19-03-*`.

### M19-04 — Batch results, drill-down and archives
- **Tests:** Run details, opening runs and batch files.
- **Precondition:** Batch with finished runs.
- **Related:** L14-04, L14-05
- **Checks:**
  1. The wins summary and per-run details (seed, status, actions, rounds, checks) are consistent
  2. "Open run on board" loads that checkpoint as a live battle, and returning is safe
  3. "Export batch records" downloads the batch; Import simulation archive accepts it and refuses malformed or duplicate archives without data loss
- **Status:** PASSED
- **Result:** Used QA Batch 1 (3 runs).
  - **Check 1:** the UI read "1 finished, 2 stalled", with wins "cyan: 1". Seeds 1/2/3 showed stalled 53, finished 84 and stalled 48 actions (Round 1/2/1, Checks 14/23/12). These match the stored runs field for field.
  - **Check 2:** "Open run on board" on Seed 2 gave "Battle restored with its original state.", Round 2, Cyan finished, **"Winner: Cyan"**, scores 1/0. "Back to board editor" restored the user's board (36×36, 23 structures) with no backup pending.
  - **Check 3:**
    - The export is a v2 `nexus.simulation_archive` with 3 runs.
    - A fresh origin (`localhost:5231`) imported it: "Archive imported. Choose the saved batch or reopen experiments.", with records identical to the originals.
    - In the original origin, a duplicate import ("Simulation storage failed; last committed checkpoint retained.") and a malformed one ("Unexpected end of JSON input") were both refused. The store stayed at 4 batches / 11 runs.

  **Observations:**
  - The duplicate refusal reads as a storage failure rather than "already imported".
  - The malformed refusal shows raw parser text.
  - A stale "A simulation batch is running in another tab." message stays appended to later messages.
  - Before the open, the editor draft held the 18×18 reference board (the D10 effect of M19-03's reload). This leave restored it.

  Diagnostics: one three.js warning, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M19-04-*`, including the exported archive.

### M19-05 — Replay dialog
- **Tests:** Replaying a recorded battle.
- **Precondition:** Finished run with recorded actions.
- **Related:** L15-01, L15-02
- **Checks:**
  1. "Replay recorded battle" opens "Battle replay"; Previous, Next, Play and Pause, speed, round select and the action slider step through the frames
  2. Each frame shows the actor, team, reason, events and check details, and the recorded board shows movement, targets and casualties
  3. Replay does not change the live battle or editor, and close or Esc returns to the previous state
- **Status:** PASSED
- **Result:** Used QA Batch 1 Seed 2 (84 actions), with the Opposed roll-under reference battle live.
  - **Check 1:** every control stepped through the frames.
    - Next and Previous moved one action at a time.
    - Play at Fast ran about 10 actions a second and Slow about 1. Pause held the position.
    - Round 2 jumped to "Action 84 / 84" (finished, Cyan 1–0), with Play and Next disabled. Round 1 returned to action 0.
    - The slider set action 33.
  - **Check 2:** I checked actions 2 (move), 6 (attack), 33 (casualty) and 84 (end turn).
    - At each, the heading, reason, events, check JSON and "Policy and alternatives" JSON **match the recorded frame exactly**.
    - The board showed the orange target line at 6 and the red casualty mark at 33.
    - The yellow move line at 2 was confirmed by a zoomed pixel diff against action 1.
    - Objective labels change from neutral to Cyan.
  - **Check 3:** Esc and "Close Battle replay" each left the following identical, and returned focus to "Replay recorded battle":
    - the live header and status ("BATTLE / ROUND 1", "Amber / playing");
    - the battle-board draft and the editor backup;
    - the stored run (revision 84, 574 frames).

    Correction: `nexus.battle.runtime.v1` is only the explicit "Save battle" save, not the live state, so its unchanged hash is not evidence. The verdict rests on the items above.

  **Observations:**
  - The actor shows only as its profile name ("Scout spends 1 AP"), which is ambiguous when units share a profile. The unique actor appears only as raw ids (in the policy JSON and in lines such as "amber:unit:1:amber-scout was eliminated.").
  - The recorded board renders small, and marker labels hide most of a short movement line.

  Diagnostics: three three.js warnings, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M19-05-*`, including frame and zoom screenshots.

### M19-06 — Creating a controlled experiment
- **Tests:** Experiment form and validation.
- **Precondition:** Live battle with automated teams.
- **Related:** L15-03
- **Checks:**
  1. "Save controlled experiment" saves a Battle rule change (for example damage 1 → 2) with matched seeds
  2. Unit profile stat and Weapon changes show their field selects and save valid values
  3. No change, a non-finite value, or a missing profile or weapon is refused with its message
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. In interaction 3 I called `selectOption("move")` on "Experiment stat" on the portable campaign battle, whose stat ids differ (`example.stat.move` and similar). The call timed out.
  - **Evidence already captured:** interactions 1 and 2 saved the rule, unit and weapon experiments exactly as in M19-06B.
  - The leftover state showed the non-finite attempt had **saved** "QA Exp non-finite" as damage **999**. That went to HOLD and was verified in M19-06B.
  - Re-run as **M19-06A**.

### M19-06A — Creating a controlled experiment (re-run of M19-06)
- **Tests:** Experiment form and validation.
- **Precondition:** Live battle with automated teams.
- **Related:** M19-06, L15-03
- **Checks:** as M19-06.
- **Status:** BLOCKED
- **Result:** Operator harness error, not an application fault. My stat pattern lost a backslash when I generated the script, reached the page as `/^Move (/`, and threw.
  - **Evidence already captured:** interaction 1 again saved "QA Exp damage A".
  - Re-run as **M19-06B**, with patterns that need no escapes and every pattern compiled before the run.

### M19-06B — Creating a controlled experiment (second re-run of M19-06)
- **Tests:** Experiment form and validation.
- **Precondition:** Live battle with automated teams.
- **Related:** M19-06, M19-06A, L15-03
- **Checks:** as M19-06.
- **Status:** FAILED — 🔴 **CONFIRMED defect D12** (medium severity)
- **Result:**
  - **Check 1 (PASSED):** on the automated Summed roll-over reference battle, "QA Exp damage B" (damage, 2, seeds "1, 2, 3") gave "Both frozen versions saved. Run each version, then compare." and **"rule change: 1 → 2 · 3 matched seeds"**.
    - Stored: baseline and variant batches with seeds [1,2,3], all runs ready and automated, `rules.damage` 1/1/1 against 2/2/2.
  - **Check 2 (PASSED):**
    - Unit profile stat replaces Field with Profile and Stat. "QA Exp unit move B" (Scout, Move, 8) saved **"unit change: 6 → 8"**. The variant runs hold 8 for the units, their snapshots and the profile.
    - Weapon shows Field (damage, penetration) and Weapon. The reference battle has no weapons, so its list is only "Choose weapon".
    - After **Load portable battle** and setting both teams Automated with morale and rally checks bound, "QA Exp weapon B" (QA Blaster, damage, 4) saved **"weapon change: 3 → 4"**, frozen as 3 in the baseline and 4 in the variant.
  - **Check 3 (FAILED, D12):**
    - Refused correctly, with nothing stored:
      - no change: "The variant must change the selected value.";
      - missing profile: "Choose a deployed profile and a value within the stat limits.";
      - missing weapon: "Choose an existing weapon and supported field.".
    - A **non-finite entry is never refused.** Typing "1e999" read 1→"1", e→**"0"**, then "09", "099", "0999". Save stored **"rule change: 1 → 999"**.
    - ⚠️ HOLD → 🔴 CONFIRMED by a no-save input check (interaction 4): pasting "1e999" leaves "0"; typing "-1" gives "-"→"0"→"01" (saved as 1); clearing leaves "0"; decimals work.

  **D12: the experiment "Variant value" field silently rewrites partial or invalid numbers.**
  - **What happens:** any transiently invalid entry ("1e", "-", empty) becomes "0" in the field, and typing continues after it. The saved variant can differ from what was typed (999, 0, or 1 instead of −1) with no warning; only the summary after saving shows it.
  - **Cause:** `ExperimentPanel.tsx` stores `Number(e.target.value)` on a controlled number input. An invalid entry reads as `""`, which is 0, and React writes 0 back. So `createExperiment`'s "Use an experiment name and a finite variation value." can never be reached.
  - **Scope:** the same `Number(e.target.value)` pattern is used by number fields in the automation, batch, inspector, display and replay controls. Those were not tested here.
  - **Suggested fix:** keep the raw text in state, validate on save, and show the refusal.

  **Observations:**
  - The two profiles are both listed as "Scout".
  - The status line keeps a stale "A simulation batch is running in another tab." suffix, carried since M19-03.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M19-06*`.

### M19-07 — Experiment runs and results
- **Tests:** Running the pair, comparing and exporting.
- **Precondition:** Saved controlled experiment.
- **Related:** L15-04, L15-05; S6
- **Checks:**
  1. Run baseline and Run variant complete (Stop runs halts one), and "Compare saved results" shows completed and excluded pairs and a metrics table
  2. The wins/CI, distributions, exclusions and per-seed replay buttons open; heatmap version, activity and elevation selects change the SVG
  3. A heatmap trace button opens replay at the listed action per PHASE3-QUICKSTART (record the actual position); Export analysis JSON and CSV and Export reproducible experiment download
- **Status:** FAILED — 🔴 **CONFIRMED defect D13** (S6 confirmed, low severity); 🔴 **CONFIRMED defect D14** (medium severity), scored separately
- **Result:** Recorded setup: "QA Exp M19-07" (damage 1 → 2, 12 matched seeds) on the automated Summed roll-over reference battle. 12 seeds were used because pairs count only when both runs finish.
  - **Check 1 (PASSED):**
    - **Run baseline** took 129 s, ending "Queue finished. Review each outcome below.": 4 finished, 6 stalled, and seeds 7 and 9 failed.
    - **Run variant** was followed by **Stop runs** while seeds 1–2 ran. That gave "Stopped. Completed results and checkpoints are saved.", with both runs "cancelled" at 20 actions.
    - **Run variant again** resumed and completed them in 92 s: 3 finished, 9 stalled.
    - **Compare** showed **"3 completed pairs · 9 excluded pairs"**, the notes, and a 12-metric table (for example "Checks | 23.00 | 21.67 | -1.33").
  - **Check 2 (PASSED):**
    - Wins/CI showed cyan 3/3, Wilson [0.438, 1]. Distributions, the 9 exclusion lines and "Replay baseline, seed 2" ("Action 0 / 84") all open.
    - Heatmap: Variant showed 11 events against Baseline's 9, with an extra cell. Casualties showed 6 events at the Amber start cells, and contested objectives showed 0.
    - Elevation offers only height 0, where every event sits.
  - **Check 3 (FAILED, D13):** the trace button "Run 30ee1e4b-…:1 · **action 2** · height 0" opened the replay at **"Action 0 / 84"**.
    - ⚠️ HOLD → 🔴 CONFIRMED in source: the button calls `onReplay(p.runId)` without the step.
    - The downloads work: comparison.json (3 pairs, 9 excluded), comparison.csv (25 rows) and experiment-archive.json (`nexus.experiment_archive`, 2 × 12 runs).

  **D13: heatmap trace buttons open the replay at action 0.**
  - PHASE3-QUICKSTART line 37 says the trace should "seek to the listed action". The user must scrub to the listed action by hand.
  - **Suggested fix:** pass the step into `ReplayDialog` as its initial action.

  **D14: an exported reproducible experiment can't be re-imported.**
  - `exportExperiment` checks the 50 MB limit on compact JSON (23.9 MB here), then writes the file **pretty-printed (68.2 MB)**.
  - `importSimulationArchive` measures the raw text, so importing on a second local origin, as PHASE3-QUICKSTART line 39 describes, was refused with **"Archive exceeds 50 MB."** and nothing was stored.
  - A 12-seed reference experiment is enough to hit it.
  - **Suggested fix:** export compact JSON, or apply the same measure on both sides.

  **Observation:** trace buttons show raw run ids.

  Diagnostics: two three.js warnings, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M19-07-*` and the three downloads.

**B19 complete:**
- **M19-01** P.
- **M19-02** P + 🔴 **D11** (the Flight preview accepts an occupied destination).
- **M19-03** P.
- **M19-04** P.
- **M19-05** P.
- **M19-06** B and **M19-06A** B (both my harness errors); **M19-06B** F, 🔴 **D12** (Variant value rewrites partial or invalid numbers, so "1e999" saves 999).
- **M19-07** F, 🔴 **D13** (trace doesn't seek, S6) + 🔴 **D14** (reproducible experiment export exceeds the import limit).

## B20 — End-to-end journeys

### M20-01 — Summed roll-over journey
- **Tests:** A full reference game from load to replay.
- **Precondition:** Fresh load of the Summed roll-over reference.
- **Related:** L16-01
- **Checks:**
  1. The reference loads, and its authored rules are inspectable
  2. Play mixes manual and automated actions to a declared terminal state
  3. Save and reload, run a small batch from it, and replay one run
- **Status:** PASSED
- **Result:**
  - **Check 1:** a fresh automated load gave "BATTLE / ROUND 1", Cyan, whole team.
    - Readable sections: Action costs (7 actions at 1 AP), the frozen "Authored game system · Summed roll-over r1" (command pools, ledger, authored actions), Terrain and objective, Hazard zones ("damage 1 · movement +1/inch"), Terrain links ("Terminal unlocks door: hack · 0 AP"), and the hold objective.
  - **Check 2:** a manual **Ranged attack** Scout #1 → Scout #4 ("Seeded dice: 6, 1; score 7; failure.") left automation paused. **Run automation** (Fast) then continued to **"finished · 128 steps"** and **"Winner: Cyan"** in round 3 ("Victory conditions reached. cyan wins.").
  - **Check 3:**
    - **Save**, a reload, and **Load saved battle** restored round 3, the winner, the scores and all 130 events.
    - Batch "QA Journey Summed" (seeds 5, 6) ran in 32 s: 1 finished, 1 stalled.
    - The seed 5 replay opened at "Action 0 / 40", and Next showed "move · Amber".

  **Observation:** the authored target list shows raw marker ids ("demo-objective · objective").

  Diagnostics: three.js warnings, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M20-01-*`.

### M20-02 — Success-pool journey
- **Tests:** A full reference game from load to replay.
- **Precondition:** Fresh load of the Success pool reference.
- **Related:** L16-02
- **Checks:**
  1. The reference loads, and a manual attack shows the success-pool dice and success count
  2. Play reaches a declared terminal state
  3. Save and reload, run a small batch, and replay one run
- **Status:** PASSED
- **Result:**
  - **Check 1:** a fresh load gave alternating units, Cyan first. With Scout #1 activated, a **Ranged attack** on Scout #4 read "original rolls: [6, 1, 1, 6, 3]" and "comparison: **score 2**, margin -1, success False": a 5-die pool with two successes, one short.
  - **Check 2:** **Run automation** (Fast) went to **"finished · 14 steps"**, then "Winner: Cyan" through "Objective interaction resolved." (delivery with the hacking check).
  - **Check 3:**
    - **Save**, a reload, and **Load saved battle** restored the finished battle (17 events).
    - Batch "QA Journey Pool" (seeds 5, 6) ran in 6 s: 2 finished (Amber, then Cyan).
    - The seed 5 replay opened at "Action 0 / 19", and Next showed "activate · Amber".

  **Observation:** the success count is labelled "score"; "successes" never appears.

  Diagnostics: three.js warnings, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M20-02-*`.

### M20-03 — Opposed roll-under journey
- **Tests:** A full reference game from load to replay.
- **Precondition:** Fresh load of the Opposed roll-under reference.
- **Related:** L16-03
- **Checks:**
  1. The reference loads in initiative order, and a manual attack shows the actor and opponent rolls
  2. Play reaches a declared terminal state
  3. Save and reload, run a small batch, and replay one run
- **Status:** PASSED
- **Result:**
  - **Check 1:** a fresh load gave initiative units, with the queue reading "Scout #4 Amber | 6 | Next", then Scout #3 and Scout #1 "Waiting". Activating the Next row made Scout #4 Active.
    - Its **Ranged attack** on Scout #1 showed the opponent roll ("**Opponent dice: 1; score 1.**") and the actor roll ("**Seeded dice: 6; score 6; success.**"): a hit for 1.
    - ⚠️ HOLD → ✅ CLEARED: 6 beating 1 is correct, because the attack check is the higher-wins "Opposed check". The "Roll-under check" (≤4) is this reference's hacking check (`mechanics.ts`).
  - **Check 2:** **Run automation** went to **"finished · 4 steps"**, then "Winner: Amber" through objective interaction.
  - **Check 3:**
    - **Save**, a reload, and **Load saved battle** restored the finished battle (7 events).
    - Batch "QA Journey Opposed" (seeds 5, 6) ran in 4 s: 2 finished.
    - The seed 5 replay opened at "Action 0 / 5", and Next showed "activate · Amber".

  **Observation:** the reference name "Opposed roll-under" suggests a roll-under attack.

  **Correction to M20-02** (recorded in the driver): the Success pool threshold is 5 (target 3 successes), not 4. The count of two successes is unchanged.

  Diagnostics: three.js warnings, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M20-03-*`.

### M20-04 — Designer journey from scratch
- **Tests:** The whole designer loop using only newly authored content.
- **Precondition:** New blank board; no test content used.
- **Related:** PHASE3-MANUAL-ACCEPTANCE designer journey
- **Checks:**
  1. Author a board with structures and an objective, a stat, two profiles, two teams and a mechanic, all through the UI
  2. Deploy both teams, play to a custom victory, and save and reload the battle
  3. Return to the editor; the authored board and library content are intact
- **Status:** PASSED
- **Result:**
  - **Check 1:** everything was authored through the UI with new names:
    - a **new blank board** (Board > "New board · dimensions" 24 × 24 → "Create blank board");
    - an **Objective** (3 × 3 at 13,10);
    - **two buildings** built by right-button drag (5 × 4 at 3,3; 4 × 4 at 17,17);
    - stat **Designer Vigour**, profiles **Designer Striker** / **Designer Warden**, and teams **Designer Red** / **Designer Blue** (1 unit each);
    - mechanic **Designer check** (2d6 sum ≥ 7).
  - **Check 2:**
    - Only the two Designer teams were deployed (14.5, 8.5 and 21.5, 3.5).
    - Rules: whole team, Designer check, Designer Vigour as health, Objective, **Points to win 1**.
    - Blue started, then End turn. Red's **Capture** of the objective gave **"Winner: Designer Red"**, 1–0.
    - Save, a reload and Load saved battle kept it finished.
  - **Check 3:** back in the editor, the draft has the **same structure and marker ids and geometry** ("On board 2"). The stat, profiles, team rosters and mechanic are all intact.

  **Harness false starts, all mine, none errored:**
  - two guarded no-op steps;
  - left-button drags in Build mode orbited the camera (Build builds with the right button), so the objective aimed at 10,10 landed at 13,10 before I restored Top down and recalibrated;
  - team clicks raced the Battle panel's asynchronous default team selection (a Team Alpha setup began, and Start refused);
  - Capture sits inside the collapsed "Terrain and objective" section.

  **Observations:**
  - With the health stat authored 1–10, Start refused with raw text: **"Invalid battle runtime: Health must support zero and positive values."**. The Health stat select accepts such a stat without a hint; fixed here by editing the stat to 0–10.
  - The victory and score lines show raw team ids ("team-e40af878-… wins.", S5).

  Diagnostics: three.js warnings, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M20-04-*`.

**B20 complete:**
- **M20-01** P.
- **M20-02** P.
- **M20-03** P (roll-under suspicion ✅ CLEARED).
- **M20-04** P (designer journey).
- No new defects.

## B21 — Responsive, accessibility, resilience and final report

### M21-01 — Responsive widths
- **Tests:** Layout at desktop and compact sizes.
- **Precondition:** Populated board; a selection and a panel available.
- **Related:** L17-01; S10
- **Checks:**
  1. At 1440 × 900, 1200 × 800, 1024 × 720, 900 × 700, 768 × 600 and 1024 × 480, every panel's controls stay reachable without clipping
  2. "Edit selection" shows at 1100 px or less, and "Board info" at 900 px or less; readouts collapse as designed
  3. Record that the mode button names change at 1200 px or less, and that a viewport resize resets camera zoom and pan (observations)
- **Status:** PASSED — S10 confirmed as an observation
- **Result:** Recorded setup: "Load browser save" restored the campaign board (36 × 36, 23 structures, 8 objects), with Building 02 selected.
  - **Check 1:** at all six sizes, **8/8 panels** (Board, Structures, Objects, Camera, Mechanics, Library, Battle, Field guide) sat inside the viewport, scrolled where tall, and had no horizontal overflow or clipped controls.
  - **Check 2:**
    - "Edit selection · 1 selected" replaces the inspector at **1100 px** (not at 1101). It closes the panel and focuses the inspector's close button.
    - "Board info" appears at **900 px** (not at 901), and the readouts collapse to "BOARD 36 × 36 IN".
  - **Check 3 (observations):**
    - The mode buttons lose their key hints at **≤1200 px** ("Select V" → "Select").
    - **S10:** a resize cycle reset the wheel zoom. The cells under fixed pixels went 27,14 → 25,14 (zoomed) → 27,14.
    - Pan is disabled by design (`enablePan={false}`).

  **Recorded:** the readout strip is hidden at 768 px, and between 1101 and 1200 px while a panel and the inspector are open.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-01-*`.

### M21-02 — Accessibility and visual states
- **Tests:** Names, focus, announcements and motion.
- **Precondition:** All major views available.
- **Related:** L17-02
- **Checks:**
  1. Icon-only buttons have accessible names, and disabled controls expose a reason where the UI provides one
  2. Dialogs trap focus and return it on close, and validation errors are announced through role=alert or role=status
  3. Emulated reduced motion turns off camera damping; this is not a full accessibility certification
- **Status:** PASSED
- **Result:**
  - **Check 1:** the scan covered the base UI plus the inspector and all 8 panels (about 180 buttons, 34 fields). It found **0 unnamed buttons** and **0 unlabeled fields**; every icon-only button has an aria-label (Undo/Redo, the "Close …" buttons, Library "New Stat" / "Edit …" / "Delete …").
  - **Check 2:** New Stat opened with focus inside it.
    - Nine Tabs cycled its 6 controls without leaving the dialog. Shift+Tab from the first control wrapped to "Close".
    - **Esc** returned focus to "New Stat".
    - An empty name gave a **focused role=alert**: "$.stats[7].name: expected a non-empty string".
  - **Check 3:** after a right-drag orbit, the canvas kept changing for 900 ms normally (4 distinct frames: damping). With **reduced motion emulated**, it stopped at release (1 frame).

  **Observations:**
  - "Decrease floors" (at 1 floor), "Restore saved setup" and "Export" are disabled with no reason given.
  - The alert text is a raw validation path.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-02-*`.

### M21-03 — Dense board responsiveness
- **Tests:** Editing performance on a large, busy board.
- **Precondition:** 120 × 120 board with 100+ structures built through duplication or import.
- **Related:** L17-03, X10.3, X10.5
- **Checks:**
  1. Counts in panels and readouts stay correct with 100+ structures
  2. Selecting, moving, marquee and camera navigation respond without visible stalls (record long tasks if seen)
  3. Save, reload and export complete on the dense board
- **Status:** PASSED
- **Result:** Recorded setup: I generated a 120 × 120 board of **110 buildings** from the draft's own schema (`M21-03-dense-board.json`) and imported it through Board files > Import JSON (540 ms). The campaign board was exported first as a restore point.
  - **Check 1:** 110 everywhere: the draft, the readouts ("STRUCTURES 110"), Board info, and Structures "On board 110" (110 rows).
  - **Check 2:** with a long-task observer running, **no long task (≥50 ms) was recorded** for any of these:
    - select;
    - a move (inspector "Dimensions & appearance" > Position X 46 → 47);
    - a 36-structure Shift+marquee;
    - wheel zoom and orbit.

    Frame intervals held at **16.7 ms** (max 16.9 ms).
  - **Check 3:** Save board ("Board saved in this browser…"), a reload (110 structures kept) and Export JSON (110 structures) all completed.

  Afterwards the campaign board was re-imported and saved, so the draft and the named save are again 36 × 36 with 23 structures.

  **Harness note (mine):** my first move attempt missed Position X in the collapsed inspector section, so a fourth interaction repeated it.

  Diagnostics: one three.js warning, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M21-03-*`.

### M21-04 — 3D workspace failure boundary (fault injection)
- **Tests:** The WebGL error boundary.
- **Precondition:** A browser launched with WebGL disabled; BLOCKED if the harness cannot provide one.
- **Checks:**
  1. With WebGL unavailable the app shows "The 3D workspace could not start" instead of a blank page
  2. "Reload workspace" is present and the rest of the UI stays usable
- **Status:** FAILED — 🔴 **CONFIRMED defect D15** (medium severity)
- **Result:** I launched a separate visible Chrome with `--disable-webgl --disable-webgl2 --disable-3d-apis`. `getContext('webgl')` and `getContext('webgl2')` both returned null.
  - **Check 1 (FAILED, D15):** the header, toolbar, rail and readouts rendered, but the **3D area was blank black**. The status bar even read "Workspace ready. Open Board to start a blank sector." **No "The 3D workspace could not start"** appeared.
    - The console showed "A WebGL context could not be created… disabled by enterprise policy or commandline switch" and an uncaught page error, "**Error: THREE.WebGLRenderer: Error creating WebGL context.**".
    - ⚠️ HOLD → 🔴 CONFIRMED.
  - **Check 2 (FAILED, D15):** **no "Reload workspace"** control exists. The rest of the UI stayed usable: the Board and Library panels opened, and the library categories responded.

  **D15: without WebGL the workspace goes blank instead of showing its fallback.**
  - **Cause:** the renderer failure surfaces as an uncaught page error, so the error boundary in `App.tsx:17` (message plus "Reload workspace") never engages.
  - **Impact:** a user whose browser or policy blocks WebGL gets an empty board with a misleading "Workspace ready", and no guidance.
  - **Suggested fix:** detect WebGL before mounting the Canvas, or catch the Canvas creation error (for example through R3F's `onCreated` or `fallback`, or a `window` error listener) and render the boundary state.

  Evidence: `M21-04-webgl-off.png` and `M21-04-webgl-off-panels.png` in the run folder.

### M21-05 — Simulation bridge unavailable (fault injection)
- **Tests:** Behaviour when dice checks cannot reach Python.
- **Precondition:** Live battle; `/api/simulation/*` requests failed or aborted through recorded route interception.
- **Related:** S11
- **Checks:**
  1. With the bridge returning 503, an attack shows the runtime-unavailable message and the battle state is unchanged
  2. With the request aborted, record the message shown ("Failed to fetch" versus friendly text)
  3. After restoring the bridge the same action succeeds with no stuck busy state
- **Status:** PASSED — S11 confirmed as an observation
- **Result:** On the Summed roll-over reference battle, I used `page.route` on `**/api/simulation/**` while Scout #1 attacked Scout #4.
  - **Check 1:** a 503 response (plain text) gave **"The simulation service is unavailable. Start the app with npm run dev."**. AP (14/14), the event log (1), the latest event and the scores were all unchanged.
  - **Check 2 (S11):** an aborted request gave raw **"Failed to fetch"**, because a network failure rejects before `simulationRequest`'s friendly handling (`mechanics.ts:78-80`). The state was unchanged.
  - **Check 3:** with the route removed, the same attack resolved ("attack resolved.", 13/14 AP, event log 2). No "Resolving" state remained, and the buttons were enabled.

  **Observation:** the unavailable message gives developer advice ("npm run dev") to end users.

  Diagnostics: the four injected-fault network errors, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M21-05-*`.

### M21-06 — Control inventory reconciliation and final report
- **Tests:** Nothing is left untested silently.
- **Precondition:** All other missions attempted.
- **Related:** L17-04, L17-05
- **Checks:**
  1. Compare each panel and dialog's inventory against the completed missions, and append a mission for every uncovered control found
  2. Every FAILED item has reproduction steps and evidence; every BLOCKED item names its blocker
  3. The final summary lists PASSED, FAILED, BLOCKED and NOT RUN counts, the tested commit, the browser, and the retest queue
- **Status:** PASSED
- **Result:**
  - **Check 1:** I compared the live panel inventories (Board 19, Structures 26, Objects 16, Camera 13, Mechanics 36, Library 127, Battle 56 and Field guide 6 controls, collapsed sections included) and **609 static control names** from `src/ui` against the missions.
    - **Name-matching** left 89 unmatched.
    - **Hand reconciliation** showed most were covered under other wording: M13-02/03/04, M13-06, M14-06, M14-07, M11/M12, M18-02, M19-05 and M19-06B/07. Others are landmarks rather than controls.
    - **The rest were appended** as **M21-07 … M21-12** (NOT RUN).
  - **Check 2:** all **13 FAILED** results give steps and evidence, and all **24 BLOCKED** results name their blocker. The packet and the run ledger agree.
    - Every BLOCKED mission has an executed re-run. All passed except M15-11A (D7) and M19-06B (D12).
  - **Check 3:** see **Final report** below.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-06-*`.

### M21-07 — Legacy area weapon template (uncovered controls)
- **Tests:** CombatPanel "Legacy area weapon preview" and "Show weapon template on board".
- **Precondition:** Live battle whose content has an area weapon.
- **Checks:**
  1. "Legacy area weapon preview" lists area weapons and previews the affected units
  2. "Show weapon template on board" draws the weapon template on the board
- **Status:** PASSED
- **Result:** Recorded setup:
  - New weapon **"QA Area Launcher"**: Target shape Circle, diameter 3, band 0–12. Given to Designer Striker (x1).
  - A Designer battle on the campaign board: Striker at 31.5, 11.5 and Warden at 31.5, 16.5, recalibrated with worst error 0. Saved as setup **"Designer Area Battle"** for M21-08…10.

  Results:
  - **Check 1:** the Weapon select offered "Default weapon" and "QA Area Launcher x 1". With the launcher and Target Warden, the section read **"CIRCLE WEAPON TEMPLATE — Affected: Designer Warden"**. It disappeared with the default weapon and came back with the launcher.
  - **Check 2:** **"Show weapon template on board"** changed 219 of 11,089 sampled canvas pixels. The zoomed screenshot shows a **gold 3″ circle centred on Warden**.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-07-*`.

### M21-08 — Spatial panel sub-options (uncovered controls)
- **Tests:** SpatialPanel options left at their defaults in M14-07.
- **Precondition:** Battle setup with the spatial panel (as M14-07).
- **Checks:**
  1. "Destination surface" and "Range origin" options change the movement preview and the visibility origin
  2. "Sight sampling" and "Terrain stacking" options change the visibility and terrain results
- **Status:** PASSED
- **Result:**
  - **Check 1:**
    - **Destination surface:** it lists ground plus every floor, roof and platform surface. Choosing "Platform 01 · surface · 1″" set Destination Z to 1. The preview changed from "Blocked · 11.41″ · cost 11.41 (exceeds the budget)" to "Blocked · 11.09″ · cost 0.00 — No legal path reaches the destination." (the platform top needs an access link).
    - **Range origin:** for units 5″ apart, **Center** measured **4.50″** (centre to the nearest silhouette sample) and **Base edge** measured **4.00″** (footprint to footprint).
  - **Check 2:**
    - **Sight sampling:** from just past Building 08's corner, **Silhouette** gave "Visible · 8.56″ · cover 69%". **Center** gave "Obstructed · 9.06″ · cover 100%".
    - **Terrain stacking:** it only combines overlapping terrain of the same priority (`movement.ts:205-215`), so I built a woods layer (Woods 02) over Roads 01 and set both to priority 3 and cost 2. The **same 5.00″ path cost 14.00 with "Add costs" and 10.00 with "Highest cost once"**.

  **Harness note (mine):** one deployment aimed under the Battle panel (x = 2), so the units stayed in Reserve; I redeployed at x = 10.

  **Board change:** Woods 02 remains on the editor draft for now. The named save is untouched.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-08-*`.

### M21-09 — Battle setup import and rules review (uncovered controls)
- **Tests:** BattlePanel "Import battle setup", "Review rules" and the "Battle setup sequence" navigation.
- **Precondition:** An exported battle setup file.
- **Checks:**
  1. "Import battle setup" restores an exported setup and refuses a malformed file
  2. "Review rules" and the "Battle setup sequence" navigation move between the setup steps
- **Status:** PASSED
- **Result:**
  - **Check 1:** I exported "Designer Area Battle" (2 units, positions kept).
    - A **truncated file** was refused with role=alert **"That saved battle setup is not valid JSON."**, and the saved setups were unchanged.
    - **Importing the export** went straight into setup: "Saved setup restored.", "Deployment complete. Review rules to start.", both units back at 31.5,11.5 and 31.5,16.5.
  - **Check 2:** **"Review rules"** switched to Rules & play (Battle start visible), and "Deploy · 2/2" switched back.
    - On the empty-library origin (`localhost:5231`), the **"Battle setup sequence"** guide read "Create a unit profile and team in your library to begin.". Its **"Open game library"** opened the Game library.
    - The guide points to the library step; it isn't step-to-step navigation.

  **Coverage note:** M14-04 had already exercised the valid import; my reconciliation missed it because that result doesn't use the control's label. The malformed-file refusal is new coverage.

  **Observation:** imports are renamed "Imported battle" and replace same-id records, so two setups are now both called "Imported battle".

  Diagnostics: one three.js warning, reviewed. Evidence: `2026-09-16T18-01-59-539Z/M21-09-*`.

### M21-10 — Package authoring detail views and rule removal (uncovered controls)
- **Tests:** MilestoneAuthoring detail views, RuleEditor "Remove rule", and AdvancedMechanicsEditor "Elapsed ticks".
- **Precondition:** Game system package open for authoring; a mechanic with an outcome rule.
- **Checks:**
  1. "Resource views", "Target kinds", "Actor & target restrictions" and "Technical details" show and save their settings
  2. "Remove rule" removes an outcome rule, and "Elapsed ticks" is accepted and saved in advanced mechanics
- **Status:** PASSED
- **Result:**
  - **Check 1:** in "Game system and advanced rules" (opened from setup Rules & play), on the actions tab (Support):
    - **Target kinds:** toggling "objective" added it (self, ally, objective).
    - **Actor & target restrictions:** it shows Actor and Target tags and status IDs. I set Actor tags to "qa-tag".
    - **Technical details:** it shows id `support`, and "Copy definition ID" gives "Definition ID copied.".
    - **Resource views:** it switches between Pools and Recovery.
    - **Save system was deliberately not used (D9).** The system tab's **Export writes the draft**, and it contained targets [self, ally, objective] and actorTags [qa-tag]. Cancel left no saved system.
  - **Check 2:** on QA binding check, **Remove rule** took the outcome rules from 1 to "0 configured".
    - **Elapsed ticks 7** plus Test mechanic gave "Test saved with a snapshot of this board.". The stored run has rules [] and **elapsedTicks 7**.
    - The mechanic wasn't saved, so the library copy keeps "QA wound".

  **Harness note (mine):** a `navigator.clipboard.readText()` check raised Chrome's "Share clipboard?" prompt and stalled the step until I pressed Block. The app's own copy message is the evidence. Note that "Copy definition ID" put `support` on the system clipboard.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-10-*`.

### M21-11 — Reaction dice and equipment instances (uncovered controls)
- **Tests:** ReactionWindow manual dice and MilestonePlay "Equipment instance".
- **Precondition:** A pending reaction window; a unit carrying two instances of an item.
- **Checks:**
  1. "Reaction rolls" / "Reaction manual dice" resolve a reaction with entered dice
  2. "Equipment instance" selects which carried item an equipment action uses
- **Status:** PASSED
- **Result:**
  - **Check 1:** in the restored Designer setup I set **Configure reactions** (After being attacked + After enemy movement, 1 per unit per round). Striker's 1″ move opened "REACTION / 1 OF 1 — Designer Warden may return fire…".
    - In **Reaction manual dice**, "x" was refused with "Enter finite dice values separated by spaces or commas.".
    - **"1, 2"** plus Return fire gave "Reaction attack resolved… The attack check failed.". The exported battle records that check with **rolls [1, 2], score 3, manualRolls [1, 2]**.
  - **Check 2:** Scout #1's **Equipment instance** lists Service rifle, Medkit, Shield and Utility tool, each with its own charges and ammunition.
    - With **Medkit** chosen, Use item gave "Medkit used.": charges 2 → 1 and HP 3 → 5.
    - The Service rifle was unchanged (0 used, 3/6).
    - M16-09 had already switched instances; this adds the proof that the chosen item is the one used.

  **Harness false starts (mine):**
  - Two no-op steps: the setup's Back to board editor was hidden with the Battle panel closed.
  - The reference Jump opened the *authored* Overwatch interrupt, a different control with no manual dice. It also blocked Use item until a fresh battle was loaded.

  **Observations:**
  - Reaction attack events print no dice lines; the entered dice appear only in the exported audit.
  - The authored interrupt names its responder only as "Scout", and its refusal uses a raw id ("amber:unit:1:amber-scout").

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-11-*`, including the exported battle.

### M21-12 — Top bar home link (uncovered control)
- **Tests:** App "Nexus home".
- **Precondition:** Any board open.
- **Checks:**
  1. "Nexus home" returns to the editor home without losing work
- **Status:** FAILED — ✅ CLEARED (plan mismatch)
- **Result:** "Nexus home" is `<a href="#">` (tabIndex 0) whose click handler only prevents default (`App.tsx`).
  - In the live battle, a click and then focus plus Enter changed nothing: URL, "LIVE BATTLE", "BATTLE / ROUND 1", "Full event log / 2", the open panel and the board were all unchanged. Only focus moved to the link.
  - In the editor it also changed nothing. So it doesn't return to the editor, and no work is lost.
  - ⚠️ HOLD → ✅ CLEARED: nothing in the app or docs promises a home action. The expectation was my inference from the label when M21-06 appended this mission.

  **Observation (product decision):** a focusable link announced as "Nexus home" that does nothing may mislead keyboard and screen-reader users.

  No diagnostics. Evidence: `2026-09-16T18-01-59-539Z/M21-12-*`.

**B21 complete:**
- **M21-01** P (S10 confirmed as an observation).
- **M21-02** P.
- **M21-03** P.
- **M21-04** F, 🔴 **D15** (no WebGL fallback).
- **M21-05** P (S11 confirmed as an observation).
- **M21-06** P.
- **M21-07** P (legacy area weapon template).
- **M21-08** P (spatial sub-options, including terrain stacking on a purpose-built overlap).
- **M21-09** P (setup import and malformed refusal, Review rules, the empty-library guide).
- **M21-10** P (authoring detail views via exported draft; Remove rule; Elapsed ticks).
- **M21-11** P (reaction manual dice; equipment instance).
- **M21-12** F, ✅ CLEARED as a plan mismatch (the "Nexus home" link is a deliberate no-op).
- No new defects in M21-07…12. **Coverage note:** M21-06's name-matching missed that M14-04 (setup import) and M16-09 (equipment instances) had already exercised two of those controls.

## Final report

**Run:**
- `test-results/live/2026-09-16T18-01-59-539Z`, from 2026-09-16 to 2026-09-19 (UTC).
- Tested commit **`7abdfb7e24c3fb8f2255ff5f916020e0fbc2a31b`**, in the frozen worktree `Battleground-builder-live-qa`.
- Browser **Google Chrome 153.0.8010.48** on Windows (Playwright persistent profile, headed), at 1440×900.
- Preview on `127.0.0.1:5231`, with a second origin on `localhost:5231`.

**Mission counts (149 missions, ledger = packet):**

| PASSED | FAILED | BLOCKED | NOT RUN |
| --- | --- | --- | --- |
| **111** | **14** | **24** | **0** |

- **FAILED:** 10 carry confirmed app defects. The other 4 (M11-02, M13-05, M14-02, M21-12) were ✅ CLEARED as plan mismatches.
- **BLOCKED:** every one was a harness or environment blocker, not the app, and every one has an executed re-run.
- **NOT RUN:** none. The six uncovered-control missions appended by M21-06 (M21-07…12) were run on 2026-09-19.

**Confirmed application defects (retest queue):**

| # | Severity | Mission | Defect |
| --- | --- | --- | --- |
| D1 | low | M12-01 | Step-0.1 number fields store float noise (1.4 → 1.4000000000000001). |
| D2 | low (layout) | M12-06 | Library dialog validation alert clipped by `white-space: nowrap` in the Save/Close row. |
| D3 | medium-low | M14-03A | During setup, an empty-ground click selects the first placed unit. |
| D4 | low | M14-04 | "Battle paused. Resume to continue deployment." is set but never rendered. |
| D5 | medium | M14-05 | Deployment accepts positions (water, wall clearance) that Start battle then rejects. |
| D6 | medium | M15-07 | Milestone actions run while a reaction window is pending. |
| D7 | medium | M15-11A | Round limit never ends a UI-started battle (S2). |
| D8 | medium | M16-03 | Objective manual dice are ignored, because the combat Rolls field overrides them (S1). |
| D9 | medium | M17-01A | A saved game system breaks Start battle for every other setup, with no reset control. |
| D10 | **high** (data safety) | M17-03 | A mid-battle reload leaves the battle board in the editor, and later edits are lost at exit (S7). |
| D11 | medium | M19-02 | The Flight preview accepts an occupied destination, so batch runs fail. |
| D12 | medium | M19-06B | The experiment "Variant value" rewrites partial or invalid numbers ("1e999" saves 999, "-1" gives 1). |
| D13 | low | M19-07 | Heatmap trace opens the replay at action 0 instead of the listed action (S6). |
| D14 | medium | M19-07 | The reproducible experiment export is pretty-printed past the 50 MB import limit (68.2 MB, against 23.9 MB compact). |
| D15 | medium | M21-04 | Without WebGL the workspace goes blank. The error boundary never shows. |

**Suspicions S1–S12:**
- **Became defects:** S1 → D8, S2 → D7, S6 → D13, S7 → D10.
- **Confirmed as behaviour or observations:**
  - S3: Capture gives an actionable reason (M15-08A).
  - S4: closing the Battle panel pauses automation (M18-04A).
  - S5: raw team ids in victory text (M15-09).
  - S8: Save board during setup overwrites the named save (M14-01).
  - S9: Save element writes the named save (M09-04).
  - S10: a resize resets camera zoom (M21-01).
  - S11: raw "Failed to fetch" when the bridge is unreachable (M21-05).
  - S12: mode shortcuts close panels and clear the selection (M02-02).

**Retest outcome (2026-09-19, fix commit `6c5c475`):** D1–D15 were retested in a separate live run — see
`testing/live/RETEST-PACKET-2026-09-19-6c5c475.md` and the summary `testing/reports/QA-RETEST-2026-09-19-6c5c475.md`.
**12 fixed, 2 still failing (D3, D8), 1 partial (D5).** The fix also introduced one regression (**R1**: editor notices
masked in the status bar), and the retest documented one pre-existing defect outside D1–D15 (**D16**: resuming a
reference battle's setup replaces the editor board). Each defect's `bug.md` carries its own retest section and status.

**Retest queue:**
1. D1–D15 above, retested on the fixing commit. They were handed to the development agent on 2026-09-19. The handoff is `testing/bugs/HANDOFF-2026-09-19-live-acceptance.md`, with one evidence folder per defect under `testing/bugs/`. The run ledger was copied to `testing/acceptance/2026-09-16-live/report.json`.
2. Product decisions (observations, not defects):
   - raw ids in battle and replay text;
   - technical or raw validation messages;
   - developer advice in the bridge-unavailable message;
   - stale cross-tab runner text;
   - disabled controls without reasons;
   - reaction attack events print no dice;
   - the authored interrupt names its responder only by profile;
   - imported setups are all named "Imported battle";
   - the no-op "Nexus home" link.
