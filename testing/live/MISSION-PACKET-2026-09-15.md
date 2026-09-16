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
- **Status:** NOT RUN
- **Result:** —

### M01-02 — Field guide
- **Tests:** The in-app help opens, reads correctly and closes cleanly.
- **Precondition:** M01-01 complete; no panel open.
- **Related:** L01-01
- **Checks:**
  1. Guide opens "Field guide" with five disclosures, and "From board to battle" is open by default
  2. Every disclosure expands and its content is readable after scrolling the "Field Guide content" region
  3. The close button and Esc both close the guide, and focus returns to the rail button
- **Status:** NOT RUN
- **Result:** —

### M01-03 — Rail panels open, switch and close
- **Tests:** All eight workspace panels, their titles, widths and close icons.
- **Precondition:** Editor idle, no selection.
- **Related:** L01-06 (close-icon retest)
- **Checks:**
  1. Each rail button opens the panel with the right title (Board settings, Structures, Board objects, Camera, Mechanics lab, Game library, Battle setup, Field guide)
  2. Clicking the open panel's button closes it, and clicking another switches panels without leaving stale content
  3. The close icon is visible on first open for Board, Objects and Camera, with no hover needed, across three reopen cycles
- **Status:** NOT RUN
- **Result:** —

### M01-04 — Panel keyboard behaviour
- **Tests:** Focus management inside side panels.
- **Precondition:** Editor idle; Board settings panel available.
- **Checks:**
  1. Opening a panel moves focus to its close button
  2. Esc inside a panel closes it and returns focus to the rail toggle without running the editor Esc action
  3. Tab past the last control, or Shift+Tab before the first, returns focus to the rail toggle, and each panel keeps its scroll position when reopened
- **Status:** NOT RUN
- **Result:** —

### M01-05 — Top bar, readouts and status bar
- **Tests:** Live readouts follow the board and the pointer.
- **Precondition:** Sample board loaded.
- **Checks:**
  1. BOARD, STRUCTURES, SNAP and CAMERA readouts update when the board, snap and camera change
  2. Moving the pointer over the board updates the X/Y coordinates, and they read "—" off-board
  3. Notices appear in the status area after actions, and the top-bar board name follows a rename
- **Status:** NOT RUN
- **Result:** —

## B02 — Editor modes, keyboard and history

### M02-01 — Mode buttons by click
- **Tests:** Select, Build and Place change mode, panel and hints correctly.
- **Precondition:** Sample board; no panel open.
- **Checks:**
  1. "Build B" sets aria-pressed, opens Structures, and the badge reads BUILD with hint "Right-drag to build · Left-drag to orbit"
  2. "Place P" opens Board objects, and the badge and hint describe placement
  3. "Select V" closes the panel, the badge reads SELECT with "Drag to select · Shift adds", and each switch clears the selection
- **Status:** NOT RUN
- **Result:** —

### M02-02 — Mode shortcuts with canvas and panel focus
- **Tests:** V, B and P keyboard shortcuts, including the 7abdfb7 fix.
- **Precondition:** Sample board; canvas focused.
- **Related:** L01-02 retest; S12
- **Checks:**
  1. B, P and V from canvas focus switch modes and badges
  2. Pressing B (focus moves into Structures), then P, then V works with no canvas click in between
  3. Record what a mode shortcut does to an open Library or Battle panel and to the current selection (observation)
- **Status:** NOT RUN
- **Result:** —

### M02-03 — Shortcuts inside text fields
- **Tests:** Typing never triggers board shortcuts.
- **Precondition:** Board settings open; a marker with Notes available.
- **Related:** L01-02
- **Checks:**
  1. Typing b, p, v, r and Delete in "Board name" edits the text only; mode and board are unchanged
  2. Ctrl+A, Ctrl+C and Ctrl+V inside a text field act on the text, not on board objects
  3. Arrow keys in a number field change the field, not the selected object's position
- **Status:** NOT RUN
- **Result:** —

### M02-04 — Escape in every editor mode
- **Tests:** Esc returns cleanly from each mode and gesture.
- **Precondition:** Sample board; a building selected.
- **Checks:**
  1. Esc in Build and in Place returns to SELECT, deselects, and closes the panel
  2. Esc in element placement returns to SELECT and keeps the parent structure selected
  3. Esc during a marquee drag cancels the box and keeps the existing selection
- **Status:** NOT RUN
- **Result:** —

### M02-05 — Keyboard navigation and focus visibility
- **Tests:** The toolbar, rail and panels are fully keyboard-operable.
- **Precondition:** Sample board.
- **Checks:**
  1. Tab and Shift+Tab reach every toolbar, rail and panel control with a visible focus outline
  2. Enter and Space activate buttons, switches and disclosures
  3. With focus in a panel, inspector or rail, Delete and the arrow keys do not delete or move the selected object
- **Status:** NOT RUN
- **Result:** —

### M02-06 — Undo and redo
- **Tests:** History buttons, shortcuts and bounds.
- **Precondition:** Sample board with a few edits available.
- **Checks:**
  1. Undo and Redo buttons and Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y step through edits exactly
  2. Undo is disabled at the start of history and Redo at the end, and undo clears the selection
  3. After a reload the board keeps its latest state and history is empty (Undo disabled)
- **Status:** NOT RUN
- **Result:** —

## B03 — Camera and display

### M03-01 — Camera presets and navigation
- **Tests:** Every way of moving the camera, and that none of them edits the board.
- **Precondition:** Sample board; Camera panel.
- **Related:** L01-03, L01-07
- **Checks:**
  1. Isometric, Top down and Low angle set aria-pressed and the CAMERA readout; Reset camera and the Reset view quick tool return to isometric
  2. Right-drag orbit (Select), left-drag orbit (Build), middle-drag pan and wheel zoom work, and zoom stops at its limits
  3. Camera navigation leaves object positions unchanged and adds no undo entry
- **Status:** NOT RUN
- **Result:** —

### M03-02 — Display settings
- **Tests:** Rendering, glow, clean display and selection guides, including persistence.
- **Precondition:** Sample board; Camera panel, Display disclosure.
- **Related:** L01-04 (texture excluded: no UI)
- **Checks:**
  1. Solid and X-ray change the structure rendering, and the Glow intensity slider moves 0–200% with visible effect
  2. Clean display disables the glow slider with an explanatory note, and turning it off re-enables the slider
  3. Selection guides show W, D and H measurements on a selected structure, and rendering, glow, clean and guides survive a reload
- **Status:** NOT RUN
- **Result:** —

## B04 — Board settings and lifecycle

### M04-01 — Board name
- **Tests:** Renaming, limits and hostile input.
- **Precondition:** Board settings panel.
- **Checks:**
  1. The name commits on Enter and on blur, updates the top bar, and is undoable
  2. Newlines are stripped and input is capped at 200 characters
  3. Emoji, quotes and `<script>` are stored and shown as inert text and survive a reload
- **Status:** NOT RUN
- **Result:** —

### M04-02 — New board dimensions
- **Tests:** Creating blank boards and dimension validation.
- **Precondition:** Board settings → New board · dimensions.
- **Related:** L02-01
- **Checks:**
  1. Width and Depth clamp to whole inches 4–120 on blur for 0, -5, 3, 121, 500 and 10.6, and the cell count follows
  2. "Create blank board" makes an empty "Untitled sector" whose rulers and readout match the entered size (square and rectangular)
  3. Undo restores the previous board exactly, including type colours
- **Status:** NOT RUN
- **Result:** —

### M04-03 — Clear board
- **Tests:** Clearing contents while keeping settings.
- **Precondition:** Populated board.
- **Related:** L02-05
- **Checks:**
  1. "Clear board" removes structures, elements and markers and keeps name, size, grid and surface
  2. Clear board is disabled on an already empty board
  3. Undo and Redo toggle between populated and cleared exactly
- **Status:** NOT RUN
- **Result:** —

### M04-04 — Empty-board prompt
- **Tests:** The "Start your board" shortcuts on an empty board.
- **Precondition:** Cleared board, Select mode, no panel open.
- **Related:** L02-06, L02-07
- **Checks:**
  1. The prompt shows Set board, Add structure, Place object and Open Field Guide
  2. Each button opens its intended panel or mode and creates no object
  3. The prompt hides when a panel opens or an object exists, and returns when the board is empty and idle again
- **Status:** NOT RUN
- **Result:** —

### M04-05 — Grid, snap and surface
- **Tests:** Grid visibility, snapping and board surface.
- **Precondition:** Board with at least one structure.
- **Related:** L02-02
- **Checks:**
  1. The Board-panel Grid and Snap switches and the canvas quick tools stay in sync, and the SNAP readout follows
  2. With Snap off, a moved structure lands on a ¼-inch position, and with Snap on it lands on whole inches
  3. Board surface Deep teal and Graphite change the board; every toggle is undoable, and settings survive a reload
- **Status:** NOT RUN
- **Result:** —

## B05 — Board files and persistence

### M05-01 — Save board and load browser save
- **Tests:** Explicit saves versus the live draft.
- **Precondition:** No named save exists yet (run before any Save or Save element).
- **Related:** L02-03
- **Checks:**
  1. Before any save, "Load browser save" reports "No saved board yet…"
  2. Save board and Ctrl+S show the saved notice; after further edits, Load browser save restores the saved version exactly
  3. The load is undoable and returns the edited draft
- **Status:** NOT RUN
- **Result:** —

### M05-02 — Autosave across reload
- **Tests:** Unsaved work survives a reload; session-only state resets.
- **Precondition:** Board with unsaved edits.
- **Checks:**
  1. After a reload, every unsaved edit is present with identical geometry
  2. Selection, open panel, camera preset and undo history reset after the reload
  3. Structure and object counts in the panels match the board after the reload
- **Status:** NOT RUN
- **Result:** —

### M05-03 — Export board JSON
- **Tests:** The downloaded board file.
- **Precondition:** Populated, named board.
- **Related:** L02-04
- **Checks:**
  1. "Export JSON" downloads `{name-slug}.nexus.json`
  2. The downloaded file's structures, elements, markers, name and dimensions match what is on screen
- **Status:** NOT RUN
- **Result:** —

### M05-04 — Import board JSON
- **Tests:** Round-trip import and rejection of bad files.
- **Precondition:** The M05-03 export file available; populated current board.
- **Related:** L02-04
- **Checks:**
  1. On a blank board, importing the export recreates every object, and the import is undoable
  2. Malformed JSON, a wrong version, overlapping structures and a file over 5 MB are each rejected with a readable notice
  3. After every rejected import the current board is unchanged
- **Status:** NOT RUN
- **Result:** —

### M05-05 — Two tabs editing the same board
- **Tests:** Conflict handling on shared browser storage.
- **Precondition:** Second tab opened on the app in the same profile.
- **Related:** X7.1, X7.3
- **Checks:**
  1. An edit in tab A makes tab B show "Another browser tab changed this board. Reload before editing." with EXPORT TO BACK UP
  2. Tab B refuses edits, undo and save until reloaded, while tab A keeps working
  3. After reloading, tab B shows tab A's board, and neither tab lost work silently
- **Status:** NOT RUN
- **Result:** —

### M05-06 — Corrupt draft and storage failure (fault injection)
- **Tests:** Recovery from bad or unavailable browser storage.
- **Precondition:** Isolated acceptance profile; fault injection recorded as explicit steps.
- **Related:** X1.5, X1.6
- **Checks:**
  1. With invalid JSON in the draft key, a reload shows the sample board, a warning and EXPORT TO BACK UP, not a blank screen
  2. When storage writes throw, an edit is refused with "Storage unavailable — export JSON to keep your work." and the app stays usable
  3. Export JSON still works while storage is failing
- **Status:** NOT RUN
- **Result:** —

## B06 — Structure catalogue and footprint drawing

### M06-01 — Structures catalogue
- **Tests:** Every structure type in the panel.
- **Precondition:** Blank 36 × 36 board; Structures panel.
- **Related:** L03-01
- **Checks:**
  1. Terrain, Buildings and props, and Walls and surfaces each collapse and expand
  2. All 11 types select with aria-pressed and a readout showing per-floor or default height
  3. The On board tab lists structures, and its empty state reads "No structures yet…"
- **Status:** NOT RUN
- **Result:** —

### M06-02 — Draw one of every type
- **Tests:** Placement and appearance of all 11 types.
- **Precondition:** Blank 36 × 36 board; top-down camera; Build mode.
- **Related:** L03-01
- **Checks:**
  1. A right-drag places each type with a label, the matching per-type count, and the STRUCTURES readout
  2. Woods render as a circle, rivers/lakes and roads show line markings, and heights match the type defaults
  3. Woods, water and roads may overlap other structures, while solid types may not
- **Status:** NOT RUN
- **Result:** —

### M06-03 — Footprint preview and snapping
- **Tests:** The live preview while drawing.
- **Precondition:** Build mode on a board with one building.
- **Related:** L03-02
- **Checks:**
  1. The preview shows "W × D″" and RELEASE TO PLACE while valid
  2. The preview turns red with OVERLAP or OUTSIDE BOARD over a building or the board edge
  3. Snap on produces whole-inch footprints; Snap off produces ¼-inch positions; a 1 × 1, a long strip and an edge-touching footprint all place
- **Status:** NOT RUN
- **Result:** —

### M06-04 — Placement rules and platforms
- **Tests:** Overlap, bounds and platform stacking rules.
- **Precondition:** Build mode on a blank board.
- **Checks:**
  1. An overlapping solid structure is refused with "Structures cannot overlap…" and the count is unchanged
  2. A platform accepts a structure that fits on it (the structure is raised), refuses one that doesn't fit, and refuses an overlapping platform
  3. A structure dragged partly off-board is refused or cancelled with a readable notice
- **Status:** NOT RUN
- **Result:** —

### M06-05 — Cancelling a drawing gesture
- **Tests:** Interrupted footprint drags create nothing.
- **Precondition:** Build mode on a blank board.
- **Related:** L03-02, L03-06 retest (7abdfb7)
- **Checks:**
  1. Esc mid-drag cancels the preview and creates nothing
  2. Releasing the right button outside the canvas, over the toolbar and below the canvas, creates nothing
  3. A press that starts off-board is ignored, and the next normal drag after any cancel places a structure
- **Status:** NOT RUN
- **Result:** —

### M06-06 — Type colours
- **Tests:** The shared type palette and per-object colour overrides.
- **Precondition:** Two barriers, one with a custom colour.
- **Related:** L03-01 (check corrected to the shared-palette design)
- **Checks:**
  1. Changing "Barrier type color" recolours every barrier that has no custom colour
  2. The barrier with a custom colour keeps it, and "Use type color" returns it to the shared colour
  3. Each colour change is undoable
- **Status:** NOT RUN
- **Result:** —

## B07 — Selection, transforms and structure inspector

### M07-01 — Selecting single objects
- **Tests:** Every route to select and deselect one object.
- **Precondition:** Board with buildings, markers and elements.
- **Related:** L03-03, L05-02
- **Checks:**
  1. Clicking a structure on the canvas opens the Structure inspector, and hovering shows its name and size label
  2. The Structures "On board" list selects without closing the panel, and a Build-mode click on a structure switches to Select and selects it
  3. Clicking empty board or "Close Structure" deselects and closes the inspector
- **Status:** NOT RUN
- **Result:** —

### M07-02 — Marquee and multi-select
- **Tests:** Box selection, Shift behaviour and select-all.
- **Precondition:** Top-down view; several structures and markers.
- **Related:** L03-05
- **Checks:**
  1. A marquee drag selects the structures and markers inside it, never elements, with the "n selected" counter
  2. Shift+click toggles an object, and Shift+drag adds to the selection with the ADD counter
  3. Ctrl+A selects every structure and marker and shows the "N selected" inspector
- **Status:** NOT RUN
- **Result:** —

### M07-03 — Moving structures
- **Tests:** Drag, nudge, position fields and group offset.
- **Precondition:** Selected building with room to move.
- **Related:** L03-03, L03-08
- **Checks:**
  1. Dragging moves the building; an invalid destination previews red and the move is refused
  2. Arrow keys from canvas focus nudge by 1″ with Snap on and ¼″ with Snap off; Position X and Y fields move it exactly
  3. For a multi-selection, Offset X/Y plus "Apply movement" moves every item together
- **Status:** NOT RUN
- **Result:** —

### M07-04 — Resize and structure type
- **Tests:** Footprint fields, bounds and changing type.
- **Precondition:** Selected building, woods and barrier.
- **Related:** L03-03
- **Checks:**
  1. Footprint width and depth, and Woods diameter for woods, resize to whole inches, even with Snap off
  2. A size that would overlap or leave the board is refused with a notice and the field reverts
  3. Changing "Structure type" applies valid changes; an invalid one is refused and reverts
- **Status:** NOT RUN
- **Result:** —

### M07-05 — Floors, opacity and colour
- **Tests:** Building floors and appearance controls.
- **Precondition:** Selected building; also a woods item.
- **Related:** L03-04
- **Checks:**
  1. Decrease/Increase floors and Total floors set floors 1–12, height stays floors × 3, and the buttons disable at the limits
  2. Floor controls are disabled or limited to 1 for ground layers
  3. Opacity moves 10–100% in steps of 5; Structure color sets a custom colour and "Use type color" appears; Active floor selection sets aria-pressed
- **Status:** NOT RUN
- **Result:** —

### M07-06 — Inspector content and disclosures
- **Tests:** The Structure inspector's summary and attached-elements list.
- **Precondition:** Selected multi-floor building with elements.
- **Checks:**
  1. The TYPE and SIZE summary matches the building, and Dimensions & appearance expands with all fields
  2. The Attached elements list shows each element with floor and side, and clicking one selects it
  3. The leader line from the structure to the inspector is drawn while selected
- **Status:** NOT RUN
- **Result:** —

## B08 — Join, duplicate, clipboard, delete and mixed history

### M08-01 — Join buildings
- **Tests:** A valid join and every blocked-join reason.
- **Precondition:** Two edge-sharing buildings with equal floors, plus blocked-case layouts.
- **Related:** L03-05
- **Checks:**
  1. Join buildings merges two edge-sharing buildings; the largest keeps its name and colour, and child elements stay attached
  2. Mismatched floors, corner-only contact, a non-building and a single building each disable Join, with "⚠ JOIN BLOCKED — reason"
  3. Undo and Redo of the join restore both footprints and all children exactly
- **Status:** NOT RUN
- **Result:** —

### M08-02 — Multi-select actions
- **Tests:** Group floor count, group duplicate and group delete.
- **Precondition:** Mixed selection of buildings, a woods item and markers.
- **Checks:**
  1. "Group floor count" with "Set N structures to X″" updates the buildings, and ground layers are skipped (observation on the count)
  2. Footer Duplicate copies the whole selection into free space
  3. Footer "Delete N" removes the whole selection, and Undo restores it
- **Status:** NOT RUN
- **Result:** —

### M08-03 — Duplicate
- **Tests:** Button and shortcut duplication with children.
- **Precondition:** Selected building with attached elements.
- **Related:** L05-03
- **Checks:**
  1. Duplicate and Ctrl+D create "… copy" in free space, including copies of the child elements
  2. Editing the copy does not change the original
  3. With no free space nearby the notice "No free space nearby for the duplicate." appears and nothing is created
- **Status:** NOT RUN
- **Result:** —

### M08-04 — Copy, cut and paste shortcuts
- **Tests:** The keyboard clipboard.
- **Precondition:** Selected building with children; selected marker.
- **Related:** L05-03 retest
- **Checks:**
  1. Repeated Ctrl+C then Ctrl+V pastes at growing offsets with independent copies and children
  2. Ctrl+X removes the selection, and Ctrl+V restores it in place
  3. A pasted structure shows "Use type color" (baked colour), pasting with no room shows a notice, and the clipboard is empty after a reload
- **Status:** NOT RUN
- **Result:** —

### M08-05 — Delete
- **Tests:** Deleting through each route, including children.
- **Precondition:** A building with elements, an interior wall with a door, and markers.
- **Related:** L05-02 retest, X3.1, X3.4
- **Checks:**
  1. Inspector Delete and the Delete/Backspace keys from canvas focus remove the selection, and the inspector closes
  2. Deleting a building removes its elements, and deleting a wall removes the openings attached to it
  3. Undo restores everything exactly once, with no duplicates after a reload
- **Status:** NOT RUN
- **Result:** —

### M08-06 — Mixed history
- **Tests:** A long real editing sequence through undo, redo and reload.
- **Precondition:** Sample board saved as a reference (screenshot).
- **Related:** L05-04
- **Checks:**
  1. Build, move, resize, recolour, place a marker, join and delete in sequence, each visibly applied
  2. Undo back to the original board and Redo forward to the final board, both matching
  3. After a reload the final board's geometry and names are intact
- **Status:** NOT RUN
- **Result:** —

## B09 — Openings and interior elements

### M09-01 — Exterior edge elements
- **Tests:** Placing openings on building edges.
- **Precondition:** Selected two-floor building with free edges.
- **Related:** L04-01 (width excluded: no exterior width control)
- **Checks:**
  1. Access point, Doorway, Window and Wall place on north, east, south and west, snapping to 1″ edge slots
  2. Floor selection sets which floor an element attaches to, and the inspector shows the right floor and side
  3. Corner and far-away clicks snap to the nearest edge (observation), and Cancel placement or Esc exits without creating anything
- **Status:** NOT RUN
- **Result:** —

### M09-02 — Interior placement
- **Tests:** The building cutaway, interior walls, rotation and length.
- **Precondition:** Selected building; Element placement "Inside building".
- **Related:** L04-02
- **Checks:**
  1. Inside building shows the floor cutaway with a floor grid, and an interior wall preview follows the pointer
  2. R and "Rotate 90° (R)" rotate the preview; "Element length" accepts 0.25–120 and updates the preview live
  3. A position outside the building shows OUTSIDE BUILDING and refuses the placement
- **Status:** NOT RUN
- **Result:** —

### M09-03 — Openings hosted on interior walls
- **Tests:** Attaching doors and windows to walls.
- **Precondition:** Building with an interior wall.
- **Related:** L04-03
- **Checks:**
  1. A door or window placed near the wall shows SNAPPED TO WALL and attaches
  2. An attached element shows "N · follows wall" for floor, and Rotate 90° is disabled with the tooltip
  3. An overlapping opening on the same wall and a duplicate at the same position are refused with readable notices
- **Status:** NOT RUN
- **Result:** —

### M09-04 — Element inspector
- **Tests:** Editing, repositioning, saving and deleting elements.
- **Precondition:** Building with edge and interior elements.
- **Related:** L04-04; S9
- **Checks:**
  1. The back-link selects the parent, and Name and Floor edits apply
  2. "Reposition on edge" and "Reposition inside" move the element without duplicating it, and cancel leaves it where it was
  3. "Save element" returns to the parent (record that it writes the named browser save), and Delete removes only that element
- **Status:** NOT RUN
- **Result:** —

### M09-05 — Host changes and reload
- **Tests:** Elements stay consistent when their host changes.
- **Precondition:** Building with edge, interior and wall-hosted elements.
- **Related:** L04-03, L04-04
- **Checks:**
  1. Moving the building carries all its elements with it
  2. A resize that would push an interior element outside is refused with a notice
  3. After a reload every element can be reselected on its original floor and side
- **Status:** NOT RUN
- **Result:** —

## B10 — Board objects and deployment zones

### M10-01 — Place every object type
- **Tests:** Markers and deployment zones.
- **Precondition:** Board with free space; Board objects panel Add view.
- **Related:** L05-01
- **Checks:**
  1. Objective, Terminal, Point of interest and Loot cache place by click with updated counts
  2. Deployment zone places by left-drag with a labelled size, and "Objective diameter" appears only in Place mode with Objective chosen
  3. A marker outside the board is refused with "Keep markers inside the board."
- **Status:** NOT RUN
- **Result:** —

### M10-02 — Marker inspector
- **Tests:** Every marker field and its limits.
- **Precondition:** One of each marker type placed.
- **Related:** L05-01, L05-02
- **Checks:**
  1. Name, Position X/Y and Marker color apply, and positions clamp inside the board
  2. Objective diameter and Zone width/depth apply within their limits
  3. Marker notes accept text up to the 4000-character cap and survive a reload
- **Status:** NOT RUN
- **Result:** —

### M10-03 — Objects list, duplicate and delete
- **Tests:** Managing markers from the list.
- **Precondition:** Several markers placed.
- **Related:** L05-02 retest
- **Checks:**
  1. The "On board" list selects each marker, and the view resets to Add when the panel reopens
  2. Duplicate creates an independent marker, and Delete removes one
  3. Undo restores a deleted marker exactly once
- **Status:** NOT RUN
- **Result:** —

## B11 — Library: navigation, stats, factions and files

### M11-01 — Library navigation and search
- **Tests:** Categories, search and empty states.
- **Precondition:** Empty library (fresh profile, before Add test content).
- **Related:** L06-01
- **Checks:**
  1. Units, Teams, Equipment, Stats and Factions switch with counts and aria-pressed, and each shows "No … yet. Use + to add one."
  2. Search filters when Enter is pressed or focus leaves the field (record that it does not filter while typing), and no results shows "No matches…"
  3. The search query is remembered per category while the panel stays open
- **Status:** NOT RUN
- **Result:** —

### M11-02 — Stats
- **Tests:** The stat lifecycle and validation.
- **Precondition:** Library panel; Stats category.
- **Related:** L06-02 retest
- **Checks:**
  1. New stat creates Health 0–20, and Edit changes its name and range
  2. An empty name, minimum greater than maximum, and a value past ±1,000,000 are refused with a focused alert, and the draft is kept
  3. Deleting an unused stat removes it immediately (record: no confirmation), and deleting a stat a profile uses is refused with the reason
- **Status:** NOT RUN
- **Result:** —

### M11-03 — Factions
- **Tests:** The faction lifecycle.
- **Precondition:** Library panel; Factions category.
- **Related:** L06-02
- **Checks:**
  1. New faction saves with name and colour, and Edit changes both
  2. Deleting a faction used by a unit or team is refused with the reason
  3. An unused faction deletes
- **Status:** NOT RUN
- **Result:** —

### M11-04 — Library files
- **Tests:** Save, export and import of the library.
- **Precondition:** Library with at least one of each category.
- **Checks:**
  1. Save library confirms, and the library survives a reload
  2. Export JSON downloads `nexus-content-library.json`, and its contents match the lists
  3. Import JSON round-trips, and a malformed file is refused without changing the library
- **Status:** NOT RUN
- **Result:** —

### M11-05 — Add test content
- **Tests:** The built-in example content button.
- **Precondition:** Library panel; no battle active.
- **Checks:**
  1. "Add test content" adds Team Alpha and Team Bravo, stats, factions, equipment, profiles and board examples, with the ready notice
  2. The board examples arrive as one undoable commit
  3. Clicking again adds no duplicates; during a battle the button is disabled
- **Status:** NOT RUN
- **Result:** —

## B12 — Library: units, equipment, weapons and teams

### M12-01 — Unit profiles
- **Tests:** Every unit profile field.
- **Precondition:** Stats Health, Armor and Move plus two factions exist.
- **Related:** L06-03
- **Checks:**
  1. Profile name, faction, per-stat values, tags and base point cost save and show in the row summary
  2. Token appearance: Circle diameter; Rectangle width and depth; silhouette; facing 0–359; colour. Switching back to Circle clears depth
  3. Duplicate creates "… Copy", and editing the copy leaves the original unchanged
- **Status:** NOT RUN
- **Result:** —

### M12-02 — Slots and loadout
- **Tests:** Slot capacities, loadout items and the preview.
- **Precondition:** Profiles and equipment items exist.
- **Related:** L06-05
- **Checks:**
  1. Slot capacities add and remove, and each capacity number saves
  2. Loadout items add with quantity and remove; "Add loadout item" is disabled when no equipment exists
  3. The Loadout preview shows total points and stat bonuses, or "Unavailable until valid" for an invalid loadout
- **Status:** NOT RUN
- **Result:** —

### M12-03 — Equipment
- **Tests:** Equipment fields, kinds and deletion protection.
- **Precondition:** Stats exist.
- **Related:** L06-05
- **Checks:**
  1. Each Catalog kind saves: weapon, armor, equipment, ability, status, skill (record if skill fails validation)
  2. Point cost, slot name and cost, required and item tags, stat modifiers and notes save
  3. Deleting equipment used in a loadout is refused with the reason
- **Status:** NOT RUN
- **Result:** —

### M12-04 — Weapon configuration
- **Tests:** Attack checks, range bands, damage, ammunition and target shapes.
- **Precondition:** A weapon-kind item; at least one saved mechanic.
- **Related:** L06-05
- **Checks:**
  1. The saved attack check selects, and range bands add, edit and remove, but the last band cannot be removed
  2. Damage, Penetration, Ammunition and Unlimited ammunition save
  3. Target shape Single, Circle, Cone and Line each show and save their size fields (cone angle, line width)
- **Status:** NOT RUN
- **Result:** —

### M12-05 — Teams and squads
- **Tests:** Team roster authoring and validation.
- **Precondition:** At least two unit profiles.
- **Related:** L06-04
- **Checks:**
  1. Team name, faction and point limit on/off save, and roster rows add profiles with quantities
  2. Squads add with coherency, roster rows assign to squads, and "Remove squad" is disabled while a row is assigned
  3. The Roster summary shows models, points and budget errors; a duplicated team is independent
- **Status:** NOT RUN
- **Result:** —

### M12-06 — Library dialog behaviour
- **Tests:** Save, close, validation and board isolation.
- **Precondition:** Library with items; populated board.
- **Related:** L06-06
- **Checks:**
  1. Save and Close work, and Esc closes the dialog with focus returned to the opener
  2. A validation error shows a focused alert and keeps the invalid draft for correction
  3. Board contents are unchanged after authoring (record whether a closed draft survives closing the panel)
- **Status:** NOT RUN
- **Result:** —

## B13 — Mechanics lab

### M13-01 — Panel, board check and dialog views
- **Tests:** The Mechanics lab entry points.
- **Precondition:** Mechanics lab panel; populated board.
- **Checks:**
  1. "Check current board" returns "Board connected: N structures, N elements, N board objects." with correct counts
  2. The empty state explains mechanics, and "+ New mechanic" opens the dialog with Definition, Advanced and Test views
  3. Closing the dialog with unsaved work offers "Resume draft", which restores it
- **Status:** NOT RUN
- **Result:** —

### M13-02 — Basic checks
- **Tests:** Every combine mode and goal.
- **Precondition:** New mechanic dialog, Definition view.
- **Related:** L07-01
- **Checks:**
  1. Add results with ≥ target, Highest die, Lowest die and Count successes save, and each is testable
  2. Head to head shows opponent dice, modifier and "Ties go to", and Goal is disabled for Count successes
  3. Die sides 2–1e6, dice count 1–20, and a missing name are refused or clamped with readable feedback
- **Status:** NOT RUN
- **Result:** —

### M13-03 — Dice modifiers and advanced dice
- **Tests:** Rerolls, explosions, custom faces, keep/drop, criticals and pool cancellation.
- **Precondition:** Saved mechanic open in Advanced view.
- **Related:** L07-02
- **Checks:**
  1. Reroll ones and Explode maximum change results, and both disable when custom faces are enabled
  2. Invalid custom faces show "Enter at least two finite numeric faces…" and block save; valid faces work
  3. Advanced reroll and explode (operator, value, limit), keep/drop, critical classification and pool cancellation save and affect the audit
- **Status:** NOT RUN
- **Result:** —

### M13-04 — Testing and distribution
- **Tests:** Seeded tests, repeats, distribution and export.
- **Precondition:** Saved mechanic; Test view.
- **Related:** L07-05
- **Checks:**
  1. The same random seed gives the same result twice, and a different seed can differ; the result and outcome audit are readable
  2. "Run dice distribution" works at 1 and 2000 trials, and 0 and 2001 are refused or clamped
  3. "Repeat saved test" reproduces the result, and "Export test run" downloads `nexus-check-run.json`
- **Status:** NOT RUN
- **Result:** —

### M13-05 — Stat bindings and sandbox
- **Tests:** Binding unit stats into checks.
- **Precondition:** Library stats and profiles exist.
- **Related:** L07-03
- **Checks:**
  1. Acting and target units select, and bindings (source, stat, destination, multiplier) add and remove
  2. Changing sandbox actor or target stat values changes the test outcome as the binding declares
  3. "Add stat binding" is disabled with no stats, and at 16 bindings
- **Status:** NOT RUN
- **Result:** —

### M13-06 — Outcome rules, examples and lifecycle
- **Tests:** Outcome rules, reference examples and mechanic management.
- **Precondition:** Saved mechanic; Advanced view.
- **Related:** L07-04
- **Checks:**
  1. An outcome rule with a condition, cost and effect saves and appears in the outcome audit
  2. A reference example loads through "Load {name}", and Duplicate mechanic creates an independent copy
  3. Edit and save a renamed mechanic, then reload; values persist (record: there is no delete control)
- **Status:** NOT RUN
- **Result:** —

## B14 — Battle setup and deployment

### M14-01 — Battle panel entry and editor locks
- **Tests:** Team selection, Begin setup, and what the editor locks during setup.
- **Precondition:** Team Alpha and Team Bravo exist; populated board.
- **Related:** L08-01; S8
- **Checks:**
  1. The first two teams are pre-selected, roster issues block "Begin setup", and a Battle name can be entered
  2. Begin setup shows BATTLE SETUP; toolbar modes, undo/redo, Grid/Snap and the Board, Structures and Objects rail buttons disable, and the inspector hides
  3. Record whether "Save board" stays enabled during setup and what it saves (observation)
- **Status:** NOT RUN
- **Result:** —

### M14-02 — Ground deployment
- **Tests:** Arming placement and placement validation.
- **Precondition:** Setup begun; Deploy tab.
- **Related:** L08-02
- **Checks:**
  1. Selecting a roster entry and pressing "Arm placement" shows the ghost token with CLICK TO DEPLOY, and a click deploys it
  2. Off-board, on a solid structure and overlapping positions show their placement errors and deploy nothing; Esc cancels
  3. Clicking a placed token selects it, and the readiness list counts down to Ready as units deploy
- **Status:** NOT RUN
- **Result:** —

### M14-03 — Elevated deployment and live unit edits
- **Tests:** Platforms, ground layers, facing, stats and reserve.
- **Precondition:** Setup with a platform and woods on the board.
- **Related:** L08-03
- **Checks:**
  1. A unit deploys onto a platform at its height, and onto woods, water or road
  2. Live facing, Rotate unit 90° and per-stat fields change the unit, and the library profile stays unchanged
  3. "Return to reserve" removes the unit from the board and readiness updates
- **Status:** NOT RUN
- **Result:** —

### M14-04 — Setup files and leaving setup
- **Tests:** Saving, restoring, exporting and importing setups.
- **Precondition:** Partially deployed setup.
- **Related:** L08-01
- **Checks:**
  1. Save setup lists the setup under Saved setups, and Restore saved setup returns its deployment
  2. Export downloads the setup JSON; Import accepts it and refuses a malformed file with a message
  3. "Back to board editor" shows "Battle paused. Resume to continue deployment.", and "Resume current setup" restores it
- **Status:** NOT RUN
- **Result:** —

### M14-05 — Rules and play configuration
- **Tests:** Battle rules fields and Start battle gating.
- **Precondition:** Setup; Rules & play tab.
- **Related:** L08-04
- **Checks:**
  1. Health, Armor and Movement stat selects, Turn structure options and the numeric rule fields accept values within their limits
  2. Attack and Hacking mechanic, Objective, Points to win and Seed accept values
  3. Start battle with undeployed units or only one team is refused with a readable message; with everything valid it starts LIVE BATTLE
- **Status:** NOT RUN
- **Result:** —

### M14-06 — Rule configuration dialogs
- **Tests:** The initiative, reaction, recovery, resource-cost and action-economy dialogs.
- **Precondition:** Setup; Rules & play tab; a non-health resource stat exists.
- **Related:** L09-03, L09-04
- **Checks:**
  1. Configure initiative (Initiative units mode) saves stat and direction, and Save needs a stat
  2. Configure reactions (1–10 per round), resource recovery and resource costs each save, cancel and close with Esc
  3. Configure action economy saves allowance source, actions per activation and seven AP costs, and the summaries reflect saved values
- **Status:** NOT RUN
- **Result:** —

### M14-07 — Advanced movement and terrain checks (setup)
- **Tests:** The setup-only spatial panel.
- **Precondition:** Setup with deployed units, a doorway, a terminal and a platform.
- **Related:** L10-01, L10-02, L10-03
- **Checks:**
  1. Movement settings save; Move selected unit picks a destination on the board, previews Legal or Blocked with cost, and Confirm movement moves it
  2. "Check visibility" returns Visible or Obstructed, range and cover with sight rays drawn
  3. Door open, close, lock and unlock, terminal use, terrain damage and restore, terrain behaviour fields and access links add/remove all apply (record the stale "next batch" hint)
- **Status:** NOT RUN
- **Result:** —

## B15 — Live battle: turns, actions and outcomes

### M15-01 — Live battle locks, leaving and resuming
- **Tests:** Entering and leaving a live battle.
- **Precondition:** Valid setup started as a live battle.
- **Related:** L09-06
- **Checks:**
  1. The badge reads LIVE BATTLE, editing controls stay locked, and Esc and Ctrl shortcuts do not edit the board
  2. "Back to board editor" and the floating "Return to board editing" restore the original editor board with "Battle paused. Original editor board restored."
  3. The Battle panel then shows SAVED BATTLE READY, and "Resume battle" returns to the same round and state
- **Status:** NOT RUN
- **Result:** —

### M15-02 — Whole-team turns and attacks
- **Tests:** Selecting units and targets, attacking, AP and ending turns.
- **Precondition:** Live battle, Whole team mode, enemies in range.
- **Related:** L09-01
- **Checks:**
  1. Active unit and Target selects work; Ranged attack resolves through the bridge with dice, damage and AP shown in Latest event
  2. The Action costs table shows AP and affordability; a unit out of AP or out of range cannot attack, with a readable reason
  3. End turn passes play to the other team, and a new round starts when play wraps
- **Status:** NOT RUN
- **Result:** —

### M15-03 — Alternating units and squads
- **Tests:** The activation-based turn modes.
- **Precondition:** Battle started in Alternating units, then Alternating squads.
- **Related:** L09-02
- **Checks:**
  1. Activate unit and Activate squad activate only eligible candidates, and Completed/Waiting counts update
  2. End activation forfeits remaining AP and passes to the next team's candidates
  3. Acting with a non-active unit is refused with "That unit is not in the active group." or a similar reason
- **Status:** NOT RUN
- **Result:** —

### M15-04 — Initiative units
- **Tests:** The initiative queue.
- **Precondition:** Initiative stat configured; battle started in Initiative units.
- **Related:** L09-03
- **Checks:**
  1. The Initiative queue shows each unit with Score and State (Active, Next, Waiting, Done)
  2. Queue row select buttons select that unit, and only the Active or Next unit can activate
  3. A new round re-rolls the order, and eliminated units show "Eliminated"
- **Status:** NOT RUN
- **Result:** —

### M15-05 — Manual dice entry
- **Tests:** Manual rolls for combat actions.
- **Precondition:** Live battle with an attack available.
- **Related:** S1
- **Checks:**
  1. Rolls entered in Manual dice entry are used by the next attack, and Latest event shows Manual dice
  2. Too few, extra, out-of-range and non-numeric rolls are refused with readable messages, and the battle state is unchanged
  3. Record whether the Rolls value persists and is reused by the following action (observation)
- **Status:** NOT RUN
- **Result:** —

### M15-06 — Movement in battle
- **Tests:** Previewing and committing moves.
- **Precondition:** Live battle; unit with AP; terrain on the path.
- **Related:** L10-01
- **Checks:**
  1. "Pick on board" then "Preview move" draws a green legal or red blocked path with its cost
  2. Commit move moves the unit and spends AP; a blocked move cannot commit and leaves the state unchanged
  3. Esc cancels picking, and entering dangerous terrain applies its damage
- **Status:** NOT RUN
- **Result:** —

### M15-07 — Reactions
- **Tests:** Reaction windows opened by attacks or movement.
- **Precondition:** Reactions enabled; enemy with ranged weapon and ammunition.
- **Related:** L09-05
- **Checks:**
  1. An attack or move opens "Pending reaction" naming the responder, weapon and remaining reactions
  2. "Return fire" resolves a reaction attack, and "Pass reaction" logs "Reaction passed."; other actions are refused while it is pending
  3. Save with a pending reaction, reload, and Load saved battle restores the same pending decision
- **Status:** NOT RUN
- **Result:** —

### M15-08 — Terrain and objective actions
- **Tests:** Hack, Interact, Capture and Damage terrain.
- **Precondition:** Live battle near a terminal, a doorway and an objective.
- **Related:** L10-02; S3
- **Checks:**
  1. Hack near a terminal resolves a check, and Interact with each door operation changes the door
  2. "Damage terrain" damages the chosen terrain, and illegal attempts show their refusal messages
  3. Capture either scores or gives an actionable reason (record behaviour with and without an Objective chosen)
- **Status:** NOT RUN
- **Result:** —

### M15-09 — Casualties and victory display
- **Tests:** Elimination and the finished-battle state.
- **Precondition:** Live battle where a unit can be reduced to 0 health.
- **Related:** S5
- **Checks:**
  1. A unit at 0 health disappears from the board, shows ELIMINATED, and is removed from the target list
  2. When a team wins, "Winner: …" shows in the outcome, and the message line names the same team (record id versus name)
  3. After the finish, action buttons, Pause and Run automation are disabled while Save, Export and Reset scenario snapshot stay available
- **Status:** NOT RUN
- **Result:** —

### M15-10 — Event logs, pause, save and export
- **Tests:** Battle logs and battle-file controls.
- **Precondition:** Live battle with several events.
- **Related:** L09-06
- **Checks:**
  1. Latest event lists dice, range and cover details; "Full event log" search filters with an "X of N events" count and "No events match your search."
  2. Pause and Resume toggle the status, and actions are refused while paused
  3. Save, a reload, and "Load saved battle" restore the exact state; "Recover previous quick save" and Export (`nexus-battle.json`) work
- **Status:** NOT RUN
- **Result:** —

### M15-11 — Round limit and points to win
- **Tests:** Whether the configured end conditions actually end the battle.
- **Precondition:** Small battle; Round limit 2; Points to win set, with and without an Objective.
- **Related:** S2
- **Checks:**
  1. Play past round 2 and record whether the battle ends at the Round limit
  2. With an Objective chosen, reaching Points to win ends the battle with that team winning
  3. Without an Objective chosen, record what Points to win does
- **Status:** NOT RUN
- **Result:** —

## B16 — Scenario, objectives, reserves and authored systems

### M16-01 — Reference battles load
- **Tests:** The three shipped reference battles.
- **Precondition:** Battle panel → Demos and saved battles → Reference battles.
- **Related:** L16-01..03
- **Checks:**
  1. Summed roll-over, Success pool and Opposed roll-under each load as a live battle with their turn mode
  2. The Scenario / terrain / objectives section shows the package, scenario, hazard and link counts
  3. With "Configure both teams for automation" ticked, both teams load as automated and paused
- **Status:** NOT RUN
- **Result:** —

### M16-02 — Objective interactions and scoring
- **Tests:** Capture, hold, contest, pickup, drop and deliver.
- **Precondition:** Reference battle with capture and deliver objectives.
- **Related:** L12-01
- **Checks:**
  1. Each objective shows its operation buttons, and disabled buttons show the reason
  2. Pickup, then moving and delivering, updates the carried or dropped label and the delivered status
  3. Scores change once per allowed boundary, matching the event log; contesting shows "Contested."
- **Status:** NOT RUN
- **Result:** —

### M16-03 — Objective checks and objective manual dice
- **Tests:** The pending objective check, including the PHASE2-QUICKSTART walkthrough.
- **Precondition:** Battle with an objective that requires a check.
- **Related:** S1
- **Checks:**
  1. Interacting opens "Pending objective check", and other actions are refused with "Resolve the pending objective check first."
  2. Following PHASE2-QUICKSTART (Objective manual dice 6, Resolve objective check) produces the documented result (record whether the check used the entered dice)
  3. Save while the check is pending, reload and load; the pending decision is retained
- **Status:** NOT RUN
- **Result:** —

### M16-04 — Reserves and reinforcement
- **Tests:** Reserve deployment controls and validation.
- **Precondition:** Reference battle with Cyan Scout #2 in manual reserve.
- **Related:** L12-03
- **Checks:**
  1. The Reserve unit and entry zone selects, and "Pick reserve position on board", preview a position
  2. Confirm reserve deployment places the unit; an out-of-zone or blocked position is refused with its reason
  3. Deploying out of turn or with a pending action shows its unavailable reason; "Attempt automatic reserve entry" works when allowed
- **Status:** NOT RUN
- **Result:** —

### M16-05 — Hazards, environment and terrain links
- **Tests:** Scenario terrain effects in play.
- **Precondition:** Reference battle with "Hazard strip" and terrain links.
- **Related:** L10-05
- **Checks:**
  1. Moving onto the Hazard strip applies 1 damage, logged with hazard details
  2. The environment summary and the Hazard zones and Terrain links lists match the loaded package
  3. A linked-terrain trigger (hack or interact) applies its link, and an invalidating link is refused with its message
- **Status:** NOT RUN
- **Result:** —

### M16-06 — Scenario reset and ending a battle
- **Tests:** Resetting and manually ending scenarios.
- **Precondition:** Reference battle in progress.
- **Related:** L12-02
- **Checks:**
  1. "Reset scenario snapshot" restarts from the frozen setup and seed
  2. "End battle with current scores" ends the battle with a role=status outcome reason
  3. Both are disabled while an objective check is pending, as appropriate
- **Status:** NOT RUN
- **Result:** —

### M16-07 — Game system package authoring
- **Tests:** The "Game system and advanced rules" dialog.
- **Precondition:** Setup; Rules & play → "Author actions, effects and advanced rules".
- **Related:** L11-01, L11-05
- **Checks:**
  1. Visit every tab (system through scenario / terrain) and record the control inventory for each
  2. Invalid Expert JSON shows "Invalid JSON. Last valid value is retained.", and Save system with valid changes persists after a reload
  3. Duplicate package, Export, Import (valid, and malformed refused) and "Disable linked Phase 2 package" behave as labelled
- **Status:** NOT RUN
- **Result:** —

### M16-08 — Authored actions, interrupts and areas
- **Tests:** Playing authored actions in a live battle.
- **Precondition:** Live battle using the default authored package.
- **Related:** L11-02, L11-04
- **Checks:**
  1. Authored action and target selects list the legal options, and Execute resolves one (for example Support, or Override with a check)
  2. A Pending interrupt (Counter-shot) shows responder controls, and "Resolve reaction" and "Pass" complete it
  3. A Pending area resolution steps through "Resolve next target", and "Show template on board" draws the area
- **Status:** NOT RUN
- **Result:** —

### M16-09 — Resources, equipment, sequences and advanced movement
- **Tests:** The remaining authored-system play controls.
- **Precondition:** Live battle using the default authored package.
- **Related:** L11-03, L10-04
- **Checks:**
  1. Grant, Drain, Transfer and Rest / recover change pools, with ledger entries; Use item, Reload and Select change charges and ammunition
  2. "Start sequence against selected target", Record dice and Resolve current step complete a sequence, and the morale buttons change the morale state
  3. Climb, Jump, Flight and Disengage preview and commit, and Push, Pull and Retreat forced movement preview and apply
- **Status:** NOT RUN
- **Result:** —

## B17 — Battle saves, imports and recovery

### M17-01 — Portable saves
- **Tests:** IndexedDB portable saves and exports.
- **Precondition:** Live battle started from the UI (it has a Phase 2 package).
- **Related:** L08-05
- **Checks:**
  1. Save portable battle, then Load portable battle, restores the exact state
  2. After a second save, "Recover previous portable save" restores the earlier state
  3. "Export portable battle" downloads `.nexus.phase2.json`, and "Export scenario template" downloads the bundle without the runtime
- **Status:** NOT RUN
- **Result:** —

### M17-02 — Importing battles
- **Tests:** Import battle routes and rejections.
- **Precondition:** Exported runtime JSON and a portable bundle available.
- **Related:** L08-05, L16-05
- **Checks:**
  1. Import battle accepts a runtime JSON and a Phase 2 bundle; a template-only bundle starts with seed 42
  2. A malformed file, a wrong schema and a mismatched bundle are refused with readable messages
  3. The current battle is unchanged after every rejected import
- **Status:** NOT RUN
- **Result:** —

### M17-03 — Editor board safety around battles
- **Tests:** Editor work survives entering, reloading and leaving battles.
- **Precondition:** Distinctive editor board (screenshot reference); a battle to start.
- **Related:** S7, S8
- **Checks:**
  1. Starting a live battle and leaving restores the editor board exactly
  2. Reload during a live battle, then leave; record whether the editor board matches the pre-battle reference
  3. After returning, edit the board, start and leave another battle; record whether those edits survive
- **Status:** NOT RUN
- **Result:** —

### M17-04 — Switching between battles
- **Tests:** Loading a different battle clears stale selections.
- **Precondition:** Reference battle with an enemy target selected; a saved custom battle.
- **Related:** Phase 3 repair #4 retest
- **Checks:**
  1. Loading the saved custom battle with an enemy target selected shows the custom board and units with no blank screen
  2. Target and cover inspection reset for the new battle, with no console errors
  3. The original move log of the custom battle is intact
- **Status:** NOT RUN
- **Result:** —

## B18 — Automated players

### M18-01 — Policy controls
- **Tests:** Per-team automation settings and their validation.
- **Precondition:** Live battle (default package); both teams human initially.
- **Related:** L13-01
- **Checks:**
  1. Each team switches between Human and Automated, and the behaviour settings (objectives, aggression, caution, preferences, priorities) accept values within their limits
  2. A missing morale or rally check or retreat distance shows the reason automation cannot run, and binding them clears it
  3. Invalid step or round limits show "Invalid automation limits or state.", and valid policies survive a save and reload
- **Status:** NOT RUN
- **Result:** —

### M18-02 — Running and pausing automation
- **Tests:** Paced automated play and its explanations.
- **Precondition:** Both teams automated with required bindings.
- **Related:** L13-02
- **Checks:**
  1. "Run automation" at 1 second, 0.5 seconds and Fast advances decisions, and the status shows steps and the decision owner
  2. "Pause automation" stops after the in-flight action, and manual controls behave consistently while it runs
  3. Decision explanations and "Rejected alternatives" list reasons, seed and check index
- **Status:** NOT RUN
- **Result:** —

### M18-03 — Automation limits and outcomes
- **Tests:** Caps, waiting states and completion.
- **Precondition:** Automated battle; one run with a human team.
- **Related:** L13-03
- **Checks:**
  1. A small step limit stops with "Automation limit reached; this is not a victory."
  2. With one human team, automation shows "Waiting for human team …" at that team's decision
  3. An uncapped run reaches finished with a winner, or a stalled or unsupported outcome with a readable reason
- **Status:** NOT RUN
- **Result:** —

### M18-04 — Human takeover and persistence
- **Tests:** Mixing manual play with automation.
- **Precondition:** Automation running.
- **Related:** L13-04; S4
- **Checks:**
  1. A manual action pauses automation; after changing control, Run resumes from the new state
  2. Save and reload restore automation as paused with "Saved automation restored paused. Resume explicitly."
  3. Record whether closing or switching away from the Battle panel pauses running automation (observation)
- **Status:** NOT RUN
- **Result:** —

## B19 — Simulation batches, replay and experiments

### M19-01 — Creating a batch
- **Tests:** Batch form validation.
- **Precondition:** Live battle with every team automated.
- **Related:** L14-01
- **Checks:**
  1. "Save new batch" with a name, seeds 1,2,3, 1 worker, 0 ms delay and 60 s limit saves with "Batch saved. Start it when ready."
  2. Empty or duplicate seeds, more than 100 seeds, 5 workers, a 6000 ms delay and a 0 s limit are each refused with the limits message
  3. With a human team, batch creation is refused with "Configure an automated policy for every team…"
- **Status:** NOT RUN
- **Result:** —

### M19-02 — Running and cancelling a batch
- **Tests:** Batch execution through the Python bridge.
- **Precondition:** Saved small batch.
- **Related:** L14-02
- **Checks:**
  1. "Start / resume batch" runs each seed with runner progress messages and per-run statuses
  2. "Cancel batch" stops with "Cancelled at the last committed action.", and Start / resume continues the unfinished runs
  3. Editing the board during execution does not change the frozen run scenarios
- **Status:** NOT RUN
- **Result:** —

### M19-03 — Batch persistence and recovery
- **Tests:** Batches across reloads and tabs.
- **Precondition:** A batch with completed and unfinished runs.
- **Related:** L14-03
- **Checks:**
  1. After a reload the batch and completed runs remain, and unfinished runs resume explicitly
  2. Starting a batch while another tab runs one shows "A simulation batch is running in another tab."
  3. Completed runs are never re-run or lost during recovery
- **Status:** NOT RUN
- **Result:** —

### M19-04 — Batch results, drill-down and archives
- **Tests:** Run details, opening runs and batch files.
- **Precondition:** Batch with finished runs.
- **Related:** L14-04, L14-05
- **Checks:**
  1. The wins summary and per-run details (seed, status, actions, rounds, checks) are consistent
  2. "Open run on board" loads that checkpoint as a live battle, and returning is safe
  3. "Export batch records" downloads the batch; Import simulation archive accepts it and refuses malformed or duplicate archives without data loss
- **Status:** NOT RUN
- **Result:** —

### M19-05 — Replay dialog
- **Tests:** Replaying a recorded battle.
- **Precondition:** Finished run with recorded actions.
- **Related:** L15-01, L15-02
- **Checks:**
  1. "Replay recorded battle" opens "Battle replay"; Previous, Next, Play and Pause, speed, round select and the action slider step through the frames
  2. Each frame shows the actor, team, reason, events and check details, and the recorded board shows movement, targets and casualties
  3. Replay does not change the live battle or editor, and close or Esc returns to the previous state
- **Status:** NOT RUN
- **Result:** —

### M19-06 — Creating a controlled experiment
- **Tests:** Experiment form and validation.
- **Precondition:** Live battle with automated teams.
- **Related:** L15-03
- **Checks:**
  1. "Save controlled experiment" saves a Battle rule change (for example damage 1 → 2) with matched seeds
  2. Unit profile stat and Weapon changes show their field selects and save valid values
  3. No change, a non-finite value, or a missing profile or weapon is refused with its message
- **Status:** NOT RUN
- **Result:** —

### M19-07 — Experiment runs and results
- **Tests:** Running the pair, comparing and exporting.
- **Precondition:** Saved controlled experiment.
- **Related:** L15-04, L15-05; S6
- **Checks:**
  1. Run baseline and Run variant complete (Stop runs halts one), and "Compare saved results" shows completed and excluded pairs and a metrics table
  2. The wins/CI, distributions, exclusions and per-seed replay buttons open; heatmap version, activity and elevation selects change the SVG
  3. A heatmap trace button opens replay at the listed action per PHASE3-QUICKSTART (record the actual position); Export analysis JSON and CSV and Export reproducible experiment download
- **Status:** NOT RUN
- **Result:** —

## B20 — End-to-end journeys

### M20-01 — Summed roll-over journey
- **Tests:** A full reference game from load to replay.
- **Precondition:** Fresh load of the Summed roll-over reference.
- **Related:** L16-01
- **Checks:**
  1. The reference loads, and its authored rules are inspectable
  2. Play mixes manual and automated actions to a declared terminal state
  3. Save and reload, run a small batch from it, and replay one run
- **Status:** NOT RUN
- **Result:** —

### M20-02 — Success-pool journey
- **Tests:** A full reference game from load to replay.
- **Precondition:** Fresh load of the Success pool reference.
- **Related:** L16-02
- **Checks:**
  1. The reference loads, and a manual attack shows the success-pool dice and success count
  2. Play reaches a declared terminal state
  3. Save and reload, run a small batch, and replay one run
- **Status:** NOT RUN
- **Result:** —

### M20-03 — Opposed roll-under journey
- **Tests:** A full reference game from load to replay.
- **Precondition:** Fresh load of the Opposed roll-under reference.
- **Related:** L16-03
- **Checks:**
  1. The reference loads in initiative order, and a manual attack shows the actor and opponent rolls
  2. Play reaches a declared terminal state
  3. Save and reload, run a small batch, and replay one run
- **Status:** NOT RUN
- **Result:** —

### M20-04 — Designer journey from scratch
- **Tests:** The whole designer loop using only newly authored content.
- **Precondition:** New blank board; no test content used.
- **Related:** PHASE3-MANUAL-ACCEPTANCE designer journey
- **Checks:**
  1. Author a board with structures and an objective, a stat, two profiles, two teams and a mechanic, all through the UI
  2. Deploy both teams, play to a custom victory, and save and reload the battle
  3. Return to the editor; the authored board and library content are intact
- **Status:** NOT RUN
- **Result:** —

## B21 — Responsive, accessibility, resilience and final report

### M21-01 — Responsive widths
- **Tests:** Layout at desktop and compact sizes.
- **Precondition:** Populated board; a selection and a panel available.
- **Related:** L17-01; S10
- **Checks:**
  1. At 1440 × 900, 1200 × 800, 1024 × 720, 900 × 700, 768 × 600 and 1024 × 480, every panel's controls stay reachable without clipping
  2. "Edit selection" shows at 1100 px or less, and "Board info" at 900 px or less; readouts collapse as designed
  3. Record that the mode button names change at 1200 px or less, and that a viewport resize resets camera zoom and pan (observations)
- **Status:** NOT RUN
- **Result:** —

### M21-02 — Accessibility and visual states
- **Tests:** Names, focus, announcements and motion.
- **Precondition:** All major views available.
- **Related:** L17-02
- **Checks:**
  1. Icon-only buttons have accessible names, and disabled controls expose a reason where the UI provides one
  2. Dialogs trap focus and return it on close, and validation errors are announced through role=alert or role=status
  3. Emulated reduced motion turns off camera damping; this is not a full accessibility certification
- **Status:** NOT RUN
- **Result:** —

### M21-03 — Dense board responsiveness
- **Tests:** Editing performance on a large, busy board.
- **Precondition:** 120 × 120 board with 100+ structures built through duplication or import.
- **Related:** L17-03, X10.3, X10.5
- **Checks:**
  1. Counts in panels and readouts stay correct with 100+ structures
  2. Selecting, moving, marquee and camera navigation respond without visible stalls (record long tasks if seen)
  3. Save, reload and export complete on the dense board
- **Status:** NOT RUN
- **Result:** —

### M21-04 — 3D workspace failure boundary (fault injection)
- **Tests:** The WebGL error boundary.
- **Precondition:** A browser launched with WebGL disabled; BLOCKED if the harness cannot provide one.
- **Checks:**
  1. With WebGL unavailable the app shows "The 3D workspace could not start" instead of a blank page
  2. "Reload workspace" is present and the rest of the UI stays usable
- **Status:** NOT RUN
- **Result:** —

### M21-05 — Simulation bridge unavailable (fault injection)
- **Tests:** Behaviour when dice checks cannot reach Python.
- **Precondition:** Live battle; `/api/simulation/*` requests failed or aborted through recorded route interception.
- **Related:** S11
- **Checks:**
  1. With the bridge returning 503, an attack shows the runtime-unavailable message and the battle state is unchanged
  2. With the request aborted, record the message shown ("Failed to fetch" versus friendly text)
  3. After restoring the bridge the same action succeeds with no stuck busy state
- **Status:** NOT RUN
- **Result:** —

### M21-06 — Control inventory reconciliation and final report
- **Tests:** Nothing is left untested silently.
- **Precondition:** All other missions attempted.
- **Related:** L17-04, L17-05
- **Checks:**
  1. Compare each panel and dialog's inventory against the completed missions, and append a mission for every uncovered control found
  2. Every FAILED item has reproduction steps and evidence; every BLOCKED item names its blocker
  3. The final summary lists PASSED, FAILED, BLOCKED and NOT RUN counts, the tested commit, the browser, and the retest queue
- **Status:** NOT RUN
- **Result:** —
