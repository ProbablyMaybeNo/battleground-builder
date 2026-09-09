# Test registry

> Generated from `registry.json` by `scripts/generate-docs.mjs`. Do not edit by hand.

**25 missions** — 9 CRITICAL, 12 HIGH, 4 MEDIUM

Mission IDs are permanent. A mission is never renumbered, and a retired mission keeps its ID rather than freeing it for reuse, so that run history stays comparable across commits.

## Tiers

| Tier | Missions | Purpose |
| --- | --- | --- |
| `smoke` | 7 | Fastest confidence check: the application loads, a board can be built, and work survives a reload. Run after every fix. |
| `core` | 22 | The full board-editor, persistence and history surface. Run before accepting any retest. |
| `full` | 25 | Every QA mission plus the inherited Vitest, Python and e2e suites. Run at milestones and after any battle-runtime change. |

## Index

| ID | Mission | System | Severity | Tiers | Spec |
| --- | --- | --- | --- | --- | --- |
| `BRD-001` | Create a 36x36 inch board and confirm the 1 inch grid and coordinate system | Board | CRITICAL | smoke, core, full | `missions/brd.spec.ts` |
| `BRD-002` | Board dimension bounds are enforced and the grid follows non-square boards | Board | HIGH | core, full | `missions/brd.spec.ts` |
| `BLD-001` | Right-drag builds an exact snapped footprint with a live size readout | Build | CRITICAL | smoke, core, full | `missions/bld.spec.ts` |
| `BLD-002` | Overlapping placement is rejected and edge-to-edge placement is allowed | Build | HIGH | core, full | `missions/bld.spec.ts` |
| `STR-001` | Full structure edit lifecycle: select, move, resize, recolour, opacity, delete | Structures | CRITICAL | smoke, core, full | `missions/str.spec.ts` |
| `STR-002` | Change structure floor, close, reopen: floor persists and height equals floors times three | Structures | HIGH | core, full | `missions/str.spec.ts` |
| `STR-003` | Join two touching buildings preserves the footprint and attached elements | Structures | MEDIUM | core, full | `missions/str.spec.ts` |
| `ELM-001` | Add doorway, window, access point and wall; all four are stored in the model | Elements | HIGH | core, full | `missions/elm.spec.ts` |
| `ELM-002` | An opening attached to an interior wall stays attached when the wall moves | Elements | HIGH | core, full | `missions/elm.spec.ts` |
| `MRK-001` | Place all five marker kinds including a multi-cell deployment zone | Objects | HIGH | core, full | `missions/mrk.spec.ts` |
| `SEL-001` | Selection works across structures and markers and empty space deselects | Selection | HIGH | core, full | `missions/sel.spec.ts` |
| `HIS-001` | Undo and redo across a mixed operation sequence return exact prior states | History | CRITICAL | smoke, core, full | `missions/his.spec.ts` |
| `HIS-002` | Copy, cut and paste round-trip preserves geometry and child elements | History | MEDIUM | core, full | `missions/his.spec.ts` |
| `PER-001` | Save board, reload the page, board is identical | Persistence | CRITICAL | smoke, core, full | `missions/per.spec.ts` |
| `PER-002` | Export JSON, start a new board, import, board is identical | Persistence | CRITICAL | smoke, core, full | `missions/per.spec.ts` |
| `PER-003` | Malformed and out-of-spec board JSON is rejected with a readable error | Persistence | HIGH | core, full | `missions/per.spec.ts` |
| `CAM-001` | Orbit, pan, zoom and reset never mutate board data | Camera | HIGH | core, full | `missions/cam.spec.ts` |
| `DEP-001` | Deploy units from the content library into the battle setup | Deployment | HIGH | full | `missions/dep.spec.ts` |
| `SIM-001` | An eliminated unit cannot act and leaves the activation queue | Battle | CRITICAL | full | `missions/sim.spec.ts` |
| `SIM-002` | Save and resume mid-activation preserves action points, health and pending state | Battle | CRITICAL | full | `missions/sim.spec.ts` |
| `VIS-001` | A structure is actually drawn at the board coordinates it was placed at | Rendering | CRITICAL | smoke, core, full | `missions/vis.spec.ts` |
| `VIS-002` | A structure colour change is actually visible on the board | Rendering | HIGH | core, full | `missions/vis.spec.ts` |
| `VIS-003` | A placed marker is actually drawn on the board | Rendering | HIGH | core, full | `missions/vis.spec.ts` |
| `UI-001` | Workspace mode indicator and hint are fully readable at desktop widths | Workspace UI | MEDIUM | core, full | `missions/ui.spec.ts` |
| `UI-002` | Board readouts, status bar and quick tools stay on screen at desktop widths | Workspace UI | MEDIUM | core, full | `missions/ui.spec.ts` |

## Missions

### Board

#### BRD-001 — Create a 36x36 inch board and confirm the 1 inch grid and coordinate system

- **System:** Board
- **Severity:** CRITICAL
- **Tiers:** smoke, core, full
- **Spec:** `testing/missions/brd.spec.ts`
- **Covers:** README DoD 2, README DoD 3

**Purpose.** The grid is the coordinate system the simulation queries. If board dimensions and grid cells disagree, every downstream position is wrong.

**Preconditions**

- Application loads
- Browser storage available

**Steps**

1. Open the application
2. Open the Board panel
3. Set width to 36 and depth to 36
4. Create a blank board
5. Toggle grid visibility off and on
6. Toggle grid snapping off and on
7. Build a 1x1 structure at a known grid coordinate

**Expected result.** Persisted board reports width 36 and depth 36 with an empty object set. Grid visibility and snap toggles persist to the model. A structure drawn at grid cell (5,5) is stored at exactly x=5, y=5 with a 1x1 footprint.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### BRD-002 — Board dimension bounds are enforced and the grid follows non-square boards

- **System:** Board
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/brd.spec.ts`
- **Covers:** README DoD 2

**Purpose.** parseBoard accepts 4-120 inch integer dimensions. The editor must not be able to create a board its own validator would reject.

**Preconditions**

- Application loads

**Steps**

1. Create a 48x24 board
2. Confirm the persisted model and that it survives a reload
3. Attempt dimensions below and above the documented 4-120 range
4. Confirm the resulting board is still within range

**Expected result.** A 48x24 board persists and reloads intact. Out-of-range dimensions never reach the model; the stored board always satisfies 4 <= width,depth <= 120 as integers.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Build

#### BLD-001 — Right-drag builds an exact snapped footprint with a live size readout

- **System:** Build
- **Severity:** CRITICAL
- **Tiers:** smoke, core, full
- **Spec:** `testing/missions/bld.spec.ts`
- **Covers:** README DoD 5, README DoD 6, README DoD 7, README DoD 8, README DoD 9, README DoD 10

**Purpose.** The primary creation gesture. A footprint that does not match the drag makes the editor untrustworthy for tactical design.

**Preconditions**

- Blank 36x36 board
- Top-down camera

**Steps**

1. Enter Build mode
2. Right-drag across a known 6x8 inch region
3. Read the live dimension readout mid-drag
4. Release
5. Repeat for a second structure type

**Expected result.** The readout shows 6 x 8 inches during the drag. The persisted structure has the exact origin and a 6x8 footprint, and structure count increments by one per drag.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### BLD-002 — Overlapping placement is rejected and edge-to-edge placement is allowed

- **System:** Build
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/bld.spec.ts`

**Purpose.** Overlap rules define occupancy for the simulation. A silently accepted overlap corrupts line-of-sight and movement queries.

**Preconditions**

- Blank 36x36 board
- Top-down camera

**Steps**

1. Build a building
2. Attempt to build a second building overlapping the first
3. Confirm the rejection and its message
4. Build a second building sharing an edge
5. Confirm it is accepted

**Expected result.** The overlapping attempt creates nothing and surfaces a readable refusal. The edge-to-edge attempt is accepted, leaving exactly two structures.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Structures

#### STR-001 — Full structure edit lifecycle: select, move, resize, recolour, opacity, delete

- **System:** Structures
- **Severity:** CRITICAL
- **Tiers:** smoke, core, full
- **Spec:** `testing/missions/str.spec.ts`
- **Covers:** README DoD 13, README DoD 14, README DoD 15, README DoD 16, README DoD 17, README DoD 18, README DoD 20, README DoD 21

**Purpose.** These are the core editor operations named as required functionality in the brief.

**Preconditions**

- Seeded board with one known building

**Steps**

1. Select the structure
2. Change position X through the inspector
3. Change footprint width
4. Change colour
5. Change opacity
6. Duplicate
7. Delete the duplicate

**Expected result.** Every edit is reflected exactly in the persisted model, the duplicate is a distinct id in free space, and deletion removes only the duplicate.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### STR-002 — Change structure floor, close, reopen: floor persists and height equals floors times three

- **System:** Structures
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/str.spec.ts`
- **Covers:** README DoD 19

**Purpose.** The workflow named in the QA brief. Building height is a validated invariant (height = floors * 3) that the simulation relies on for elevation.

**Preconditions**

- Seeded board with one known building at floor count 1

**Steps**

1. Select the structure
2. Increase floors from 1 to 2
3. Confirm geometry and model update
4. Close the structure panel
5. Reselect the structure
6. Confirm the floor count still reads 2

**Expected result.** Floors reads 2 and height is exactly 6 inches both immediately and after deselect/reselect, and the value survives a page reload.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### STR-003 — Join two touching buildings preserves the footprint and attached elements

- **System:** Structures
- **Severity:** MEDIUM
- **Tiers:** core, full
- **Spec:** `testing/missions/str.spec.ts`

**Purpose.** Join rewrites parent ids and re-bases element coordinates. A mistake here silently detaches doors and windows.

**Preconditions**

- Two edge-sharing buildings of equal floor count, each with a doorway

**Steps**

1. Select both buildings
2. Join them
3. Confirm one structure remains
4. Confirm total footprint area is unchanged
5. Confirm both doorways are still attached to the surviving structure

**Expected result.** One structure remains carrying both footprint parts, total area is unchanged, and both elements reference the surviving parent with their world positions preserved.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Elements

#### ELM-001 — Add doorway, window, access point and wall; all four are stored in the model

- **System:** Elements
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/elm.spec.ts`
- **Covers:** README DoD 22, README DoD 23, README DoD 24, README DoD 25

**Purpose.** The brief is explicit that these are real board elements the simulation will query, not decorative buttons.

**Preconditions**

- Seeded board with one known building

**Steps**

1. Select the building
2. Add a doorway on an edge
3. Add a window on an edge
4. Add an access point
5. Add a wall element
6. Reload the page

**Expected result.** Four elements persist with distinct ids, correct types, the correct parent id, a valid side, and a floor within the parent's floor count. All four survive reload.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### ELM-002 — An opening attached to an interior wall stays attached when the wall moves

- **System:** Elements
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/elm.spec.ts`

**Purpose.** reconcileWallAttachments is the most intricate invariant in the domain layer and the easiest to regress.

**Preconditions**

- Seeded board with a building containing an interior wall and an attached doorway

**Steps**

1. Confirm the doorway records a wallId
2. Move the parent structure
3. Confirm the doorway is still on the wall
4. Widen the wall
5. Confirm the doorway remains within the wall span

**Expected result.** The doorway keeps its wallId, stays co-linear with its wall, and remains inside the wall span through both operations. No validation error is raised.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Objects

#### MRK-001 — Place all five marker kinds including a multi-cell deployment zone

- **System:** Objects
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/mrk.spec.ts`
- **Covers:** README DoD 26, README DoD 27, README DoD 28, README DoD 29, README DoD 30, README DoD 31

**Purpose.** Markers carry objective, terminal and deployment semantics the simulation depends on.

**Preconditions**

- Blank 36x36 board
- Top-down camera

**Steps**

1. Enter Place mode
2. Place an objective, terminal, point of interest and loot cache
3. Drag a deployment zone across multiple grid cells
4. Rename one marker
5. Delete it and undo

**Expected result.** Five markers persist with correct types and unique ids. The objective is square (d equals w) per the model's own rule. The deployment zone spans more than one cell. Rename persists; delete then undo restores it.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Selection

#### SEL-001 — Selection works across structures and markers and empty space deselects

- **System:** Selection
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/sel.spec.ts`

**Purpose.** The brief requires one consistent selection model. Ambiguous selection makes every other editing test unreliable.

**Preconditions**

- Seeded board with one building and one marker

**Steps**

1. Click the structure and confirm its inspector opens
2. Click the marker and confirm the inspector switches
3. Click empty board space
4. Confirm the selection clears

**Expected result.** Each click selects exactly the intended object and shows the matching contextual panel; clicking empty space clears the selection and closes the inspector.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### History

#### HIS-001 — Undo and redo across a mixed operation sequence return exact prior states

- **System:** History
- **Severity:** CRITICAL
- **Tiers:** smoke, core, full
- **Spec:** `testing/missions/his.spec.ts`
- **Covers:** README DoD 32

**Purpose.** Undo is required functionality and is the safety net for every other editing operation.

**Preconditions**

- Blank 36x36 board

**Steps**

1. Record the empty board state
2. Perform a sequence of builds, edits and marker placements, snapshotting after each
3. Undo back to the start, comparing against each snapshot
4. Redo forward to the end, comparing again

**Expected result.** Every undo step reproduces the recorded prior state exactly, and every redo step reproduces the recorded forward state exactly.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### HIS-002 — Copy, cut and paste round-trip preserves geometry and child elements

- **System:** History
- **Severity:** MEDIUM
- **Tiers:** core, full
- **Spec:** `testing/missions/his.spec.ts`

**Purpose.** Clipboard operations duplicate ids and re-parent elements; errors here produce orphaned or shared-id elements.

**Preconditions**

- Seeded board with one building carrying a doorway

**Steps**

1. Select the building
2. Copy and paste
3. Confirm the pasted copy has new ids and its own doorway
4. Cut the copy
5. Confirm it and its element are removed
6. Paste again

**Expected result.** Paste produces a structure with a new id, identical footprint dimensions, and its own doorway with a new id parented to the copy. Cut removes both. All ids across the board remain unique.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Persistence

#### PER-001 — Save board, reload the page, board is identical

- **System:** Persistence
- **Severity:** CRITICAL
- **Tiers:** smoke, core, full
- **Spec:** `testing/missions/per.spec.ts`
- **Covers:** README DoD 33, README DoD 34

**Purpose.** Losing a board is the worst realistic failure in an editor.

**Preconditions**

- A populated board

**Steps**

1. Populate a board with structures, elements and markers
2. Save the board
3. Reload the page
4. Compare the restored board with the pre-reload board
5. Create a blank board and load the browser save

**Expected result.** The board after reload is deeply equal to the board before it, and loading the browser save after clearing restores the same board exactly.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### PER-002 — Export JSON, start a new board, import, board is identical

- **System:** Persistence
- **Severity:** CRITICAL
- **Tiers:** smoke, core, full
- **Spec:** `testing/missions/per.spec.ts`
- **Covers:** README DoD 33, README DoD 34, README DoD 35

**Purpose.** JSON export is the only portable copy a designer has; the round-trip must be lossless.

**Preconditions**

- A populated board

**Steps**

1. Populate a board
2. Export JSON to a file
3. Create a blank board
4. Import the exported file
5. Compare against the pre-export board

**Expected result.** The imported board is deeply equal to the exported board, including elements, markers, per-type styles and grid configuration.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### PER-003 — Malformed and out-of-spec board JSON is rejected with a readable error

- **System:** Persistence
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/per.spec.ts`

**Purpose.** parseBoard is the trust boundary for imported files. Accepting an invalid board would let corrupt state reach the simulation.

**Preconditions**

- Any board loaded

**Steps**

1. Import a file that is not JSON
2. Import valid JSON with an unsupported version
3. Import a board whose building height contradicts its floor count
4. Import a board with overlapping structures
5. Import a board with duplicate object ids

**Expected result.** Every invalid file is refused with a readable message and leaves the current board untouched. No invalid board reaches storage.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Camera

#### CAM-001 — Orbit, pan, zoom and reset never mutate board data

- **System:** Camera
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/cam.spec.ts`
- **Covers:** README DoD 4

**Purpose.** Camera input shares the canvas with build and select gestures. Navigation leaking into the model would corrupt boards during ordinary use.

**Preconditions**

- A populated board

**Steps**

1. Record the board state
2. Left-drag to orbit
3. Middle-drag to pan
4. Wheel to zoom
5. Apply each camera preset
6. Reset to isometric
7. Compare the board state

**Expected result.** The persisted board is byte-identical before and after all camera interaction, and the canvas still renders.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Deployment

#### DEP-001 — Deploy units from the content library into the battle setup

- **System:** Deployment
- **Severity:** HIGH
- **Tiers:** full
- **Spec:** `testing/missions/dep.spec.ts`

**Purpose.** The handover point between the board editor and the simulation. Positions established here feed every movement and range query.

**Preconditions**

- A board with a building and a platform
- An imported content library with two teams

**Steps**

1. Import a content library
2. Open the Battle panel and begin setup
3. Confirm board editing is locked during setup
4. Arm placement and confirm a blocked cell refuses deployment
5. Deploy a unit on free ground
6. Deploy a second unit onto the platform
7. Save the setup and reload

**Expected result.** Blocked cells refuse deployment while free cells accept it, deployed positions persist with the correct elevation, per-unit stat edits stay independent of the library profile, and the setup survives reload.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Battle

#### SIM-001 — An eliminated unit cannot act and leaves the activation queue

- **System:** Battle
- **Severity:** CRITICAL
- **Tiers:** full
- **Spec:** `testing/missions/sim.spec.ts`

**Purpose.** Named explicitly in the QA brief as a critical failure class. A dead unit that still acts invalidates every simulation result.

**Preconditions**

- Demo battle running with known unit health

**Steps**

1. Start the demo battle
2. Attack one enemy unit with manual dice until its health reaches zero
3. Confirm it is recorded as eliminated
4. Attempt to select and activate the eliminated unit
5. Advance to the next round
6. Confirm the eliminated unit is absent from the activation queue

**Expected result.** The unit reaches zero health, is recorded in the eliminated list, cannot be activated, and does not appear among activatable units in the following round.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### SIM-002 — Save and resume mid-activation preserves action points, health and pending state

- **System:** Battle
- **Severity:** CRITICAL
- **Tiers:** full
- **Spec:** `testing/missions/sim.spec.ts`

**Purpose.** The runtime claims complete pending-state preservation. If a resume silently refunds an action or a wound, simulation results are not reproducible.

**Preconditions**

- Demo battle running

**Steps**

1. Start the demo battle
2. Activate a unit and spend an action on a resolved attack
3. Pause and save
4. Reload the page
5. Load the saved battle
6. Compare the full runtime state
7. Resume and end the activation

**Expected result.** The runtime state after reload and load is deeply equal to the state at save, including spent actions, damaged health, round, turn index and activation record. Resuming continues rather than restarting the activation.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Rendering

#### VIS-001 — A structure is actually drawn at the board coordinates it was placed at

- **System:** Rendering
- **Severity:** CRITICAL
- **Tiers:** smoke, core, full
- **Spec:** `testing/missions/vis.spec.ts`
- **Covers:** README DoD 10

**Purpose.** Every data assertion in this suite would pass for a structure that is recorded correctly and rendered nowhere. This reads the pixels actually painted at a known board coordinate.

**Preconditions**

- Blank 36x36 board
- Top-down camera

**Steps**

1. Sample the empty board inside the target footprint and at a control cell
2. Build a 6x6 structure across known grid cells
3. Sample both points again
4. Delete the structure
5. Sample the footprint again

**Expected result.** The render changes materially inside the footprint and not at the control cell. After deletion the footprint returns to its empty-board appearance, leaving no ghost geometry.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### VIS-002 — A structure colour change is actually visible on the board

- **System:** Rendering
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/vis.spec.ts`
- **Covers:** README DoD 20

**Purpose.** Confirms an edit reaches the material, not just the data model. A stored colour that never repaints is invisible to data assertions.

**Preconditions**

- Seeded board with one known building
- Top-down camera

**Steps**

1. Sample the rendered structure
2. Select it
3. Change its colour to a strongly red hue
4. Sample again

**Expected result.** The rendered patch changes materially and becomes red-dominant, matching the recorded colour.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### VIS-003 — A placed marker is actually drawn on the board

- **System:** Rendering
- **Severity:** HIGH
- **Tiers:** core, full
- **Spec:** `testing/missions/vis.spec.ts`
- **Covers:** README DoD 26

**Purpose.** Markers carry objective and deployment semantics. One that is stored but not drawn is unusable for board design.

**Preconditions**

- Blank 36x36 board
- Top-down camera

**Steps**

1. Sample the empty board at the target cell
2. Place an objective there
3. Sample again

**Expected result.** The render changes materially at the marker position.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

### Workspace UI

#### UI-001 — Workspace mode indicator and hint are fully readable at desktop widths

- **System:** Workspace UI
- **Severity:** MEDIUM
- **Tiers:** core, full
- **Spec:** `testing/missions/ui.spec.ts`

**Purpose.** The brief requires that the active mode is always obvious and the user never has to guess what clicking or dragging will do. Text that is painted off-screen fails that regardless of what the DOM contains.

**Preconditions**

- Blank 36x36 board

**Steps**

1. Load the workspace at 1440x900
2. Measure the mode badge, hint and strip against the viewport and the navigation rail
3. Repeat at 1024x800

**Expected result.** The mode badge, hint and strip are wholly inside the viewport and none of them is obscured by the navigation rail, at both desktop widths.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

#### UI-002 — Board readouts, status bar and quick tools stay on screen at desktop widths

- **System:** Workspace UI
- **Severity:** MEDIUM
- **Tiers:** core, full
- **Spec:** `testing/missions/ui.spec.ts`
- **Covers:** README responsive design

**Purpose.** The persistent workspace chrome carries board dimensions, coordinates and the save state. If any of it is clipped the user loses the readouts the editor depends on.

**Preconditions**

- Blank 36x36 board

**Steps**

1. Load the workspace at 1440x900
2. Measure the readouts, quick tools, status bar and toolbar against the viewport
3. Check the document does not scroll horizontally
4. Repeat at 1024x800

**Expected result.** All four regions are wholly inside the viewport and unobscured, and the page never scrolls horizontally at desktop widths.

**Actual result / status.** Recorded per run in `testing/reports/RUN-XXXX.md`; this registry holds the specification, never a result.

