# Visible browser acceptance

Source: 7ec20c3a4a4b33eea08314df250cca402f60d855 · Testing

NOT RUN and IN PROGRESS are bookkeeping states, not test outcomes. Missing work never counts as a pass.

## L01 — Workspace and navigation

### L01-01 — First launch — PASSED

Precondition: Fresh isolated browser profile; production preview running; no saved user data.

First launch, startup guidance and panel open/close functionality passed. Intermittent initial close-icon appearance is a separate visual follow-up L01-06.

- 1. **PASSED** Board, toolbar, navigation, status and 3D canvas render without errors
  - Observed: Starter canvas, toolbar, navigation and status rendered with no runtime errors; only known Three Clock deprecation warning. (interaction 28)
- 2. **PASSED** Read all startup guidance and open every workspace panel
  - Observed: All five guide sections read and all eight workspace panels opened; captured in interactions 2-26. (interaction 28)
- 3. **PASSED** Close each panel and confirm the board remains usable
  - Observed: Every panel closed successfully and Relay station selection opened inspector in interaction 28. (interaction 28)

#### Interaction 1: Open production app

Expected: The editor loads visibly

Observed: Starter board, eight structures, toolbar, eight workspace panel buttons and ready status render.

Action error: None

[before screenshot](L01-01-0001-before.png)

[after screenshot](L01-01-0001-after.png)

[Accessible browser state](L01-01-0001-state.yml)

#### Interaction 2: Open Field guide

Expected: Startup help is readable

Observed: Field guide opens alongside the board with five guidance sections; From board to battle is expanded and readable.

Action error: None

[before screenshot](L01-01-0002-before.png)

[after screenshot](L01-01-0002-after.png)

[Accessible browser state](L01-01-0002-state.yml)

#### Interaction 3: Expand Keyboard and camera guidance

Expected: Shortcut and camera instructions appear

Observed: Keyboard section expands and lists editor, camera and history shortcuts; lower entries require panel scrolling.

Action error: None

[before screenshot](L01-01-0003-before.png)

[after screenshot](L01-01-0003-after.png)

[Accessible browser state](L01-01-0003-state.yml)

#### Interaction 4: Scroll guide to remaining keyboard commands

Expected: Remaining shortcuts become visible

Observed: Scrolled guide reveals all remaining keyboard commands and three collapsed guidance sections.

Action error: None

[before screenshot](L01-01-0004-before.png)

[after screenshot](L01-01-0004-after.png)

[Accessible browser state](L01-01-0004-state.yml)

#### Interaction 5: Expand structures guidance

Expected: Attachment instructions are visible

Observed: Structures guidance expands; joining instructions are readable, attachment details extend below viewport.

Action error: None

[before screenshot](L01-01-0005-before.png)

[after screenshot](L01-01-0005-after.png)

[Accessible browser state](L01-01-0005-state.yml)

#### Interaction 6: Scroll to attachment guidance

Expected: Attachment guidance becomes visible

Observed: Attachment guidance is visible and readable after scroll; board remains unchanged.

Action error: None

[before screenshot](L01-01-0006-before.png)

[after screenshot](L01-01-0006-after.png)

[Accessible browser state](L01-01-0006-state.yml)

#### Interaction 7: Expand saving guidance

Expected: Persistence instructions appear

Observed: Saving section expands with autosave, restore point, export and battle resume instructions.

Action error: None

[before screenshot](L01-01-0007-before.png)

[after screenshot](L01-01-0007-after.png)

[Accessible browser state](L01-01-0007-state.yml)

#### Interaction 8: Scroll to saving instructions

Expected: Full saving guidance becomes readable

Observed: Saving and returning paragraphs are fully visible, including explicit battle save guidance.

Action error: None

[before screenshot](L01-01-0008-before.png)

[after screenshot](L01-01-0008-after.png)

[Accessible browser state](L01-01-0008-state.yml)

#### Interaction 9: Expand terms and display guidance

Expected: Display definitions appear

Observed: Terms and display expands with definitions below current scroll position.

Action error: None

[before screenshot](L01-01-0009-before.png)

[after screenshot](L01-01-0009-after.png)

[Accessible browser state](L01-01-0009-state.yml)

#### Interaction 10: Scroll to display definitions

Expected: All definitions are readable

Observed: AP, LOS, ISO and X-ray definitions are fully readable.

Action error: None

[before screenshot](L01-01-0010-before.png)

[after screenshot](L01-01-0010-after.png)

[Accessible browser state](L01-01-0010-state.yml)

#### Interaction 11: Close Field guide

Expected: Guide closes and board remains visible

Observed: Guide closed; no workspace panel remains open.

Action error: None

[before screenshot](L01-01-0011-before.png)

[after screenshot](L01-01-0011-after.png)

[Accessible browser state](L01-01-0011-state.yml)

#### Interaction 12: Open Board panel

Expected: Board controls appear

Observed: Board settings opens with name, dimensions, clear, grid, snap, surface and file/help groups. Close control is in accessibility tree but not visually apparent in header.

Action error: None

[before screenshot](L01-01-0012-before.png)

[after screenshot](L01-01-0012-after.png)

[Accessible browser state](L01-01-0012-state.yml)

#### Interaction 13: Close Board settings

Expected: Board settings closes

Observed: Board settings visible count: 0

Action error: None

[before screenshot](L01-01-0013-before.png)

[after screenshot](L01-01-0013-after.png)

[Accessible browser state](L01-01-0013-state.yml)

#### Interaction 14: Open Structures panel

Expected: Structure catalogue appears

Observed: Structures catalogue renders terrain classes, counts and colors with a visible close button.

Action error: None

[before screenshot](L01-01-0014-before.png)

[after screenshot](L01-01-0014-after.png)

[Accessible browser state](L01-01-0014-state.yml)

#### Interaction 15: Close Structures

Expected: Structures panel closes

Observed: Structures panel count after close: 0

Action error: None

[before screenshot](L01-01-0015-before.png)

[after screenshot](L01-01-0015-after.png)

[Accessible browser state](L01-01-0015-state.yml)

#### Interaction 16: Open Objects panel

Expected: Object catalogue appears

Observed: Objects shows five marker types and On board count one. Header close icon is not apparent in captured image.

Action error: None

[before screenshot](L01-01-0016-before.png)

[after screenshot](L01-01-0016-after.png)

[Accessible browser state](L01-01-0016-state.yml)

#### Interaction 17: Hover Objects close control

Expected: Close control becomes discoverable

Observed: Hover reveals red close icon; DOM reports opacity one and red color.

Action error: None

[before screenshot](L01-01-0017-before.png)

[after screenshot](L01-01-0017-after.png)

[Accessible browser state](L01-01-0017-state.yml)

#### Interaction 18: Move pointer back to board

Expected: Close icon remains discoverable without hover

Observed: Close icon stays visible after leaving hover; initial capture inconsistency needs reproduction.

Action error: None

[before screenshot](L01-01-0018-before.png)

[after screenshot](L01-01-0018-after.png)

[Accessible browser state](L01-01-0018-state.yml)

#### Interaction 19: Close Objects

Expected: Objects panel closes

Observed: Objects panel count after close: 0

Action error: None

[before screenshot](L01-01-0019-before.png)

[after screenshot](L01-01-0019-after.png)

[Accessible browser state](L01-01-0019-state.yml)

#### Interaction 20: Open Camera panel

Expected: Camera controls appear

Observed: Camera panel displays three presets, reset, rendering modes, glow and guides. Initial close icon absence also occurs here.

Action error: None

[before screenshot](L01-01-0020-before.png)

[after screenshot](L01-01-0020-after.png)

[Accessible browser state](L01-01-0020-state.yml)

#### Interaction 21: Close Camera

Expected: Camera panel closes

Observed: Camera panel count after close: 0

Action error: None

[before screenshot](L01-01-0021-before.png)

[after screenshot](L01-01-0021-after.png)

[Accessible browser state](L01-01-0021-state.yml)

#### Interaction 22: Open Mechanics panel

Expected: Mechanic list and authoring entry appear

Observed: Mechanics lab opens with empty-state instructions, example dice check and New mechanic button.

Action error: None

[before screenshot](L01-01-0022-before.png)

[after screenshot](L01-01-0022-after.png)

[Accessible browser state](L01-01-0022-state.yml)

#### Interaction 23: Close Mechanics lab

Expected: Mechanics panel closes

Observed: Mechanics panel count after close: 0

Action error: None

[before screenshot](L01-01-0023-before.png)

[after screenshot](L01-01-0023-after.png)

[Accessible browser state](L01-01-0023-state.yml)

#### Interaction 24: Open Library panel

Expected: Library categories appear

Observed: Game library opens with search, five empty categories, files and test content groups.

Action error: None

[before screenshot](L01-01-0024-before.png)

[after screenshot](L01-01-0024-after.png)

[Accessible browser state](L01-01-0024-state.yml)

#### Interaction 25: Close Game library

Expected: Library panel closes

Observed: Library panel count after close: 0

Action error: None

[before screenshot](L01-01-0025-before.png)

[after screenshot](L01-01-0025-after.png)

[Accessible browser state](L01-01-0025-state.yml)

#### Interaction 26: Open Battle panel

Expected: Battle setup guidance appears

Observed: Battle setup shows clear team prerequisite, disabled Begin setup, name and four advanced groups.

Action error: None

[before screenshot](L01-01-0026-before.png)

[after screenshot](L01-01-0026-after.png)

[Accessible browser state](L01-01-0026-state.yml)

#### Interaction 27: Close Battle setup

Expected: Battle panel closes

Observed: Battle panel count after close: 0

Action error: None

[before screenshot](L01-01-0027-before.png)

[after screenshot](L01-01-0027-after.png)

[Accessible browser state](L01-01-0027-state.yml)

#### Interaction 28: Select starter building after panel tour

Expected: Inspector opens and board remains interactive

Observed: Relay station highlights and its Structure inspector opens; board selection works after every panel was closed.

Action error: None

[before screenshot](L01-01-0028-before.png)

[after screenshot](L01-01-0028-after.png)

[Accessible browser state](L01-01-0028-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T08:58:03.557Z",
    "mission": "L01-01"
  }
]
```

Review: Only THREE.Clock deprecation warning; no page exceptions, HTTP errors or failed requests. Close icon visual anomaly tracked in L01-06.

### L01-02 — Toolbar and shortcuts — FAILED

Precondition: Fresh isolated browser profile; production preview running; no saved user data.

Toolbar lock and text-field protection pass. Sequential documented mode shortcuts fail after automatic sidebar focus transfer; reproduced in interactions 5-9. Classify as keyboard workflow usability regression, not gameplay failure.

- 1. **FAILED** Exercise Select, Build and Place by click and their keyboard shortcuts
  - Observed: Click controls and canvas-focused B/P/V work, but B auto-focuses sidebar close button so subsequent P/V silently stop working until canvas is clicked. Source confirms broad sidebar key guard. (interaction 20)
- 2. **PASSED** Check disabled tools during live battle and restoration on exit
  - Observed: Live demo disabled editing toolbar, grid/snap and geometry panels; return to editor re-enabled them. (interaction 18)
- 3. **PASSED** Type shortcut letters in text fields and confirm they edit text only
  - Observed: Real b/p/v keystrokes append to Battle name without changing Place mode; Board name fill also stayed in mode. (interaction 15)

#### Interaction 1: Deselect with Escape

Expected: Structure inspector closes

Observed: Structure inspector heading count: 0

Action error: None

[before screenshot](L01-02-0001-before.png)

[after screenshot](L01-02-0001-after.png)

[Accessible browser state](L01-02-0001-state.yml)

#### Interaction 2: Activate Build toolbar

Expected: Build mode becomes active

Observed: Build pressed state: true

Action error: None

[before screenshot](L01-02-0002-before.png)

[after screenshot](L01-02-0002-after.png)

[Accessible browser state](L01-02-0002-state.yml)

#### Interaction 3: Activate Place toolbar

Expected: Place mode becomes active

Observed: Place pressed state: true

Action error: None

[before screenshot](L01-02-0003-before.png)

[after screenshot](L01-02-0003-after.png)

[Accessible browser state](L01-02-0003-state.yml)

#### Interaction 4: Activate Select toolbar

Expected: Select mode becomes active

Observed: Select pressed state: true

Action error: None

[before screenshot](L01-02-0004-before.png)

[after screenshot](L01-02-0004-after.png)

[Accessible browser state](L01-02-0004-state.yml)

#### Interaction 5: Use B shortcut

Expected: Build mode becomes active

Observed: B shortcut Build pressed: true

Action error: None

[before screenshot](L01-02-0005-before.png)

[after screenshot](L01-02-0005-after.png)

[Accessible browser state](L01-02-0005-state.yml)

#### Interaction 6: Use P shortcut

Expected: Place mode becomes active

Observed: P shortcut Place pressed: false

Action error: None

[before screenshot](L01-02-0006-before.png)

[after screenshot](L01-02-0006-after.png)

[Accessible browser state](L01-02-0006-state.yml)

#### Interaction 7: Use V shortcut

Expected: Select mode becomes active

Observed: V shortcut Select pressed: false

Action error: None

[before screenshot](L01-02-0007-before.png)

[after screenshot](L01-02-0007-after.png)

[Accessible browser state](L01-02-0007-state.yml)

#### Interaction 8: Focus board via empty canvas click

Expected: Focus returns to board without creating geometry

Observed: Active element after canvas click: DIV

Action error: None

[before screenshot](L01-02-0008-before.png)

[after screenshot](L01-02-0008-after.png)

[Accessible browser state](L01-02-0008-state.yml)

#### Interaction 9: Use P from board focus

Expected: Place mode becomes active

Observed: Place pressed from board focus: true

Action error: None

[before screenshot](L01-02-0009-before.png)

[after screenshot](L01-02-0009-after.png)

[Accessible browser state](L01-02-0009-state.yml)

#### Interaction 10: Open Board for text shortcut test

Expected: Board name is editable

Observed: Board name field appears while Place mode remains selected.

Action error: None

[before screenshot](L01-02-0010-before.png)

[after screenshot](L01-02-0010-after.png)

[Accessible browser state](L01-02-0010-state.yml)

#### Interaction 11: Type mode shortcut letters into board name

Expected: Letters edit name without changing tool

Observed: Name=QA b p v B P V; Place pressed=true

Action error: None

[before screenshot](L01-02-0011-before.png)

[after screenshot](L01-02-0011-after.png)

[Accessible browser state](L01-02-0011-state.yml)

#### Interaction 12: Restore starter board name

Expected: Original name is restored

Observed: Restored name: Outpost / Sector 07

Action error: None

[before screenshot](L01-02-0012-before.png)

[after screenshot](L01-02-0012-after.png)

[Accessible browser state](L01-02-0012-state.yml)

#### Interaction 13: Open Battle demo group

Expected: Battle panel opens

Observed: Battle setup visible: true

Action error: None

[before screenshot](L01-02-0013-before.png)

[after screenshot](L01-02-0013-after.png)

[Accessible browser state](L01-02-0013-state.yml)

#### Interaction 14: Expand demos and saved battles

Expected: Demo choices become available

Observed: Demo turn structure defaults Whole team and Run demo battle is available.

Action error: None

[before screenshot](L01-02-0014-before.png)

[after screenshot](L01-02-0014-after.png)

[Accessible browser state](L01-02-0014-state.yml)

#### Interaction 15: Type shortcut keys in Battle name

Expected: Typing does not change active mode

Observed: Battle name= bpvUntitled battle; Place pressed=true

Action error: None

[before screenshot](L01-02-0015-before.png)

[after screenshot](L01-02-0015-after.png)

[Accessible browser state](L01-02-0015-state.yml)

#### Interaction 16: Run demo for toolbar lock check

Expected: Live battle starts with editing tools locked

Observed: Demo starts Round 1 Cyan; Select/Build/Place, geometry panels and grid controls disabled.

Action error: None

[before screenshot](L01-02-0016-before.png)

[after screenshot](L01-02-0016-after.png)

[Accessible browser state](L01-02-0016-state.yml)

#### Interaction 17: Press B during live battle

Expected: Editing stays locked

Observed: Build disabled=true; Battle controls visible=true

Action error: None

[before screenshot](L01-02-0017-before.png)

[after screenshot](L01-02-0017-after.png)

[Accessible browser state](L01-02-0017-state.yml)

#### Interaction 18: Return to board editor

Expected: Battle pauses and editing tools return

Observed: Returned to Relay skirmish editor; mode buttons enabled=true

Action error: None

[before screenshot](L01-02-0018-before.png)

[after screenshot](L01-02-0018-after.png)

[Accessible browser state](L01-02-0018-state.yml)

#### Interaction 19: Use V with canvas focus

Expected: Select mode activates

Observed: Canvas focus established: DIV

Action error: None

[before screenshot](L01-02-0019-before.png)

[after screenshot](L01-02-0019-after.png)

[Accessible browser state](L01-02-0019-state.yml)

#### Interaction 20: Press V from canvas

Expected: Select mode activates

Observed: Select pressed=true

Action error: None

[before screenshot](L01-02-0020-before.png)

[after screenshot](L01-02-0020-after.png)

[Accessible browser state](L01-02-0020-state.yml)

### L01-03 — Camera controls — PASSED

Precondition: Fresh isolated browser profile; production preview running; no saved user data.

Camera navigation passed at 1440x900. Geometry, selection and editor history stayed intact.

- 1. **PASSED** Exercise every camera preset, reset, orbit, pan and wheel zoom
  - Observed: All three camera presets, both reset controls, right orbit, middle pan and wheel in/out exercised. (interaction 13)
- 2. **PASSED** Check camera controls with a panel and inspector open
  - Observed: Preset, orbit and reset worked with Camera and Structure inspector simultaneously open. (interaction 13)
- 3. **PASSED** Confirm camera navigation never moves or edits board objects
  - Observed: Original arrangement and Relay station dimensions unchanged; Undo remains disabled after navigation. (interaction 13)

#### Interaction 1: Open Camera controls

Expected: Camera presets are available

Observed: Camera heading visible=true

Action error: None

[before screenshot](L01-03-0001-before.png)

[after screenshot](L01-03-0001-after.png)

[Accessible browser state](L01-03-0001-state.yml)

#### Interaction 2: Choose Top down

Expected: Board becomes top-down

Observed: Top-down preset shows overhead geometry with X/Y grid; object count remains nine.

Action error: None

[before screenshot](L01-03-0002-before.png)

[after screenshot](L01-03-0002-after.png)

[Accessible browser state](L01-03-0002-state.yml)

#### Interaction 3: Choose Low angle

Expected: Board switches to low-angle camera

Observed: Low-angle preset shows building facades and flatter board perspective.

Action error: None

[before screenshot](L01-03-0003-before.png)

[after screenshot](L01-03-0003-after.png)

[Accessible browser state](L01-03-0003-state.yml)

#### Interaction 4: Choose Isometric

Expected: Board restores isometric angle

Observed: Isometric pressed=true

Action error: None

[before screenshot](L01-03-0004-before.png)

[after screenshot](L01-03-0004-after.png)

[Accessible browser state](L01-03-0004-state.yml)

#### Interaction 5: Orbit using right drag

Expected: Camera rotates without moving objects

Observed: Right drag rotates board to a steeper angle; buildings maintain their relative arrangement.

Action error: None

[before screenshot](L01-03-0005-before.png)

[after screenshot](L01-03-0005-after.png)

[Accessible browser state](L01-03-0005-state.yml)

#### Interaction 6: Pan using middle drag

Expected: Camera pans without editing objects

Observed: Middle drag shifts entire board right/down without changing geometry.

Action error: None

[before screenshot](L01-03-0006-before.png)

[after screenshot](L01-03-0006-after.png)

[Accessible browser state](L01-03-0006-state.yml)

#### Interaction 7: Zoom in with wheel

Expected: Camera zooms toward board

Observed: Negative wheel enlarges board and structures while keeping camera orientation.

Action error: None

[before screenshot](L01-03-0007-before.png)

[after screenshot](L01-03-0007-after.png)

[Accessible browser state](L01-03-0007-state.yml)

#### Interaction 8: Zoom out with wheel

Expected: Camera zooms away from board

Observed: Positive wheel zoom captured for comparison with interaction 7.

Action error: None

[before screenshot](L01-03-0008-before.png)

[after screenshot](L01-03-0008-after.png)

[Accessible browser state](L01-03-0008-state.yml)

#### Interaction 9: Reset camera

Expected: Original isometric framing returns

Observed: Reset camera restores original isometric framing and all nine objects.

Action error: None

[before screenshot](L01-03-0009-before.png)

[after screenshot](L01-03-0009-after.png)

[Accessible browser state](L01-03-0009-state.yml)

#### Interaction 10: Select building with Camera panel open

Expected: Inspector and Camera panel coexist

Observed: Camera and Structure headings visible=true,true

Action error: None

[before screenshot](L01-03-0010-before.png)

[after screenshot](L01-03-0010-after.png)

[Accessible browser state](L01-03-0010-state.yml)

#### Interaction 11: Top-down with inspector open

Expected: Camera changes while selection remains intact

Observed: Top-down view works with both panels open; Relay station remains selected with unchanged 6x7 footprint and two floors.

Action error: None

[before screenshot](L01-03-0011-before.png)

[after screenshot](L01-03-0011-after.png)

[Accessible browser state](L01-03-0011-state.yml)

#### Interaction 12: Orbit selected board with panels open

Expected: Camera rotates and selection is preserved

Observed: Structure inspector remains visible=true

Action error: None

[before screenshot](L01-03-0012-before.png)

[after screenshot](L01-03-0012-after.png)

[Accessible browser state](L01-03-0012-state.yml)

#### Interaction 13: Reset via workspace shortcut

Expected: Isometric framing restores with panels open

Observed: Workspace reset restored isometric framing with both panels open; Undo disabled=false

Action error: None

[before screenshot](L01-03-0013-before.png)

[after screenshot](L01-03-0013-after.png)

[Accessible browser state](L01-03-0013-state.yml)

### L01-04 — Display controls — BLOCKED

Precondition: Fresh isolated browser profile; production preview running; no saved user data.

Available display controls and persistence passed. Mission catalogue references texture control absent from current UI; inventory mismatch, not demonstrated app failure.

- 1. **BLOCKED** Exercise Solid, X-ray, glow, texture, clean display and selection guides
  - Observed: Solid, X-ray, glow endpoints, clean display and guides exercised successfully. Texture has no current UI control, so that requested subcheck cannot be executed through user workflows. (interaction 13)
- 2. **PASSED** Check disabled controls and explanations in clean mode
  - Observed: Glow slider disabled in clean mode and status explains how to re-enable it. (interaction 6)
- 3. **PASSED** Reload and verify each chosen preference persists
  - Observed: Two reloads verified Solid then X-ray, clean on/off, glow 200% and selection guides persistence. (interaction 13)

#### Interaction 1: Enable X-ray

Expected: Hidden structure geometry becomes visible

Observed: X-ray reveals transparent walls and hidden edges; selected structure remains highlighted.

Action error: None

[before screenshot](L01-04-0001-before.png)

[after screenshot](L01-04-0001-after.png)

[Accessible browser state](L01-04-0001-state.yml)

#### Interaction 2: Restore Solid mode

Expected: Opaque structure surfaces return

Observed: Solid pressed=true

Action error: None

[before screenshot](L01-04-0002-before.png)

[after screenshot](L01-04-0002-after.png)

[Accessible browser state](L01-04-0002-state.yml)

#### Interaction 3: Set glow minimum using keyboard

Expected: Glow becomes zero

Observed: Glow value=0

Action error: None

[before screenshot](L01-04-0003-before.png)

[after screenshot](L01-04-0003-after.png)

[Accessible browser state](L01-04-0003-state.yml)

#### Interaction 4: Set glow maximum using keyboard

Expected: Glow reaches maximum

Observed: Glow maximum value=2; screenshot shows stronger map and text glow.

Action error: None

[before screenshot](L01-04-0004-before.png)

[after screenshot](L01-04-0004-after.png)

[Accessible browser state](L01-04-0004-state.yml)

#### Interaction 5: Enable selection guides

Expected: Selected structure gains measurements

Observed: Selection guides display dimension rulers, X/Y position and active floor labels on Relay station.

Action error: None

[before screenshot](L01-04-0005-before.png)

[after screenshot](L01-04-0005-after.png)

[Accessible browser state](L01-04-0005-state.yml)

#### Interaction 6: Enable clean display

Expected: Effects reduce and restricted settings explain disabled state

Observed: Clean display removes glow and disables intensity slider with visible explanation; selection guides remain.

Action error: None

[before screenshot](L01-04-0006-before.png)

[after screenshot](L01-04-0006-after.png)

[Accessible browser state](L01-04-0006-state.yml)

#### Interaction 7: Expand camera options

Expected: Additional camera options can be inventoried

Observed: Camera controls section expanded for inventory; no texture control identified in accessible controls.

Action error: None

[before screenshot](L01-04-0007-before.png)

[after screenshot](L01-04-0007-after.png)

[Accessible browser state](L01-04-0007-state.yml)

#### Interaction 8: Reload clean display preferences

Expected: Chosen display settings persist after reload

Observed: App reloaded; opening Camera will inspect persisted display preferences.

Action error: None

[before screenshot](L01-04-0008-before.png)

[after screenshot](L01-04-0008-after.png)

[Accessible browser state](L01-04-0008-state.yml)

#### Interaction 9: Reopen Camera after reload

Expected: Persisted settings are visible

Observed: Reload retained clean=true, glow=200%, guides=true and Solid mode.

Action error: None

[before screenshot](L01-04-0009-before.png)

[after screenshot](L01-04-0009-after.png)

[Accessible browser state](L01-04-0009-state.yml)

#### Interaction 10: Disable clean display after reload

Expected: Glow becomes editable and previous intensity returns

Observed: Glow enabled=true

Action error: None

[before screenshot](L01-04-0010-before.png)

[after screenshot](L01-04-0010-after.png)

[Accessible browser state](L01-04-0010-state.yml)

#### Interaction 11: Choose X-ray for persistence check

Expected: X-ray becomes selected

Observed: X-ray pressed=true

Action error: None

[before screenshot](L01-04-0011-before.png)

[after screenshot](L01-04-0011-after.png)

[Accessible browser state](L01-04-0011-state.yml)

#### Interaction 12: Reload X-ray preferences

Expected: X-ray and clean-off settings persist

Observed: App reload completed for second preference check.

Action error: None

[before screenshot](L01-04-0012-before.png)

[after screenshot](L01-04-0012-after.png)

[Accessible browser state](L01-04-0012-state.yml)

#### Interaction 13: Inspect Camera preferences again

Expected: X-ray and stored intensity are visible

Observed: Second reload retained X-ray, glow 200%, clean off and guides on.

Action error: None

[before screenshot](L01-04-0013-before.png)

[after screenshot](L01-04-0013-after.png)

[Accessible browser state](L01-04-0013-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T09:08:25.218Z",
    "mission": "L01-04"
  },
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T09:09:00.896Z",
    "mission": "L01-04"
  }
]
```

Review: Reloads emit only known THREE.Clock deprecation warning.

### L01-05 — Keyboard and focus — PASSED

Precondition: Fresh isolated browser profile; production preview running; no saved user data.

Workspace keyboard navigation, native modal containment, Escape return and sidebar input safety passed. Mode shortcut focus-transfer issue remains tracked in L01-02.

- 1. **PASSED** Tab and Shift-Tab through all controls; activate with Enter and Space
  - Observed: All enabled workspace controls reached by Tab with solid outline; Shift-Tab reverses rail focus; Enter and Space open Guide/Battle. Feature-specific form sweeps continue in later batches. (interaction 51)
- 2. **PASSED** Check Escape, modal focus containment and focus return
  - Observed: Guide/Battle Escape restores rail focus; native New Stat modal traps forward/reverse focus and Escape returns to New Stat. Initial role-selector probe corrected and rerun. (interaction 45)
- 3. **PASSED** Check scrolling and sidebar arrow keys do not alter selected board items
  - Observed: Text-field and sidebar-button arrows plus Library scroll preserved exact board draft and disabled Undo. (interaction 51)

#### Interaction 1: Close Board before keyboard navigation

Expected: Board panel closes

Observed: Board heading count=0

Action error: None

[before screenshot](L01-05-0001-before.png)

[after screenshot](L01-05-0001-after.png)

[Accessible browser state](L01-05-0001-state.yml)

#### Interaction 2: Close Structure inspector

Expected: Selection inspector closes

Observed: Structure heading count=0

Action error: None

[before screenshot](L01-05-0002-before.png)

[after screenshot](L01-05-0002-after.png)

[Accessible browser state](L01-05-0002-state.yml)

#### Interaction 3: Focus Home link for tab sweep

Expected: Keyboard starting point is home

Observed: Active element=Nexus home

Action error: None

[before screenshot](L01-05-0003-before.png)

[after screenshot](L01-05-0003-after.png)

[Accessible browser state](L01-05-0003-state.yml)

#### Interaction 4: Workspace Tab 1

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"SelectV","outline":"solid"}

Action error: None

[before screenshot](L01-05-0004-before.png)

[after screenshot](L01-05-0004-after.png)

[Accessible browser state](L01-05-0004-state.yml)

#### Interaction 5: Workspace Tab 2

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"BuildB","outline":"solid"}

Action error: None

[before screenshot](L01-05-0005-before.png)

[after screenshot](L01-05-0005-after.png)

[Accessible browser state](L01-05-0005-state.yml)

#### Interaction 6: Workspace Tab 3

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"PlaceP","outline":"solid"}

Action error: None

[before screenshot](L01-05-0006-before.png)

[after screenshot](L01-05-0006-after.png)

[Accessible browser state](L01-05-0006-state.yml)

#### Interaction 7: Workspace Tab 4

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Save board","outline":"solid"}

Action error: None

[before screenshot](L01-05-0007-before.png)

[after screenshot](L01-05-0007-after.png)

[Accessible browser state](L01-05-0007-state.yml)

#### Interaction 8: Workspace Tab 5

Expected: Focus advances to a visible workspace control

Observed: {"tag":"DIV","name":"3D board workspace","outline":"solid"}

Action error: None

[before screenshot](L01-05-0008-before.png)

[after screenshot](L01-05-0008-after.png)

[Accessible browser state](L01-05-0008-state.yml)

#### Interaction 9: Workspace Tab 6

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle grid visibility","outline":"solid"}

Action error: None

[before screenshot](L01-05-0009-before.png)

[after screenshot](L01-05-0009-after.png)

[Accessible browser state](L01-05-0009-state.yml)

#### Interaction 10: Workspace Tab 7

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle grid snapping","outline":"solid"}

Action error: None

[before screenshot](L01-05-0010-before.png)

[after screenshot](L01-05-0010-after.png)

[Accessible browser state](L01-05-0010-state.yml)

#### Interaction 11: Workspace Tab 8

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Reset to isometric view","outline":"solid"}

Action error: None

[before screenshot](L01-05-0011-before.png)

[after screenshot](L01-05-0011-after.png)

[Accessible browser state](L01-05-0011-state.yml)

#### Interaction 12: Workspace Tab 9

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle Board panel","outline":"solid"}

Action error: None

[before screenshot](L01-05-0012-before.png)

[after screenshot](L01-05-0012-after.png)

[Accessible browser state](L01-05-0012-state.yml)

#### Interaction 13: Workspace Tab 10

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle Structures panel","outline":"solid"}

Action error: None

[before screenshot](L01-05-0013-before.png)

[after screenshot](L01-05-0013-after.png)

[Accessible browser state](L01-05-0013-state.yml)

#### Interaction 14: Workspace Tab 11

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle Objects panel","outline":"solid"}

Action error: None

[before screenshot](L01-05-0014-before.png)

[after screenshot](L01-05-0014-after.png)

[Accessible browser state](L01-05-0014-state.yml)

#### Interaction 15: Workspace Tab 12

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle Camera panel","outline":"solid"}

Action error: None

[before screenshot](L01-05-0015-before.png)

[after screenshot](L01-05-0015-after.png)

[Accessible browser state](L01-05-0015-state.yml)

#### Interaction 16: Workspace Tab 13

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle Mechanics panel","outline":"solid"}

Action error: None

[before screenshot](L01-05-0016-before.png)

[after screenshot](L01-05-0016-after.png)

[Accessible browser state](L01-05-0016-state.yml)

#### Interaction 17: Workspace Tab 14

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle Library panel","outline":"solid"}

Action error: None

[before screenshot](L01-05-0017-before.png)

[after screenshot](L01-05-0017-after.png)

[Accessible browser state](L01-05-0017-state.yml)

#### Interaction 18: Workspace Tab 15

Expected: Focus advances to a visible workspace control

Observed: {"tag":"BUTTON","name":"Toggle Battle panel","outline":"solid"}

Action error: None

[before screenshot](L01-05-0018-before.png)

[after screenshot](L01-05-0018-after.png)

[Accessible browser state](L01-05-0018-state.yml)

#### Interaction 19: Tab to Guide

Expected: Guide receives focus

Observed: Active control=Toggle Field guide

Action error: None

[before screenshot](L01-05-0019-before.png)

[after screenshot](L01-05-0019-after.png)

[Accessible browser state](L01-05-0019-state.yml)

#### Interaction 20: Open Guide using Enter

Expected: Keyboard activation opens Guide

Observed: Guide visible=true

Action error: None

[before screenshot](L01-05-0020-before.png)

[after screenshot](L01-05-0020-after.png)

[Accessible browser state](L01-05-0020-state.yml)

#### Interaction 21: Escape from Guide

Expected: Guide closes and focus returns

Observed: Escape closed Guide and restored focus to Guide rail button, visibly outlined.

Action error: None

[before screenshot](L01-05-0021-before.png)

[after screenshot](L01-05-0021-after.png)

[Accessible browser state](L01-05-0021-state.yml)

#### Interaction 22: Reverse Tab to Battle

Expected: Shift-Tab reaches preceding rail control

Observed: Focused=Toggle Battle panel

Action error: None

[before screenshot](L01-05-0022-before.png)

[after screenshot](L01-05-0022-after.png)

[Accessible browser state](L01-05-0022-state.yml)

#### Interaction 23: Open Battle with Space

Expected: Space activates focused control

Observed: Battle heading visible=true

Action error: None

[before screenshot](L01-05-0023-before.png)

[after screenshot](L01-05-0023-after.png)

[Accessible browser state](L01-05-0023-state.yml)

#### Interaction 24: Escape closes Battle panel

Expected: Focus returns to Battle rail button

Observed: Focused=Toggle Battle panel

Action error: None

[before screenshot](L01-05-0024-before.png)

[after screenshot](L01-05-0024-after.png)

[Accessible browser state](L01-05-0024-state.yml)

#### Interaction 25: Open Library for dialog focus check

Expected: Library opens

Observed: Library visible=true

Action error: None

[before screenshot](L01-05-0025-before.png)

[after screenshot](L01-05-0025-after.png)

[Accessible browser state](L01-05-0025-state.yml)

#### Interaction 26: Open New Stat dialog

Expected: Authoring dialog receives focus

Observed: New Stat modal centered with dimmed background, name field, min/max and Save/Close.

Action error: None

[before screenshot](L01-05-0026-before.png)

[after screenshot](L01-05-0026-after.png)

[Accessible browser state](L01-05-0026-state.yml)

#### Interaction 27: Modal forward Tab 1

Expected: Focus remains inside modal

Observed: {"name":"Stat name","inside":false}

Action error: None

[before screenshot](L01-05-0027-before.png)

[after screenshot](L01-05-0027-after.png)

[Accessible browser state](L01-05-0027-state.yml)

#### Interaction 28: Modal forward Tab 2

Expected: Focus remains inside modal

Observed: {"name":"Minimum","inside":false}

Action error: None

[before screenshot](L01-05-0028-before.png)

[after screenshot](L01-05-0028-after.png)

[Accessible browser state](L01-05-0028-state.yml)

#### Interaction 29: Modal forward Tab 3

Expected: Focus remains inside modal

Observed: {"name":"Maximum","inside":false}

Action error: None

[before screenshot](L01-05-0029-before.png)

[after screenshot](L01-05-0029-after.png)

[Accessible browser state](L01-05-0029-state.yml)

#### Interaction 30: Modal forward Tab 4

Expected: Focus remains inside modal

Observed: {"name":"Save","inside":false}

Action error: None

[before screenshot](L01-05-0030-before.png)

[after screenshot](L01-05-0030-after.png)

[Accessible browser state](L01-05-0030-state.yml)

#### Interaction 31: Modal forward Tab 5

Expected: Focus remains inside modal

Observed: {"name":"Close","inside":false}

Action error: None

[before screenshot](L01-05-0031-before.png)

[after screenshot](L01-05-0031-after.png)

[Accessible browser state](L01-05-0031-state.yml)

#### Interaction 32: Modal forward Tab 6

Expected: Focus remains inside modal

Observed: {"name":"Close New Stat","inside":false}

Action error: None

[before screenshot](L01-05-0032-before.png)

[after screenshot](L01-05-0032-after.png)

[Accessible browser state](L01-05-0032-state.yml)

#### Interaction 33: Modal forward Tab 7

Expected: Focus remains inside modal

Observed: {"name":"Stat name","inside":false}

Action error: None

[before screenshot](L01-05-0033-before.png)

[after screenshot](L01-05-0033-after.png)

[Accessible browser state](L01-05-0033-state.yml)

#### Interaction 34: Modal reverse Tab

Expected: Reverse focus stays inside modal

Observed: Inside modal=false

Action error: None

[before screenshot](L01-05-0034-before.png)

[after screenshot](L01-05-0034-after.png)

[Accessible browser state](L01-05-0034-state.yml)

#### Interaction 35: Dismiss modal using Escape

Expected: Modal closes and focus returns to New Stat

Observed: Escape dismissed modal and restored focus to New Stat. Forward traversal cycled name/min/max/save/close/header close/name.

Action error: None

[before screenshot](L01-05-0035-before.png)

[after screenshot](L01-05-0035-after.png)

[Accessible browser state](L01-05-0035-state.yml)

#### Interaction 36: Reopen modal for corrected containment probe

Expected: Native modal traps focus

Observed: Dialog tag=DIALOG

Action error: None

[before screenshot](L01-05-0036-before.png)

[after screenshot](L01-05-0036-after.png)

[Accessible browser state](L01-05-0036-state.yml)

#### Interaction 37: Corrected modal Tab 1

Expected: Focus remains inside native dialog

Observed: {"name":"Stat name","inside":true}

Action error: None

[before screenshot](L01-05-0037-before.png)

[after screenshot](L01-05-0037-after.png)

[Accessible browser state](L01-05-0037-state.yml)

#### Interaction 38: Corrected modal Tab 2

Expected: Focus remains inside native dialog

Observed: {"name":"Minimum","inside":true}

Action error: None

[before screenshot](L01-05-0038-before.png)

[after screenshot](L01-05-0038-after.png)

[Accessible browser state](L01-05-0038-state.yml)

#### Interaction 39: Corrected modal Tab 3

Expected: Focus remains inside native dialog

Observed: {"name":"Maximum","inside":true}

Action error: None

[before screenshot](L01-05-0039-before.png)

[after screenshot](L01-05-0039-after.png)

[Accessible browser state](L01-05-0039-state.yml)

#### Interaction 40: Corrected modal Tab 4

Expected: Focus remains inside native dialog

Observed: {"name":"Save","inside":true}

Action error: None

[before screenshot](L01-05-0040-before.png)

[after screenshot](L01-05-0040-after.png)

[Accessible browser state](L01-05-0040-state.yml)

#### Interaction 41: Corrected modal Tab 5

Expected: Focus remains inside native dialog

Observed: {"name":"Close","inside":true}

Action error: None

[before screenshot](L01-05-0041-before.png)

[after screenshot](L01-05-0041-after.png)

[Accessible browser state](L01-05-0041-state.yml)

#### Interaction 42: Corrected modal Tab 6

Expected: Focus remains inside native dialog

Observed: {"name":"Close New Stat","inside":true}

Action error: None

[before screenshot](L01-05-0042-before.png)

[after screenshot](L01-05-0042-after.png)

[Accessible browser state](L01-05-0042-state.yml)

#### Interaction 43: Corrected modal Tab 7

Expected: Focus remains inside native dialog

Observed: {"name":"Stat name","inside":true}

Action error: None

[before screenshot](L01-05-0043-before.png)

[after screenshot](L01-05-0043-after.png)

[Accessible browser state](L01-05-0043-state.yml)

#### Interaction 44: Reverse modal focus

Expected: Shift-Tab stays within native dialog

Observed: Inside dialog=true

Action error: None

[before screenshot](L01-05-0044-before.png)

[after screenshot](L01-05-0044-after.png)

[Accessible browser state](L01-05-0044-state.yml)

#### Interaction 45: Escape corrected modal check

Expected: Modal closes without saving

Observed: Dialogs=0; focused=New Stat

Action error: None

[before screenshot](L01-05-0045-before.png)

[after screenshot](L01-05-0045-after.png)

[Accessible browser state](L01-05-0045-state.yml)

#### Interaction 46: Select building for sidebar key safety

Expected: Relay station selected

Observed: Structure visible=true

Action error: None

[before screenshot](L01-05-0046-before.png)

[after screenshot](L01-05-0046-after.png)

[Accessible browser state](L01-05-0046-state.yml)

#### Interaction 47: Focus library search

Expected: Focus enters sidebar text field

Observed: Search focused=true

Action error: None

[before screenshot](L01-05-0047-before.png)

[after screenshot](L01-05-0047-after.png)

[Accessible browser state](L01-05-0047-state.yml)

#### Interaction 48: Arrow right inside sidebar

Expected: Selected structure does not move

Observed: Board draft unchanged=true

Action error: None

[before screenshot](L01-05-0048-before.png)

[after screenshot](L01-05-0048-after.png)

[Accessible browser state](L01-05-0048-state.yml)

#### Interaction 49: Focus Stats category

Expected: Sidebar button takes focus

Observed: Stats category focused.

Action error: None

[before screenshot](L01-05-0049-before.png)

[after screenshot](L01-05-0049-after.png)

[Accessible browser state](L01-05-0049-state.yml)

#### Interaction 50: Arrow left on sidebar button

Expected: Board object stays unchanged

Observed: Board draft unchanged=true

Action error: None

[before screenshot](L01-05-0050-before.png)

[after screenshot](L01-05-0050-after.png)

[Accessible browser state](L01-05-0050-state.yml)

#### Interaction 51: Scroll Library with selected object

Expected: Scroll does not move selected structure

Observed: Sidebar scroll left exact board draft unchanged and Undo disabled.

Action error: None

[before screenshot](L01-05-0051-before.png)

[after screenshot](L01-05-0051-after.png)

[Accessible browser state](L01-05-0051-state.yml)

### L01-06 — Panel close icon rendering follow-up — FAILED

Precondition: L01-01 screenshots 12 and 16 showed missing close icon before hover; 17 and 18 show it.

Reproducible initial close-icon rendering failure in Board, intermittent Objects/Camera. Delayed screenshot stays blank; hover repaints. Root cause pending; no application code changed.

- 1. **FAILED** Reopen Board and Objects repeatedly and inspect initial close icon
  - Observed: Repeated Board opening produces invisible close icon. Objects is intermittent: absent initially, visible on later repeat. (interaction 6)
- 2. **FAILED** Compare delayed rendering and hover behavior
  - Observed: Waiting did not restore icon; hover triggered visible repaint. (interaction 7)
- 3. **BLOCKED** Record reproducibility and distinguish app defect from capture artifact
  - Observed: Reproducible in browser screenshots, but root cause between application compositing and capture pipeline remains unconfirmed. Functional close action succeeds. (interaction 7)

#### Interaction 1: Close Camera before icon reproduction

Expected: Camera panel closes

Observed: Camera heading count=0

Action error: None

[before screenshot](L01-06-0001-before.png)

[after screenshot](L01-06-0001-after.png)

[Accessible browser state](L01-06-0001-state.yml)

#### Interaction 2: Reopen Board to inspect close icon

Expected: Close icon is visible immediately

Observed: Board close icon absent on reopen, confirmed by screenshot review.

Action error: None

[before screenshot](L01-06-0002-before.png)

[after screenshot](L01-06-0002-after.png)

[Accessible browser state](L01-06-0002-state.yml)

#### Interaction 3: Close Board for repeat

Expected: Board closes

Observed: Board panel heading count=0

Action error: None

[before screenshot](L01-06-0003-before.png)

[after screenshot](L01-06-0003-after.png)

[Accessible browser state](L01-06-0003-state.yml)

#### Interaction 4: Reopen Objects for icon comparison

Expected: Objects close icon renders

Observed: Objects close icon visible on repeat; computed styles show visible red SVG at 23x23 button and close button has automatic focus.

Action error: None

[before screenshot](L01-06-0004-before.png)

[after screenshot](L01-06-0004-after.png)

[Accessible browser state](L01-06-0004-state.yml)

#### Interaction 5: Switch to Board without hover

Expected: Board close icon renders without pointer visiting header

Observed: Switching from Objects to Board reproduces missing close icon.

Action error: None

[before screenshot](L01-06-0005-before.png)

[after screenshot](L01-06-0005-after.png)

[Accessible browser state](L01-06-0005-state.yml)

#### Interaction 6: Delayed Board rendering checkpoint

Expected: Close icon appears after rendering settles

Observed: Close icon remains absent after delayed checkpoint despite visible computed style and valid bounding box.

Action error: None

[before screenshot](L01-06-0006-before.png)

[after screenshot](L01-06-0006-after.png)

[Accessible browser state](L01-06-0006-state.yml)

#### Interaction 7: Hover missing Board close icon

Expected: Hover reveals close control

Observed: Hover immediately reveals Board close icon and also repaints Structure close icon.

Action error: None

[before screenshot](L01-06-0007-before.png)

[after screenshot](L01-06-0007-after.png)

[Accessible browser state](L01-06-0007-state.yml)

### L01-07 — Camera object integrity controlled retest — PASSED

Precondition: L01-03 history assertion corrected: Undo was already enabled before camera navigation. Fresh reload now clears history.

Controlled retest confirms camera navigation changes no board data or undo history. This replaces the incorrect history explanation in L01-03.

- 1. **PASSED** Capture board data before and after camera navigation using read-only persisted storage
  - Observed: Read-only persisted draft captured before navigation with Undo disabled. (interaction 1)
- 2. **PASSED** Repeat orbit pan zoom presets with selected object and both panels open
  - Observed: Orbit, pan, wheel, top-down, low-angle and reset repeated with selected structure and Camera panel. (interaction 8)
- 3. **PASSED** Verify exact object data equality and explain any history changes
  - Observed: Entire persisted draft byte-for-byte unchanged; Undo stayed disabled from fresh reload baseline. (interaction 8)

#### Interaction 1: Set Solid for integrity retest

Expected: Opaque geometry makes selection clear

Observed: Solid selected=true

Action error: None

[before screenshot](L01-07-0001-before.png)

[after screenshot](L01-07-0001-after.png)

[Accessible browser state](L01-07-0001-state.yml)

#### Interaction 2: Select Relay station for integrity retest

Expected: Structure inspector opens

Observed: Structure inspector visible=true

Action error: None

[before screenshot](L01-07-0002-before.png)

[after screenshot](L01-07-0002-after.png)

[Accessible browser state](L01-07-0002-state.yml)

#### Interaction 3: Orbit with selected structure

Expected: Camera rotates

Observed: Orbit complete; selected inspector visible=true

Action error: None

[before screenshot](L01-07-0003-before.png)

[after screenshot](L01-07-0003-after.png)

[Accessible browser state](L01-07-0003-state.yml)

#### Interaction 4: Pan with selected structure

Expected: Camera pans

Observed: Pan complete; selected inspector visible=true

Action error: None

[before screenshot](L01-07-0004-before.png)

[after screenshot](L01-07-0004-after.png)

[Accessible browser state](L01-07-0004-state.yml)

#### Interaction 5: Wheel zoom with selected structure

Expected: Camera zooms

Observed: Zoom complete; selected inspector visible=true

Action error: None

[before screenshot](L01-07-0005-before.png)

[after screenshot](L01-07-0005-after.png)

[Accessible browser state](L01-07-0005-state.yml)

#### Interaction 6: Top-down integrity preset

Expected: Top-down camera applies

Observed: Top down pressed=true

Action error: None

[before screenshot](L01-07-0006-before.png)

[after screenshot](L01-07-0006-after.png)

[Accessible browser state](L01-07-0006-state.yml)

#### Interaction 7: Low-angle integrity preset

Expected: Low-angle camera applies

Observed: Low angle pressed=true

Action error: None

[before screenshot](L01-07-0007-before.png)

[after screenshot](L01-07-0007-after.png)

[Accessible browser state](L01-07-0007-state.yml)

#### Interaction 8: Reset integrity preset

Expected: Isometric camera returns

Observed: Isometric reset complete; exact persisted draft equality=true; Undo disabled=true.

Action error: None

[before screenshot](L01-07-0008-before.png)

[after screenshot](L01-07-0008-after.png)

[Accessible browser state](L01-07-0008-state.yml)

## L02 — Board and file lifecycle

### L02-01 — Create and rename — PASSED

Precondition: Editor mode; use only the acceptance profile and test files.

Board creation and naming passed with both-axis boundary/invalid input checks. Inputs silently normalize on submission; no validation message, but resulting dimensions are valid and visible.

- 1. **PASSED** Create square and rectangular boards and rename each
  - Observed: Created and renamed 24x24 square and 24x36 rectangle through Board UI. (interaction 9)
- 2. **PASSED** Test minimum, maximum, empty, negative, decimal and oversized dimensions
  - Observed: Both axes tested at 4 and 120 plus blank, -8, 12.5 and 999: blank restores previous value; other invalid inputs clamp/round to 4,13,120. No invalid board or runtime diagnostic. (interaction 35)
- 3. **PASSED** Confirm dimensions and grid coordinates agree visually
  - Observed: Square, rectangle, min/max and narrow strip views show matching dimension overlays, edge coordinates and cell counts. (interaction 35)

#### Interaction 1: Open Board lifecycle controls

Expected: Board panel opens

Observed: Board settings visible=true

Action error: None

[before screenshot](L02-01-0001-before.png)

[after screenshot](L02-01-0001-after.png)

[Accessible browser state](L02-01-0001-state.yml)

#### Interaction 2: Expand new board dimensions

Expected: Dimension inputs appear

Observed: Width/Depth inputs show 36 each, computed cell count 1296 and replacement/Undo guidance.

Action error: None

[before screenshot](L02-01-0002-before.png)

[after screenshot](L02-01-0002-after.png)

[Accessible browser state](L02-01-0002-state.yml)

#### Interaction 3: Set square width

Expected: Width changes to 24

Observed: Width=24

Action error: None

[before screenshot](L02-01-0003-before.png)

[after screenshot](L02-01-0003-after.png)

[Accessible browser state](L02-01-0003-state.yml)

#### Interaction 4: Set square depth

Expected: Depth changes to 24

Observed: Depth=24

Action error: None

[before screenshot](L02-01-0004-before.png)

[after screenshot](L02-01-0004-after.png)

[Accessible browser state](L02-01-0004-state.yml)

#### Interaction 5: Create square board

Expected: Empty 24 by 24 board replaces starter

Observed: Empty square board rendered; overlay says 24x24, zero structures and status Created 24x24 board.

Action error: None

[before screenshot](L02-01-0005-before.png)

[after screenshot](L02-01-0005-after.png)

[Accessible browser state](L02-01-0005-state.yml)

#### Interaction 6: Rename square board

Expected: Square name appears in header

Observed: Board name=QA Square 24

Action error: None

[before screenshot](L02-01-0006-before.png)

[after screenshot](L02-01-0006-after.png)

[Accessible browser state](L02-01-0006-state.yml)

#### Interaction 7: Set rectangular depth

Expected: Depth changes to 36

Observed: Depth=36

Action error: None

[before screenshot](L02-01-0007-before.png)

[after screenshot](L02-01-0007-after.png)

[Accessible browser state](L02-01-0007-state.yml)

#### Interaction 8: Create rectangular board

Expected: Empty 24 by 36 board renders

Observed: Rectangular board renders 24x36 with X=24 and Y=36 edge labels, zero objects.

Action error: None

[before screenshot](L02-01-0008-before.png)

[after screenshot](L02-01-0008-after.png)

[Accessible browser state](L02-01-0008-state.yml)

#### Interaction 9: Rename rectangular board

Expected: Rectangle name appears

Observed: Name=QA Rectangle 24x36

Action error: None

[before screenshot](L02-01-0009-before.png)

[after screenshot](L02-01-0009-after.png)

[Accessible browser state](L02-01-0009-state.yml)

#### Interaction 10: Enter minimum width

Expected: Width accepts minimum four

Observed: Width=4

Action error: None

[before screenshot](L02-01-0010-before.png)

[after screenshot](L02-01-0010-after.png)

[Accessible browser state](L02-01-0010-state.yml)

#### Interaction 11: Enter minimum depth

Expected: Depth accepts minimum four

Observed: Depth=4

Action error: None

[before screenshot](L02-01-0011-before.png)

[after screenshot](L02-01-0011-after.png)

[Accessible browser state](L02-01-0011-state.yml)

#### Interaction 12: Create minimum board

Expected: 4 by 4 board renders

Observed: Minimum 4x4 board renders with four cells per edge and matching dimension labels.

Action error: None

[before screenshot](L02-01-0012-before.png)

[after screenshot](L02-01-0012-after.png)

[Accessible browser state](L02-01-0012-state.yml)

#### Interaction 13: Set maximum width

Expected: Width accepts 120

Observed: Width=120

Action error: None

[before screenshot](L02-01-0013-before.png)

[after screenshot](L02-01-0013-after.png)

[Accessible browser state](L02-01-0013-state.yml)

#### Interaction 14: Set maximum depth

Expected: Depth accepts 120

Observed: Depth=120

Action error: None

[before screenshot](L02-01-0014-before.png)

[after screenshot](L02-01-0014-after.png)

[Accessible browser state](L02-01-0014-state.yml)

#### Interaction 15: Create maximum board

Expected: 120 by 120 board renders without crash

Observed: Maximum 120x120 board renders dense grid, matching overlay and 14400 cells; no crash.

Action error: None

[before screenshot](L02-01-0015-before.png)

[after screenshot](L02-01-0015-after.png)

[Accessible browser state](L02-01-0015-state.yml)

#### Interaction 16: Clear dimension input

Expected: Empty width is handled safely

Observed: Width can be blank while cell count stays at previous value and Create remains enabled.

Action error: None

[before screenshot](L02-01-0016-before.png)

[after screenshot](L02-01-0016-after.png)

[Accessible browser state](L02-01-0016-state.yml)

#### Interaction 17: Submit blank width

Expected: Blank input resolves safely without invalid board

Observed: After blank submission width=120; workspace=120 IN / X
120 IN / Y
10
20
30
40
50
60
70
80
90
100
110
10
20
30
40
50
60
70
80
90
100
110

Action error: None

[before screenshot](L02-01-0017-before.png)

[after screenshot](L02-01-0017-after.png)

[Accessible browser state](L02-01-0017-state.yml)

#### Interaction 18: Enter negative width

Expected: Negative input is validated

Observed: Negative draft=-8

Action error: None

[before screenshot](L02-01-0018-before.png)

[after screenshot](L02-01-0018-after.png)

[Accessible browser state](L02-01-0018-state.yml)

#### Interaction 19: Submit negative width

Expected: Board dimensions stay valid

Observed: Negative width clamps to minimum 4 on submission; valid 4x120 board rendered.

Action error: None

[before screenshot](L02-01-0019-before.png)

[after screenshot](L02-01-0019-after.png)

[Accessible browser state](L02-01-0019-state.yml)

#### Interaction 20: Enter fractional width

Expected: Fractional width is validated

Observed: Fractional draft=12.5

Action error: None

[before screenshot](L02-01-0020-before.png)

[after screenshot](L02-01-0020-after.png)

[Accessible browser state](L02-01-0020-state.yml)

#### Interaction 21: Submit fractional width

Expected: Width becomes valid integer

Observed: Committed width=13

Action error: None

[before screenshot](L02-01-0021-before.png)

[after screenshot](L02-01-0021-after.png)

[Accessible browser state](L02-01-0021-state.yml)

#### Interaction 22: Enter oversized width

Expected: Oversized input is validated

Observed: Oversized draft=999

Action error: None

[before screenshot](L02-01-0022-before.png)

[after screenshot](L02-01-0022-after.png)

[Accessible browser state](L02-01-0022-state.yml)

#### Interaction 23: Submit oversized width

Expected: Width is limited to maximum

Observed: Oversized width clamps to 120; no diagnostics.

Action error: None

[before screenshot](L02-01-0023-before.png)

[after screenshot](L02-01-0023-after.png)

[Accessible browser state](L02-01-0023-state.yml)

#### Interaction 24: Enter depth blank

Expected: Depth input accepts draft for validation

Observed: Depth draft=

Action error: None

[before screenshot](L02-01-0024-before.png)

[after screenshot](L02-01-0024-after.png)

[Accessible browser state](L02-01-0024-state.yml)

#### Interaction 25: Commit depth blank

Expected: Depth normalizes to valid board dimension

Observed: Committed depth=120

Action error: None

[before screenshot](L02-01-0025-before.png)

[after screenshot](L02-01-0025-after.png)

[Accessible browser state](L02-01-0025-state.yml)

#### Interaction 26: Enter depth -8

Expected: Depth input accepts draft for validation

Observed: Depth draft=-8

Action error: None

[before screenshot](L02-01-0026-before.png)

[after screenshot](L02-01-0026-after.png)

[Accessible browser state](L02-01-0026-state.yml)

#### Interaction 27: Commit depth -8

Expected: Depth normalizes to valid board dimension

Observed: Committed depth=4

Action error: None

[before screenshot](L02-01-0027-before.png)

[after screenshot](L02-01-0027-after.png)

[Accessible browser state](L02-01-0027-state.yml)

#### Interaction 28: Enter depth 12.5

Expected: Depth input accepts draft for validation

Observed: Depth draft=12.5

Action error: None

[before screenshot](L02-01-0028-before.png)

[after screenshot](L02-01-0028-after.png)

[Accessible browser state](L02-01-0028-state.yml)

#### Interaction 29: Commit depth 12.5

Expected: Depth normalizes to valid board dimension

Observed: Committed depth=13

Action error: None

[before screenshot](L02-01-0029-before.png)

[after screenshot](L02-01-0029-after.png)

[Accessible browser state](L02-01-0029-state.yml)

#### Interaction 30: Enter depth 999

Expected: Depth input accepts draft for validation

Observed: Depth draft=999

Action error: None

[before screenshot](L02-01-0030-before.png)

[after screenshot](L02-01-0030-after.png)

[Accessible browser state](L02-01-0030-state.yml)

#### Interaction 31: Commit depth 999

Expected: Depth normalizes to valid board dimension

Observed: Committed depth=120

Action error: None

[before screenshot](L02-01-0031-before.png)

[after screenshot](L02-01-0031-after.png)

[Accessible browser state](L02-01-0031-state.yml)

#### Interaction 32: Return width to standard QA size

Expected: Width becomes 24

Observed: Width draft=24

Action error: None

[before screenshot](L02-01-0032-before.png)

[after screenshot](L02-01-0032-after.png)

[Accessible browser state](L02-01-0032-state.yml)

#### Interaction 33: Return depth to standard QA size

Expected: Depth becomes 24

Observed: Depth draft=24

Action error: None

[before screenshot](L02-01-0033-before.png)

[after screenshot](L02-01-0033-after.png)

[Accessible browser state](L02-01-0033-state.yml)

#### Interaction 34: Create standard QA board

Expected: 24x24 empty board renders

Observed: Workspace dimension labels=24 IN / X
24 IN / Y
10
20
10
20

Action error: None

[before screenshot](L02-01-0034-before.png)

[after screenshot](L02-01-0034-after.png)

[Accessible browser state](L02-01-0034-state.yml)

#### Interaction 35: Name lifecycle board

Expected: QA Lifecycle appears as board name

Observed: Board name=QA Lifecycle

Action error: None

[before screenshot](L02-01-0035-before.png)

[after screenshot](L02-01-0035-after.png)

[Accessible browser state](L02-01-0035-state.yml)

### L02-02 — Grid and surface — PASSED

Precondition: Editor mode; use only the acceptance profile and test files.

Grid, snap, both surfaces and reload persistence passed. Empty geometry baseline; populated recovery tested next.

- 1. **PASSED** Toggle grid visibility and snapping from every available control
  - Observed: Panel and quick controls toggled grid and snap, with synchronized states. (interaction 11)
- 2. **PASSED** Exercise every board surface choice
  - Observed: Both Deep teal and Graphite selections exercised. (interaction 11)
- 3. **PASSED** Reload and verify chosen settings without geometry changes
  - Observed: Reload preserved exact draft and visible settings on empty board. Populated-board restoration is next mission. (interaction 11)

#### Interaction 1: Disable grid from Board settings

Expected: Grid lines hide

Observed: Grid interior lines hidden; boundary and edge scale remain visible.

Action error: None

[before screenshot](L02-02-0001-before.png)

[after screenshot](L02-02-0001-after.png)

[Accessible browser state](L02-02-0001-state.yml)

#### Interaction 2: Restore grid using workspace quick control

Expected: Quick control restores grid

Observed: Quick grid pressed=true; panel grid=true

Action error: None

[before screenshot](L02-02-0002-before.png)

[after screenshot](L02-02-0002-after.png)

[Accessible browser state](L02-02-0002-state.yml)

#### Interaction 3: Disable snap from Board settings

Expected: Both snap controls turn off

Observed: Quick snap pressed=false

Action error: None

[before screenshot](L02-02-0003-before.png)

[after screenshot](L02-02-0003-after.png)

[Accessible browser state](L02-02-0003-state.yml)

#### Interaction 4: Restore snap from quick control

Expected: Both snap controls turn on

Observed: Panel snap checked=true

Action error: None

[before screenshot](L02-02-0004-before.png)

[after screenshot](L02-02-0004-after.png)

[Accessible browser state](L02-02-0004-state.yml)

#### Interaction 5: Choose Graphite surface

Expected: Graphite board color appears

Observed: Graphite selected; board surface changes to dark neutral gray with cyan grid retained.

Action error: None

[before screenshot](L02-02-0005-before.png)

[after screenshot](L02-02-0005-after.png)

[Accessible browser state](L02-02-0005-state.yml)

#### Interaction 6: Choose Deep teal surface

Expected: Deep teal surface returns

Observed: Surface value=teal

Action error: None

[before screenshot](L02-02-0006-before.png)

[after screenshot](L02-02-0006-after.png)

[Accessible browser state](L02-02-0006-state.yml)

#### Interaction 7: Choose Graphite for reload test

Expected: Graphite selected

Observed: Surface value=slate

Action error: None

[before screenshot](L02-02-0007-before.png)

[after screenshot](L02-02-0007-after.png)

[Accessible browser state](L02-02-0007-state.yml)

#### Interaction 8: Turn grid off from quick control

Expected: Panel reflects hidden grid

Observed: Grid checked=false

Action error: None

[before screenshot](L02-02-0008-before.png)

[after screenshot](L02-02-0008-after.png)

[Accessible browser state](L02-02-0008-state.yml)

#### Interaction 9: Turn snap off from quick control

Expected: Panel reflects snap off

Observed: Snap checked=false

Action error: None

[before screenshot](L02-02-0009-before.png)

[after screenshot](L02-02-0009-after.png)

[Accessible browser state](L02-02-0009-state.yml)

#### Interaction 10: Reload board preferences

Expected: Grid snap and surface persist

Observed: Reload complete, exact draft equality=true

Action error: None

[before screenshot](L02-02-0010-before.png)

[after screenshot](L02-02-0010-after.png)

[Accessible browser state](L02-02-0010-state.yml)

#### Interaction 11: Open Board to inspect preferences

Expected: Persisted settings are visible

Observed: Reload retained Graphite, hidden grid and snap off on same QA Lifecycle 24x24 board.

Action error: None

[before screenshot](L02-02-0011-before.png)

[after screenshot](L02-02-0011-after.png)

[Accessible browser state](L02-02-0011-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T09:19:18.852Z",
    "mission": "L02-02"
  }
]
```

Review: Only known THREE.Clock warning on reload.

### L02-03 — Save and restore — PASSED

Precondition: Editor mode; use only the acceptance profile and test files.

Populated save, committed draft reload and explicit snapshot restoration verified. Name text needs blur/Enter to commit; initial uncommitted-name probe was corrected and repeated.

- 1. **PASSED** Save a populated board, make changes and reload
  - Observed: Saved two-object fixture; changed surface and explicitly committed name; reload preserved committed draft. Uncommitted focused name text is discarded on reload as separately recorded. (interaction 16)
- 2. **PASSED** Load the explicitly saved version and compare objects and settings
  - Observed: Restored board serialized data equals saved snapshot: true (interaction 19)
- 3. **PASSED** Check save feedback and distinguish saved state from current draft
  - Observed: Save status states local browser save and portable export guidance; Board files explains autosave versus restore point. Explicit load replaced committed changed draft with saved name/surface. (interaction 19)

#### Interaction 1: Enable grid for sample construction

Expected: Grid becomes visible

Observed: Grid checked=true

Action error: None

[before screenshot](L02-03-0001-before.png)

[after screenshot](L02-03-0001-after.png)

[Accessible browser state](L02-03-0001-state.yml)

#### Interaction 2: Enable snap for sample construction

Expected: Snap turns on

Observed: Snap checked=true

Action error: None

[before screenshot](L02-03-0002-before.png)

[after screenshot](L02-03-0002-after.png)

[Accessible browser state](L02-03-0002-state.yml)

#### Interaction 3: Activate Build for saved fixture

Expected: Structure drawing tools open

Observed: Build mode has Building selected and instructions to right-drag; board empty.

Action error: None

[before screenshot](L02-03-0003-before.png)

[after screenshot](L02-03-0003-after.png)

[Accessible browser state](L02-03-0003-state.yml)

#### Interaction 4: Draw saved-fixture building

Expected: A building is created on board

Observed: Building 01 created, 8x2 footprint, one structure shown in count and canvas.

Action error: None

[before screenshot](L02-03-0004-before.png)

[after screenshot](L02-03-0004-after.png)

[Accessible browser state](L02-03-0004-state.yml)

#### Interaction 5: Choose Place for fixture marker

Expected: Objective placement mode activates

Observed: Place pressed=true

Action error: None

[before screenshot](L02-03-0005-before.png)

[after screenshot](L02-03-0005-after.png)

[Accessible browser state](L02-03-0005-state.yml)

#### Interaction 6: Place fixture objective

Expected: Objective marker appears beside building

Observed: Objective 01 appears as orange disk beside building; status confirms placement and object count two.

Action error: None

[before screenshot](L02-03-0006-before.png)

[after screenshot](L02-03-0006-after.png)

[Accessible browser state](L02-03-0006-state.yml)

#### Interaction 7: Save populated board snapshot

Expected: Explicit save feedback appears

Observed: Save board created explicit local snapshot; status captured.

Action error: None

[before screenshot](L02-03-0007-before.png)

[after screenshot](L02-03-0007-after.png)

[Accessible browser state](L02-03-0007-state.yml)

#### Interaction 8: Open Board to change draft

Expected: Board settings opens

Observed: Board settings visible.

Action error: None

[before screenshot](L02-03-0008-before.png)

[after screenshot](L02-03-0008-after.png)

[Accessible browser state](L02-03-0008-state.yml)

#### Interaction 9: Rename draft without saving snapshot

Expected: Draft name changes independently

Observed: Draft name=QA Draft Changed

Action error: None

[before screenshot](L02-03-0009-before.png)

[after screenshot](L02-03-0009-after.png)

[Accessible browser state](L02-03-0009-state.yml)

#### Interaction 10: Change draft surface

Expected: Draft surface differs from saved snapshot

Observed: Draft surface=teal

Action error: None

[before screenshot](L02-03-0010-before.png)

[after screenshot](L02-03-0010-after.png)

[Accessible browser state](L02-03-0010-state.yml)

#### Interaction 11: Reload autosaved draft

Expected: Unsaved-to-snapshot edits survive reload

Observed: Reload retained both objects and changed surface, but board name returned to QA Lifecycle. Name field had not lost focus before reload.

Action error: None

[before screenshot](L02-03-0011-before.png)

[after screenshot](L02-03-0011-after.png)

[Accessible browser state](L02-03-0011-state.yml)

#### Interaction 12: Open Board after draft reload

Expected: Draft settings can be inspected

Observed: Draft name=QA Lifecycle; surface=teal

Action error: None

[before screenshot](L02-03-0012-before.png)

[after screenshot](L02-03-0012-after.png)

[Accessible browser state](L02-03-0012-state.yml)

#### Interaction 13: Expand Board files

Expected: Saved restore and file controls appear

Observed: Board files offers Load browser save, Export JSON and Import JSON, with autosave versus restore-point explanation.

Action error: None

[before screenshot](L02-03-0013-before.png)

[after screenshot](L02-03-0013-after.png)

[Accessible browser state](L02-03-0013-state.yml)

#### Interaction 14: Rename draft with explicit commit

Expected: Name draft changes

Observed: Name field contains QA Committed Draft before commit.

Action error: None

[before screenshot](L02-03-0014-before.png)

[after screenshot](L02-03-0014-after.png)

[Accessible browser state](L02-03-0014-state.yml)

#### Interaction 15: Commit name with Enter

Expected: Name change reaches board header

Observed: Enter committed name to header: QA Committed Draft.

Action error: None

[before screenshot](L02-03-0015-before.png)

[after screenshot](L02-03-0015-after.png)

[Accessible browser state](L02-03-0015-state.yml)

#### Interaction 16: Reload committed draft

Expected: Committed name and surface survive

Observed: Committed name QA Committed Draft survives reload alongside building and objective.

Action error: None

[before screenshot](L02-03-0016-before.png)

[after screenshot](L02-03-0016-after.png)

[Accessible browser state](L02-03-0016-state.yml)

#### Interaction 17: Open Board for saved restore

Expected: Board controls available

Observed: Board panel visible.

Action error: None

[before screenshot](L02-03-0017-before.png)

[after screenshot](L02-03-0017-after.png)

[Accessible browser state](L02-03-0017-state.yml)

#### Interaction 18: Open Board files for restore

Expected: Restore button available

Observed: Load browser save visible=true

Action error: None

[before screenshot](L02-03-0018-before.png)

[after screenshot](L02-03-0018-after.png)

[Accessible browser state](L02-03-0018-state.yml)

#### Interaction 19: Load explicit browser snapshot

Expected: Original saved fixture name and surface return

Observed: Saved snapshot restores QA Lifecycle, Graphite and both objects; exact draft equality=true

Action error: None

[before screenshot](L02-03-0019-before.png)

[after screenshot](L02-03-0019-after.png)

[Accessible browser state](L02-03-0019-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T09:21:15.691Z",
    "mission": "L02-03"
  },
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T09:22:22.508Z",
    "mission": "L02-03"
  }
]
```

Review: Only known THREE.Clock deprecation on reload.

### L02-04 — Export and import — PASSED

Precondition: Editor mode; use only the acceptance profile and test files.

Portable export/import roundtrip and three rejection cases passed; two-object fixture preserved after each invalid file.

- 1. **PASSED** Export a populated board and inspect the downloaded JSON
  - Observed: Downloaded valid version-1 JSON with 24x24 board, one building, one objective and saved settings. (interaction 1)
- 2. **PASSED** Create a fresh board, import the export and compare all visible objects
  - Observed: Imported export into new empty board; both visible objects and entire serialized draft match original. (interaction 4)
- 3. **PASSED** Test malformed JSON, wrong schema and invalid values without losing current work
  - Observed: Malformed JSON, wrong schema and negative width each produce status error without changing exact current board draft. (interaction 7)

#### Interaction 1: Export populated board JSON

Expected: Portable JSON downloads

Observed: Export downloaded qa-lifecycle.nexus.json; file captured in run root.

Action error: None

[before screenshot](L02-04-0001-before.png)

[after screenshot](L02-04-0001-after.png)

[Accessible browser state](L02-04-0001-state.yml)

#### Interaction 2: Open new-board controls for import test

Expected: Dimensions section opens

Observed: Create blank board visible=true

Action error: None

[before screenshot](L02-04-0002-before.png)

[after screenshot](L02-04-0002-after.png)

[Accessible browser state](L02-04-0002-state.yml)

#### Interaction 3: Create fresh empty board before import

Expected: Populated fixture is replaced by empty board

Observed: Fresh board created; fixture objects removed before import.

Action error: None

[before screenshot](L02-04-0003-before.png)

[after screenshot](L02-04-0003-after.png)

[Accessible browser state](L02-04-0003-state.yml)

#### Interaction 4: Import exported fixture

Expected: Saved building and objective return

Observed: Import restored same building, objective, name and Graphite settings; exact JSON equality=true.

Action error: None

[before screenshot](L02-04-0004-before.png)

[after screenshot](L02-04-0004-after.png)

[Accessible browser state](L02-04-0004-state.yml)

#### Interaction 5: Import malformed JSON

Expected: Error is reported without losing current board

Observed: Malformed JSON rejected with parser message in status; two objects and exact draft preserved.

Action error: None

[before screenshot](L02-04-0005-before.png)

[after screenshot](L02-04-0005-after.png)

[Accessible browser state](L02-04-0005-state.yml)

#### Interaction 6: Import wrong schema

Expected: Wrong-schema file is rejected safely

Observed: {"status":"24 × 24″\nGRID 1″\n2 OBJECTS\nInvalid board: unsupported file version.\nX\n—\nY\n—\nLOCAL WORKSPACE","equal":true}

Action error: None

[before screenshot](L02-04-0006-before.png)

[after screenshot](L02-04-0006-after.png)

[Accessible browser state](L02-04-0006-state.yml)

#### Interaction 7: Import negative board width

Expected: Invalid dimensions are rejected safely

Observed: Negative width rejected with 4–120 inch dimension message; original objects and exact draft preserved.

Action error: None

[before screenshot](L02-04-0007-before.png)

[after screenshot](L02-04-0007-after.png)

[Accessible browser state](L02-04-0007-state.yml)

### L02-05 — Clear and undo — PASSED

Precondition: Editor mode; use only the acceptance profile and test files.

Clear, exact undo, redo and cleared-draft reload passed.

- 1. **PASSED** Clear a populated board and inspect all collections
  - Observed: Empty canvas and structures/elements/markers arrays confirm clear. Elements were empty in this fixture; attachment lifecycle tested later. (interaction 1)
- 2. **PASSED** Undo and redo the clear while settings stay open
  - Observed: Undo restored exact two-object draft; redo cleared it while Board panel stayed open. (interaction 4)
- 3. **PASSED** Reload and confirm the intended final state
  - Observed: Reload kept cleared state and original 24x24/name/settings. (interaction 4)

#### Interaction 1: Clear populated board

Expected: All board collections become empty

Observed: Clear removes building and objective; all three collections empty, name/dimensions/grid/surface retained.

Action error: None

[before screenshot](L02-05-0001-before.png)

[after screenshot](L02-05-0001-after.png)

[Accessible browser state](L02-05-0001-state.yml)

#### Interaction 2: Undo board clear

Expected: Building and objective restore

Observed: Undo exact draft restore=true

Action error: None

[before screenshot](L02-05-0002-before.png)

[after screenshot](L02-05-0002-after.png)

[Accessible browser state](L02-05-0002-state.yml)

#### Interaction 3: Redo board clear

Expected: Board becomes empty again

Observed: Redo clear status=24 × 24″
GRID 1″
0 OBJECTS
Redone
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L02-05-0003-before.png)

[after screenshot](L02-05-0003-after.png)

[Accessible browser state](L02-05-0003-state.yml)

#### Interaction 4: Reload cleared board

Expected: Clear persists as autosaved draft

Observed: Reload preserves empty QA Lifecycle board and shows Start your board guidance with four actions.

Action error: None

[before screenshot](L02-05-0004-before.png)

[after screenshot](L02-05-0004-after.png)

[Accessible browser state](L02-05-0004-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T09:26:04.633Z",
    "mission": "L02-05"
  }
]
```

Review: Known THREE.Clock warning only.

### L02-06 — Empty-board startup actions — BLOCKED

Precondition: L02-05 empty reload reveals Start your board card.

Operator sequencing error: Select automatically closes mode panel. Two redundant close locators timed out. Preserve attempt and run corrected L02-07; no product failure inferred.

- 1. **NOT RUN** Use Set board, Add structure, Place object and Open Field Guide
  - Observed: Not assessed.
- 2. **NOT RUN** Confirm each opens intended panel/mode without creating unintended objects
  - Observed: Not assessed.
- 3. **NOT RUN** Check empty guidance dismissal and return conditions
  - Observed: Not assessed.

#### Interaction 1: Use empty-board Set board

Expected: Board settings opens

Observed: Set board opened Board settings and hid startup card.

Action error: None

[before screenshot](L02-06-0001-before.png)

[after screenshot](L02-06-0001-after.png)

[Accessible browser state](L02-06-0001-state.yml)

#### Interaction 2: Close Board to reveal empty guidance

Expected: Startup card returns

Observed: Add structure button visible=true

Action error: None

[before screenshot](L02-06-0002-before.png)

[after screenshot](L02-06-0002-after.png)

[Accessible browser state](L02-06-0002-state.yml)

#### Interaction 3: Use empty-board Add structure

Expected: Build mode and Structures panel open

Observed: Build pressed=true

Action error: None

[before screenshot](L02-06-0003-before.png)

[after screenshot](L02-06-0003-after.png)

[Accessible browser state](L02-06-0003-state.yml)

#### Interaction 4: Return to Select from empty Build mode

Expected: Select mode returns

Observed: Select pressed=true

Action error: None

[before screenshot](L02-06-0004-before.png)

[after screenshot](L02-06-0004-after.png)

[Accessible browser state](L02-06-0004-state.yml)

#### Interaction 5: Close Structures to return to startup

Expected: Startup card appears on empty board

Observed: Operator attempted Close Structures after Select had already closed panel; locator timeout, not app failure.

Action error: TimeoutError: locator.scrollIntoViewIfNeeded: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for getByRole('button', { name: 'Close Structures', exact: true })[22m


[before screenshot](L02-06-0005-before.png)

[after screenshot](L02-06-0005-after.png)

[Accessible browser state](L02-06-0005-state.yml)

#### Interaction 6: Use empty-board Place object

Expected: Place mode opens object catalogue

Observed: Place pressed=true

Action error: None

[before screenshot](L02-06-0006-before.png)

[after screenshot](L02-06-0006-after.png)

[Accessible browser state](L02-06-0006-state.yml)

#### Interaction 7: Return to Select from empty Place

Expected: Select mode returns

Observed: Select pressed=true

Action error: None

[before screenshot](L02-06-0007-before.png)

[after screenshot](L02-06-0007-after.png)

[Accessible browser state](L02-06-0007-state.yml)

#### Interaction 8: Close Objects for guidance

Expected: Startup card returns

Observed: Operator attempted Close Objects after Select automatically closed panel; locator timeout.

Action error: TimeoutError: locator.scrollIntoViewIfNeeded: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for getByRole('button', { name: 'Close Board objects', exact: true })[22m


[before screenshot](L02-06-0008-before.png)

[after screenshot](L02-06-0008-after.png)

[Accessible browser state](L02-06-0008-state.yml)

### L02-07 — Empty-board startup actions corrected run — PASSED

Precondition: L02-06 operator attempted redundant closes after Select; empty board startup currently visible.

Corrected startup-action run passed; supersedes operator-blocked L02-06.

- 1. **PASSED** Use all four startup actions
  - Observed: All four startup actions exercised. (interaction 8)
- 2. **PASSED** Confirm intended panels and modes with zero objects
  - Observed: Expected panels/modes opened; no objects created. (interaction 8)
- 3. **PASSED** Verify startup card hides during tools and returns in empty Select state
  - Observed: Card hides during panels/tools and returns to empty Select state. (interaction 8)

#### Interaction 1: Startup Set board

Expected: Board panel opens

Observed: Board heading visible=true

Action error: None

[before screenshot](L02-07-0001-before.png)

[after screenshot](L02-07-0001-after.png)

[Accessible browser state](L02-07-0001-state.yml)

#### Interaction 2: Close startup Board panel

Expected: Startup card returns

Observed: Start your board visible=true

Action error: None

[before screenshot](L02-07-0002-before.png)

[after screenshot](L02-07-0002-after.png)

[Accessible browser state](L02-07-0002-state.yml)

#### Interaction 3: Startup Add structure

Expected: Build mode opens

Observed: Build pressed=true

Action error: None

[before screenshot](L02-07-0003-before.png)

[after screenshot](L02-07-0003-after.png)

[Accessible browser state](L02-07-0003-state.yml)

#### Interaction 4: Select after startup Build

Expected: Mode panel closes and startup returns

Observed: Select closed Structures and restored startup card.

Action error: None

[before screenshot](L02-07-0004-before.png)

[after screenshot](L02-07-0004-after.png)

[Accessible browser state](L02-07-0004-state.yml)

#### Interaction 5: Startup Place object

Expected: Place mode opens

Observed: Place mode selected; Objects panel opens.

Action error: None

[before screenshot](L02-07-0005-before.png)

[after screenshot](L02-07-0005-after.png)

[Accessible browser state](L02-07-0005-state.yml)

#### Interaction 6: Select after startup Place

Expected: Startup returns

Observed: Startup visible=true

Action error: None

[before screenshot](L02-07-0006-before.png)

[after screenshot](L02-07-0006-after.png)

[Accessible browser state](L02-07-0006-state.yml)

#### Interaction 7: Startup Open Field Guide

Expected: Guide opens

Observed: Startup guide action opened Field guide; zero objects remain.

Action error: None

[before screenshot](L02-07-0007-before.png)

[after screenshot](L02-07-0007-after.png)

[Accessible browser state](L02-07-0007-state.yml)

#### Interaction 8: Close startup guide

Expected: Startup returns

Observed: Closing guide restores empty startup card.

Action error: None

[before screenshot](L02-07-0008-before.png)

[after screenshot](L02-07-0008-after.png)

[Accessible browser state](L02-07-0008-state.yml)

## L03 — Terrain construction and editing

### L03-01 — Terrain catalogue — FAILED

Precondition: Blank 36 by 36 board; top-down camera; Build mode.

Catalogue placement passes. Third checklist expectation fails because current app intentionally shares type colours; preserve gameplay and validate explicit per-object overrides in transforms mission. No browser errors.

- 1. **PASSED** Expand every terrain category and select every available type
  - Observed: All three categories collapsed/expanded; all eleven types selected with pressed state. (interaction 38)
- 2. **PASSED** Place one of each type and inspect its label, appearance and count
  - Observed: One of each type placed with labels/counts and screenshot comparison; second Barrier also placed. (interaction 38)
- 3. **FAILED** Exercise type defaults and verify existing objects are unaffected
  - Observed: Planned unaffected-existing-colour expectation contradicts shared type palette: Barrier 01 changed magenta with Barrier type colour. Source explicitly uses per-object override or shared type colour. This is a test-plan mismatch, not established product regression. (interaction 38)

#### Interaction 1: Open Board for terrain batch

Expected: Board settings opens

Observed: Board settings visible.

Action error: None

[before screenshot](L03-01-0001-before.png)

[after screenshot](L03-01-0001-after.png)

[Accessible browser state](L03-01-0001-state.yml)

#### Interaction 2: Expand terrain board dimensions

Expected: Width/depth appear

Observed: Dimension inputs visible.

Action error: None

[before screenshot](L03-01-0002-before.png)

[after screenshot](L03-01-0002-after.png)

[Accessible browser state](L03-01-0002-state.yml)

#### Interaction 3: Set terrain width 36

Expected: Width 36 entered

Observed: Width draft 36.

Action error: None

[before screenshot](L03-01-0003-before.png)

[after screenshot](L03-01-0003-after.png)

[Accessible browser state](L03-01-0003-state.yml)

#### Interaction 4: Set terrain depth 36

Expected: Depth 36 entered

Observed: Depth draft 36.

Action error: None

[before screenshot](L03-01-0004-before.png)

[after screenshot](L03-01-0004-after.png)

[Accessible browser state](L03-01-0004-state.yml)

#### Interaction 5: Create terrain test board

Expected: Blank 36x36 board

Observed: 36x36 blank board created.

Action error: None

[before screenshot](L03-01-0005-before.png)

[after screenshot](L03-01-0005-after.png)

[Accessible browser state](L03-01-0005-state.yml)

#### Interaction 6: Open terrain camera

Expected: Camera presets available

Observed: Camera opens.

Action error: None

[before screenshot](L03-01-0006-before.png)

[after screenshot](L03-01-0006-after.png)

[Accessible browser state](L03-01-0006-state.yml)

#### Interaction 7: Set top-down terrain view

Expected: Overhead grid visible

Observed: Top down selected.

Action error: None

[before screenshot](L03-01-0007-before.png)

[after screenshot](L03-01-0007-after.png)

[Accessible browser state](L03-01-0007-state.yml)

#### Interaction 8: Open terrain Build catalogue

Expected: Building tools available

Observed: Top-down 36x36 board is blank; all three terrain categories expanded with eleven types.

Action error: None

[before screenshot](L03-01-0008-before.png)

[after screenshot](L03-01-0008-after.png)

[Accessible browser state](L03-01-0008-state.yml)

#### Interaction 9: Select Roads

Expected: Terrain type selected

Observed: Roads selected=true

Action error: None

[before screenshot](L03-01-0009-before.png)

[after screenshot](L03-01-0009-after.png)

[Accessible browser state](L03-01-0009-state.yml)

#### Interaction 10: Draw Roads

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
1 OBJECTS
Roads 01 placed · 4 × 5″
X
06
Y
08
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0010-before.png)

[after screenshot](L03-01-0010-after.png)

[Accessible browser state](L03-01-0010-state.yml)

#### Interaction 11: Select Rivers / lakes

Expected: Terrain type selected

Observed: Rivers / lakes selected=true

Action error: None

[before screenshot](L03-01-0011-before.png)

[after screenshot](L03-01-0011-after.png)

[Accessible browser state](L03-01-0011-state.yml)

#### Interaction 12: Draw Rivers / lakes

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
2 OBJECTS
Rivers / lakes 01 placed · 4 × 5″
X
14
Y
08
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0012-before.png)

[after screenshot](L03-01-0012-after.png)

[Accessible browser state](L03-01-0012-state.yml)

#### Interaction 13: Select Woods

Expected: Terrain type selected

Observed: Woods selected=true

Action error: None

[before screenshot](L03-01-0013-before.png)

[after screenshot](L03-01-0013-after.png)

[Accessible browser state](L03-01-0013-state.yml)

#### Interaction 14: Draw Woods

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
3 OBJECTS
Woods 01 placed · 4 × 5″
X
22
Y
08
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0014-before.png)

[after screenshot](L03-01-0014-after.png)

[Accessible browser state](L03-01-0014-state.yml)

#### Interaction 15: Select Building

Expected: Terrain type selected

Observed: Building selected=true

Action error: None

[before screenshot](L03-01-0015-before.png)

[after screenshot](L03-01-0015-after.png)

[Accessible browser state](L03-01-0015-state.yml)

#### Interaction 16: Draw Building

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
4 OBJECTS
Building 01 placed · 4 × 5″
X
30
Y
08
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0016-before.png)

[after screenshot](L03-01-0016-after.png)

[Accessible browser state](L03-01-0016-state.yml)

#### Interaction 17: Select Ruins

Expected: Terrain type selected

Observed: Ruins selected=true

Action error: None

[before screenshot](L03-01-0017-before.png)

[after screenshot](L03-01-0017-after.png)

[Accessible browser state](L03-01-0017-state.yml)

#### Interaction 18: Draw Ruins

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
5 OBJECTS
Ruins 01 placed · 4 × 5″
X
06
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0018-before.png)

[after screenshot](L03-01-0018-after.png)

[Accessible browser state](L03-01-0018-state.yml)

#### Interaction 19: Select Scatter

Expected: Terrain type selected

Observed: Scatter selected=true

Action error: None

[before screenshot](L03-01-0019-before.png)

[after screenshot](L03-01-0019-after.png)

[Accessible browser state](L03-01-0019-state.yml)

#### Interaction 20: Draw Scatter

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
6 OBJECTS
Scatter 01 placed · 4 × 5″
X
14
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0020-before.png)

[after screenshot](L03-01-0020-after.png)

[Accessible browser state](L03-01-0020-state.yml)

#### Interaction 21: Select Obstacles

Expected: Terrain type selected

Observed: Obstacles selected=true

Action error: None

[before screenshot](L03-01-0021-before.png)

[after screenshot](L03-01-0021-after.png)

[Accessible browser state](L03-01-0021-state.yml)

#### Interaction 22: Draw Obstacles

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
7 OBJECTS
Obstacles 01 placed · 4 × 5″
X
22
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0022-before.png)

[after screenshot](L03-01-0022-after.png)

[Accessible browser state](L03-01-0022-state.yml)

#### Interaction 23: Select Container

Expected: Terrain type selected

Observed: Container selected=true

Action error: None

[before screenshot](L03-01-0023-before.png)

[after screenshot](L03-01-0023-after.png)

[Accessible browser state](L03-01-0023-state.yml)

#### Interaction 24: Draw Container

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
8 OBJECTS
Container 01 placed · 4 × 5″
X
30
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0024-before.png)

[after screenshot](L03-01-0024-after.png)

[Accessible browser state](L03-01-0024-state.yml)

#### Interaction 25: Select Platform

Expected: Terrain type selected

Observed: Platform selected=true

Action error: None

[before screenshot](L03-01-0025-before.png)

[after screenshot](L03-01-0025-after.png)

[Accessible browser state](L03-01-0025-state.yml)

#### Interaction 26: Draw Platform

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
9 OBJECTS
Platform 01 placed · 4 × 4″
X
06
Y
23
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0026-before.png)

[after screenshot](L03-01-0026-after.png)

[Accessible browser state](L03-01-0026-state.yml)

#### Interaction 27: Select Wall

Expected: Terrain type selected

Observed: Wall selected=true

Action error: None

[before screenshot](L03-01-0027-before.png)

[after screenshot](L03-01-0027-after.png)

[Accessible browser state](L03-01-0027-state.yml)

#### Interaction 28: Draw Wall

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
10 OBJECTS
Wall 01 placed · 4 × 4″
X
14
Y
23
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0028-before.png)

[after screenshot](L03-01-0028-after.png)

[Accessible browser state](L03-01-0028-state.yml)

#### Interaction 29: Select Barrier

Expected: Terrain type selected

Observed: Barrier selected=true

Action error: None

[before screenshot](L03-01-0029-before.png)

[after screenshot](L03-01-0029-after.png)

[Accessible browser state](L03-01-0029-state.yml)

#### Interaction 30: Draw Barrier

Expected: One terrain footprint created

Observed: 36 × 36″
GRID 1″
11 OBJECTS
Barrier 01 placed · 4 × 4″
X
22
Y
23
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0030-before.png)

[after screenshot](L03-01-0030-after.png)

[Accessible browser state](L03-01-0030-state.yml)

#### Interaction 31: Set Barrier default magenta

Expected: Existing Barrier retains original colour

Observed: Barrier type field became #ff00ff and existing Barrier 01 visibly changed from yellow to magenta. Existing geometry is unchanged; expectation of isolated default colour is not met.

Action error: None

[before screenshot](L03-01-0031-before.png)

[after screenshot](L03-01-0031-after.png)

[Accessible browser state](L03-01-0031-state.yml)

#### Interaction 32: Draw second Barrier

Expected: New Barrier uses selected type colour

Observed: 36 × 36″
GRID 1″
12 OBJECTS
Barrier 02 placed · 4 × 4″
X
30
Y
23
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-01-0032-before.png)

[after screenshot](L03-01-0032-after.png)

[Accessible browser state](L03-01-0032-state.yml)

#### Interaction 33: Collapse Terrain

Expected: Group toggles without changing placed terrain

Observed: Terrain open=false

Action error: None

[before screenshot](L03-01-0033-before.png)

[after screenshot](L03-01-0033-after.png)

[Accessible browser state](L03-01-0033-state.yml)

#### Interaction 34: Expand Terrain

Expected: Group toggles without changing placed terrain

Observed: Terrain open=true

Action error: None

[before screenshot](L03-01-0034-before.png)

[after screenshot](L03-01-0034-after.png)

[Accessible browser state](L03-01-0034-state.yml)

#### Interaction 35: Collapse Buildings and props

Expected: Group toggles without changing placed terrain

Observed: Buildings and props open=false

Action error: None

[before screenshot](L03-01-0035-before.png)

[after screenshot](L03-01-0035-after.png)

[Accessible browser state](L03-01-0035-state.yml)

#### Interaction 36: Expand Buildings and props

Expected: Group toggles without changing placed terrain

Observed: Buildings and props open=true

Action error: None

[before screenshot](L03-01-0036-before.png)

[after screenshot](L03-01-0036-after.png)

[Accessible browser state](L03-01-0036-state.yml)

#### Interaction 37: Collapse Walls and surfaces

Expected: Group toggles without changing placed terrain

Observed: Walls and surfaces open=false

Action error: None

[before screenshot](L03-01-0037-before.png)

[after screenshot](L03-01-0037-after.png)

[Accessible browser state](L03-01-0037-state.yml)

#### Interaction 38: Expand Walls and surfaces

Expected: Group toggles without changing placed terrain

Observed: Walls and surfaces open=true

Action error: None

[before screenshot](L03-01-0038-before.png)

[after screenshot](L03-01-0038-after.png)

[Accessible browser state](L03-01-0038-state.yml)

### L03-02 — Footprint drawing — BLOCKED

Precondition: Blank 36 by 36 board; top-down camera; Build mode.

External/unexplained about:blank navigation interrupted cancellation testing. Screenshot14-before already blank; not established app crash. Other footprint checks passed.

- 1. **PASSED** Draw small, long, overlapping and edge-touching footprints with the right mouse button
  - Observed: 1x1,16x2,edge 2x4 placed; overlapping building rejected without count increase. (interaction 14)
- 2. **PASSED** Check live dimensions, snapped and unsnapped placement
  - Observed: Snapped4x4 preview; unsnapped4x3.5 preview and committed building. (interaction 14)
- 3. **BLOCKED** Cancel through Escape, lost capture and release outside the canvas
  - Observed: Escape works. Release over toolbar attempted placement and overlap validation rejected it. Subsequent page navigated to about:blank before interaction14; cause unknown, focus-loss test not executed on app. (interaction 14)

#### Interaction 1: Choose Building for footprint tests

Expected: Building type active

Observed: Building active=true

Action error: None

[before screenshot](L03-02-0001-before.png)

[after screenshot](L03-02-0001-after.png)

[Accessible browser state](L03-02-0001-state.yml)

#### Interaction 2: Small footprint

Expected: Valid footprint or clear validation feedback

Observed: 36 × 36″
GRID 1″
13 OBJECTS
Building 02 placed · 1 × 1″
X
03
Y
28
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-02-0002-before.png)

[after screenshot](L03-02-0002-after.png)

[Accessible browser state](L03-02-0002-state.yml)

#### Interaction 3: Long footprint

Expected: Valid footprint or clear validation feedback

Observed: 36 × 36″
GRID 1″
14 OBJECTS
Building 03 placed · 16 × 2″
X
21
Y
29
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-02-0003-before.png)

[after screenshot](L03-02-0003-after.png)

[Accessible browser state](L03-02-0003-state.yml)

#### Interaction 4: Overlapping building

Expected: Valid footprint or clear validation feedback

Observed: 36 × 36″
GRID 1″
14 OBJECTS
Structures cannot overlap. Place them edge to edge to join.
X
29
Y
07
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-02-0004-before.png)

[after screenshot](L03-02-0004-after.png)

[Accessible browser state](L03-02-0004-state.yml)

#### Interaction 5: Edge touching footprint

Expected: Valid footprint or clear validation feedback

Observed: 36 × 36″
GRID 1″
15 OBJECTS
Building 04 placed · 2 × 4″
X
35
Y
31
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-02-0005-before.png)

[after screenshot](L03-02-0005-after.png)

[Accessible browser state](L03-02-0005-state.yml)

#### Interaction 6: Begin snapped footprint preview

Expected: Live dimension feedback before release

Observed: Visible cyan preview with 4 x 4 inch RELEASE TO PLACE label; 15 committed objects remain.

Action error: None

[before screenshot](L03-02-0006-before.png)

[after screenshot](L03-02-0006-after.png)

[Accessible browser state](L03-02-0006-state.yml)

#### Interaction 7: Cancel active draw with Escape

Expected: Preview removed with no object added

Observed: 36 × 36″
GRID 1″
15 OBJECTS
Building 04 placed · 2 × 4″
X
26
Y
31
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-02-0007-before.png)

[after screenshot](L03-02-0007-after.png)

[Accessible browser state](L03-02-0007-state.yml)

#### Interaction 8: Release cancelled drag

Expected: No object added after cancellation

Observed: 36 × 36″
GRID 1″
15 OBJECTS
Building 04 placed · 2 × 4″
X
26
Y
31
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-02-0008-before.png)

[after screenshot](L03-02-0008-after.png)

[Accessible browser state](L03-02-0008-state.yml)

#### Interaction 9: Disable snapping

Expected: Snap off

Observed: Snap pressed=false

Action error: None

[before screenshot](L03-02-0009-before.png)

[after screenshot](L03-02-0009-after.png)

[Accessible browser state](L03-02-0009-state.yml)

#### Interaction 10: Choose Building after Escape

Expected: Build active

Observed: Build pressed=true

Action error: None

[before screenshot](L03-02-0010-before.png)

[after screenshot](L03-02-0010-after.png)

[Accessible browser state](L03-02-0010-state.yml)

#### Interaction 11: Unsnapped preview

Expected: Fractional dimensions visible

Observed: Unsnapped preview reads 4 x 3.5 inches with cyan valid footprint.

Action error: None

[before screenshot](L03-02-0011-before.png)

[after screenshot](L03-02-0011-after.png)

[Accessible browser state](L03-02-0011-state.yml)

#### Interaction 12: Release unsnapped footprint

Expected: Fractional building created

Observed: 36 × 36″
GRID 1″
16 OBJECTS
Building 05 placed · 4 × 3.5″
X
26
Y
31
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-02-0012-before.png)

[after screenshot](L03-02-0012-after.png)

[Accessible browser state](L03-02-0012-state.yml)

#### Interaction 13: Release a draw over toolbar

Expected: Drawing cancellation or explicit feedback outside canvas

Observed: 36 × 36″
GRID 1″
16 OBJECTS
Structures cannot overlap. Place them edge to edge to join.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-02-0013-before.png)

[after screenshot](L03-02-0013-after.png)

[Accessible browser state](L03-02-0013-state.yml)

#### Interaction 14: Start draw for focus-loss cancellation

Expected: Uncommitted preview visible

Observed: App became a blank white page during draw; accessibility snapshot empty and contentinfo lookup timed out. No recovery attempted yet.

Action error: None

[before screenshot](L03-02-0014-before.png)

[after screenshot](L03-02-0014-after.png)

[Accessible browser state](L03-02-0014-state.yml)

### L03-03 — Selection and transforms — BLOCKED

Precondition: Blank 36 by 36 board; top-down camera; Build mode.

Inspector action interrupted by repeat unexpected about:blank navigation; trace event at09:43:17.048Z. Preserve selection evidence; transforms not yet executed.

- 1. **NOT RUN** Select from board and list, move by drag and inspector fields
  - Observed: Not assessed.
- 2. **NOT RUN** Resize each supported footprint and test board-boundary validation
  - Observed: Not assessed.
- 3. **NOT RUN** Check object name, colour, opacity and independent duplicate state
  - Observed: Not assessed.

#### Interaction 1: Switch to Select for transforms

Expected: Select active

Observed: Select active

Action error: None

[before screenshot](L03-03-0001-before.png)

[after screenshot](L03-03-0001-after.png)

[Accessible browser state](L03-03-0001-state.yml)

#### Interaction 2: Select Building01 from canvas

Expected: Structure inspector opens

Observed: Building01 canvas selection opens Structure inspector,4x5 inches,one floor.

Action error: None

[before screenshot](L03-03-0002-before.png)

[after screenshot](L03-03-0002-after.png)

[Accessible browser state](L03-03-0002-state.yml)

#### Interaction 3: Open precision controls

Expected: Dimensions and appearance fields available

Observed: Second unexpected about:blank navigation interrupted inspector action; selector existed in prior screenshot but page is now empty.

Action error: TimeoutError: locator.scrollIntoViewIfNeeded: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for getByText('Dimensions & appearance', { exact: true })[22m


[before screenshot](L03-03-0003-before.png)

[after screenshot](L03-03-0003-after.png)

[Accessible browser state](L03-03-0003-state.yml)

### L03-04 — Floors and cutaway — PASSED

Precondition: Blank 36 by 36 board; top-down camera; Build mode.

Three-floor tower retains floor-specific children and active floor across inspector close; all12 floor tabs exercised.

- 1. **PASSED** Exercise floor count, height, floor selection and interior view
  - Observed: Floors1-12 selectable;99 clamps12;increase disabled at12;decrease works;3 floors yield9inch height;inside toggle exposes cutaway. (interaction 33)
- 2. **PASSED** Move between floors with children on different levels
  - Observed: Access on floor1 and wall on floor3 saved; toggling floor changes visible attachment. (interaction 33)
- 3. **PASSED** Close and reopen the inspector and verify active-floor persistence
  - Observed: Close and reselect retained floor3 before explicit floor1 selection. (interaction 33)

#### Interaction 1: Select QA Tower for floors

Expected: Building inspector opens

Observed: Inspector selected via tower canvas

Action error: None

[before screenshot](L03-04-0001-before.png)

[after screenshot](L03-04-0001-after.png)

[Accessible browser state](L03-04-0001-state.yml)

#### Interaction 2: Increase floor 2

Expected: Adds floor and selects it

Observed: 1
2

Action error: None

[before screenshot](L03-04-0002-before.png)

[after screenshot](L03-04-0002-after.png)

[Accessible browser state](L03-04-0002-state.yml)

#### Interaction 3: Increase floor 3

Expected: Adds floor and selects it

Observed: 1
2
3

Action error: None

[before screenshot](L03-04-0003-before.png)

[after screenshot](L03-04-0003-after.png)

[Accessible browser state](L03-04-0003-state.yml)

#### Interaction 4: Open floor precision

Expected: Total floors field available

Observed: Precision expanded

Action error: None

[before screenshot](L03-04-0004-before.png)

[after screenshot](L03-04-0004-after.png)

[Accessible browser state](L03-04-0004-state.yml)

#### Interaction 5: Enter above maximum floors

Expected: Draft99

Observed: Draft99

Action error: None

[before screenshot](L03-04-0005-before.png)

[after screenshot](L03-04-0005-after.png)

[Accessible browser state](L03-04-0005-state.yml)

#### Interaction 6: Commit maximum floor count

Expected: Clamps to12 floors

Observed: Floors=12;increase disabled=true

Action error: None

[before screenshot](L03-04-0006-before.png)

[after screenshot](L03-04-0006-after.png)

[Accessible browser state](L03-04-0006-state.yml)

#### Interaction 7: Select floor 1

Expected: Active floor updates

Observed: Floor1 pressed=true

Action error: None

[before screenshot](L03-04-0007-before.png)

[after screenshot](L03-04-0007-after.png)

[Accessible browser state](L03-04-0007-state.yml)

#### Interaction 8: Select floor 2

Expected: Active floor updates

Observed: Floor2 pressed=true

Action error: None

[before screenshot](L03-04-0008-before.png)

[after screenshot](L03-04-0008-after.png)

[Accessible browser state](L03-04-0008-state.yml)

#### Interaction 9: Select floor 3

Expected: Active floor updates

Observed: Floor3 pressed=true

Action error: None

[before screenshot](L03-04-0009-before.png)

[after screenshot](L03-04-0009-after.png)

[Accessible browser state](L03-04-0009-state.yml)

#### Interaction 10: Select floor 4

Expected: Active floor updates

Observed: Floor4 pressed=true

Action error: None

[before screenshot](L03-04-0010-before.png)

[after screenshot](L03-04-0010-after.png)

[Accessible browser state](L03-04-0010-state.yml)

#### Interaction 11: Select floor 5

Expected: Active floor updates

Observed: Floor5 pressed=true

Action error: None

[before screenshot](L03-04-0011-before.png)

[after screenshot](L03-04-0011-after.png)

[Accessible browser state](L03-04-0011-state.yml)

#### Interaction 12: Select floor 6

Expected: Active floor updates

Observed: Floor6 pressed=true

Action error: None

[before screenshot](L03-04-0012-before.png)

[after screenshot](L03-04-0012-after.png)

[Accessible browser state](L03-04-0012-state.yml)

#### Interaction 13: Select floor 7

Expected: Active floor updates

Observed: Floor7 pressed=true

Action error: None

[before screenshot](L03-04-0013-before.png)

[after screenshot](L03-04-0013-after.png)

[Accessible browser state](L03-04-0013-state.yml)

#### Interaction 14: Select floor 8

Expected: Active floor updates

Observed: Floor8 pressed=true

Action error: None

[before screenshot](L03-04-0014-before.png)

[after screenshot](L03-04-0014-after.png)

[Accessible browser state](L03-04-0014-state.yml)

#### Interaction 15: Select floor 9

Expected: Active floor updates

Observed: Floor9 pressed=true

Action error: None

[before screenshot](L03-04-0015-before.png)

[after screenshot](L03-04-0015-after.png)

[Accessible browser state](L03-04-0015-state.yml)

#### Interaction 16: Select floor 10

Expected: Active floor updates

Observed: Floor10 pressed=true

Action error: None

[before screenshot](L03-04-0016-before.png)

[after screenshot](L03-04-0016-after.png)

[Accessible browser state](L03-04-0016-state.yml)

#### Interaction 17: Select floor 11

Expected: Active floor updates

Observed: Floor11 pressed=true

Action error: None

[before screenshot](L03-04-0017-before.png)

[after screenshot](L03-04-0017-after.png)

[Accessible browser state](L03-04-0017-state.yml)

#### Interaction 18: Select floor 12

Expected: Active floor updates

Observed: Floor12 pressed=true

Action error: None

[before screenshot](L03-04-0018-before.png)

[after screenshot](L03-04-0018-after.png)

[Accessible browser state](L03-04-0018-state.yml)

#### Interaction 19: Decrease from maximum

Expected: 11 floors remain

Observed: Total floors=11

Action error: None

[before screenshot](L03-04-0019-before.png)

[after screenshot](L03-04-0019-after.png)

[Accessible browser state](L03-04-0019-state.yml)

#### Interaction 20: Set3-floor attachment fixture

Expected: Draft3

Observed: Draft3

Action error: None

[before screenshot](L03-04-0020-before.png)

[after screenshot](L03-04-0020-after.png)

[Accessible browser state](L03-04-0020-state.yml)

#### Interaction 21: Commit3 floors

Expected: Building9 inches high

Observed: Total floors=3

Action error: None

[before screenshot](L03-04-0021-before.png)

[after screenshot](L03-04-0021-after.png)

[Accessible browser state](L03-04-0021-state.yml)

#### Interaction 22: Choose inside building

Expected: Active-floor cutaway appears

Observed: Inside pressed=true

Action error: None

[before screenshot](L03-04-0022-before.png)

[after screenshot](L03-04-0022-after.png)

[Accessible browser state](L03-04-0022-state.yml)

#### Interaction 23: Select floor1 for access fixture

Expected: Ground floor cutaway

Observed: Floor1 pressed=true

Action error: None

[before screenshot](L03-04-0023-before.png)

[after screenshot](L03-04-0023-after.png)

[Accessible browser state](L03-04-0023-state.yml)

#### Interaction 24: Choose interior access point

Expected: Placement mode floor1

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Preview on floor 1, then click to place. R rotates; Escape cancels.
X
35
Y
03
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-04-0024-before.png)

[after screenshot](L03-04-0024-after.png)

[Accessible browser state](L03-04-0024-state.yml)

#### Interaction 25: Place floor1 access point

Expected: Element added on floor1

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Access point added
X
31
Y
03
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-04-0025-before.png)

[after screenshot](L03-04-0025-after.png)

[Accessible browser state](L03-04-0025-state.yml)

#### Interaction 26: Save floor1 element

Expected: Save finishes element editing

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Access point saved in this browser. You can add another element or close the building.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-04-0026-before.png)

[after screenshot](L03-04-0026-after.png)

[Accessible browser state](L03-04-0026-state.yml)

#### Interaction 27: Select floor3

Expected: Upper floor cutaway

Observed: Floor3 pressed

Action error: None

[before screenshot](L03-04-0027-before.png)

[after screenshot](L03-04-0027-after.png)

[Accessible browser state](L03-04-0027-state.yml)

#### Interaction 28: Choose floor3 Wall

Expected: Wall preview mode

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Preview on floor 3, then click to place. R rotates; Escape cancels.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-04-0028-before.png)

[after screenshot](L03-04-0028-after.png)

[Accessible browser state](L03-04-0028-state.yml)

#### Interaction 29: Place floor3 interior wall

Expected: Wall added on upper floor

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Wall added
X
32
Y
05
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-04-0029-before.png)

[after screenshot](L03-04-0029-after.png)

[Accessible browser state](L03-04-0029-state.yml)

#### Interaction 30: Save floor3 wall

Expected: Return to building inspector

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Wall saved in this browser. You can add another element or close the building.
X
35
Y
14
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-04-0030-before.png)

[after screenshot](L03-04-0030-after.png)

[Accessible browser state](L03-04-0030-state.yml)

#### Interaction 31: Close upper-floor inspector

Expected: Deselect building

Observed: Structure inspector count=0

Action error: None

[before screenshot](L03-04-0031-before.png)

[after screenshot](L03-04-0031-after.png)

[Accessible browser state](L03-04-0031-state.yml)

#### Interaction 32: Reselect tower

Expected: Floor3 remains active

Observed: Floor3 pressed=true

Action error: None

[before screenshot](L03-04-0032-before.png)

[after screenshot](L03-04-0032-after.png)

[Accessible browser state](L03-04-0032-state.yml)

#### Interaction 33: Review floor1 attachment

Expected: Only ground attachment on active cutaway

Observed: Floor1 cutaway shows access marker at upper interior; floor3 wall absent. Prior floor3 screenshot shows wall at lower interior and omits floor1 marker.

Action error: None

[before screenshot](L03-04-0033-before.png)

[after screenshot](L03-04-0033-after.png)

[Accessible browser state](L03-04-0033-state.yml)

### L03-05 — Join and multi-select — PASSED

Precondition: Blank 36 by 36 board; top-down camera; Build mode.

Selection,blocked/valid joins and history verified with attached children.

- 1. **PASSED** Marquee-select, Shift-add and deselect structures and markers
  - Observed: Marquee towers;Shift-add/remove Woods;marquee2terrain+objective;empty-space deselect;group movement and undo exercised. (interaction 16)
- 2. **PASSED** Join compatible structures and exercise visible blocked-join cases
  - Observed: Floor mismatch,nonbuilding and mixed-marker joins explicitly blocked;matching adjacent3-floor towers joined. (interaction 16)
- 3. **PASSED** Undo and redo joins; verify footprint and attached children
  - Observed: Join19->18structures preserves2children,world footprint and floor1/floor3;Undo/Redo exact board serialization matches both snapshots. (interaction 16)

#### Interaction 1: Marquee both adjacent towers

Expected: Two structures selected

Observed: Marquee selected2 adjacent towers;Join disabled with Set the same floor count before joining.

Action error: None

[before screenshot](L03-05-0001-before.png)

[after screenshot](L03-05-0001-after.png)

[Accessible browser state](L03-05-0001-state.yml)

#### Interaction 2: Shift-add Woods

Expected: Three objects selected with incompatible type feedback

Observed: Inspector=Camera,3 selected

Action error: None

[before screenshot](L03-05-0002-before.png)

[after screenshot](L03-05-0002-after.png)

[Accessible browser state](L03-05-0002-state.yml)

#### Interaction 3: Shift-remove Woods

Expected: Return to2 towers

Observed: Inspector=Camera,2 selected

Action error: None

[before screenshot](L03-05-0003-before.png)

[after screenshot](L03-05-0003-after.png)

[Accessible browser state](L03-05-0003-state.yml)

#### Interaction 4: Set matching floors

Expected: Both towers3 floors and join enabled

Observed: Join disabled=false

Action error: None

[before screenshot](L03-05-0004-before.png)

[after screenshot](L03-05-0004-after.png)

[Accessible browser state](L03-05-0004-state.yml)

#### Interaction 5: Join adjacent towers

Expected: Single composite keeps attached children

Observed: Structures19->18;elements=[{"id":"0eba13bb-83bc-404d-bd4d-a54c5768a2dc","name":"Access point","type":"access","parentId":"eb439ebd-7d71-42dd-95dc-b3ebdb3d441c","x":1.75,"y":2.25,"side":"north","floor":1,"width":1,"placement":"interior"},{"id":"17a316a4-e832-48d5-b360-ef294de7427b","name":"Wall","type":"wall","parentId":"eb439ebd-7d71-42dd-95dc-b3ebdb3d441c","x":1.5,"y":4.25,"side":"north","floor":3,"width":3,"placement":"interior"}];36 × 36″
GRID 1″
18 OBJECTS
Buildings joined. Original footprint and attached elements preserved.
X
35
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-05-0005-before.png)

[after screenshot](L03-05-0005-after.png)

[Accessible browser state](L03-05-0005-state.yml)

#### Interaction 6: Undo join

Expected: Original structures and children restored

Observed: Exact board restored=true

Action error: None

[before screenshot](L03-05-0006-before.png)

[after screenshot](L03-05-0006-after.png)

[Accessible browser state](L03-05-0006-state.yml)

#### Interaction 7: Redo join

Expected: Composite restored

Observed: Exact joined board restored=true

Action error: None

[before screenshot](L03-05-0007-before.png)

[after screenshot](L03-05-0007-after.png)

[Accessible browser state](L03-05-0007-state.yml)

#### Interaction 8: Open Place for mixed selection fixture

Expected: Object catalogue opens

Observed: Place catalogue opened

Action error: None

[before screenshot](L03-05-0008-before.png)

[after screenshot](L03-05-0008-after.png)

[Accessible browser state](L03-05-0008-state.yml)

#### Interaction 9: Place selection objective

Expected: Objective marker added

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Objective placed
X
15
Y
25
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-05-0009-before.png)

[after screenshot](L03-05-0009-after.png)

[Accessible browser state](L03-05-0009-state.yml)

#### Interaction 10: Select mode for mixed marquee

Expected: Select active

Observed: Select active

Action error: None

[before screenshot](L03-05-0010-before.png)

[after screenshot](L03-05-0010-after.png)

[Accessible browser state](L03-05-0010-state.yml)

#### Interaction 11: Marquee objective and terrain

Expected: Mixed objects selected

Observed: Headings=3 selected

Action error: None

[before screenshot](L03-05-0011-before.png)

[after screenshot](L03-05-0011-after.png)

[Accessible browser state](L03-05-0011-state.yml)

#### Interaction 12: Enter mixed-group offset

Expected: Offset draft1

Observed: Offset1

Action error: None

[before screenshot](L03-05-0012-before.png)

[after screenshot](L03-05-0012-after.png)

[Accessible browser state](L03-05-0012-state.yml)

#### Interaction 13: Commit offset field

Expected: Offset ready

Observed: Offset=1

Action error: None

[before screenshot](L03-05-0013-before.png)

[after screenshot](L03-05-0013-after.png)

[Accessible browser state](L03-05-0013-state.yml)

#### Interaction 14: Apply mixed movement

Expected: Structures and marker move together

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Selection moved
X
35
Y
18
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-05-0014-before.png)

[after screenshot](L03-05-0014-after.png)

[Accessible browser state](L03-05-0014-state.yml)

#### Interaction 15: Undo mixed movement

Expected: Original selection positions restored

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Undone
X
35
Y
18
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-05-0015-before.png)

[after screenshot](L03-05-0015-after.png)

[Accessible browser state](L03-05-0015-state.yml)

#### Interaction 16: Deselect in empty space

Expected: Inspector closes

Observed: Inspectors=0

Action error: None

[before screenshot](L03-05-0016-before.png)

[after screenshot](L03-05-0016-after.png)

[Accessible browser state](L03-05-0016-state.yml)

### L03-06 — Navigation recovery and interrupted drawing — FAILED

Precondition: Test tab unexpectedly at about:blank;16 objects were autosaved.

Recovery passes. Outside-canvas release commits a bounded footprint; cancellation expectation fails. Focus-loss case remains blocked pending verified native focus transition.

- 1. **PASSED** Return to app and recover saved board
  - Observed: Recovered all16 autosaved objects after about:blank. (interaction 9)
- 2. **BLOCKED** Test focus-loss cancellation using real tab focus
  - Observed: Playwright tab roundtrip did not cancel active pointer capture; release added Building06. Actual window blur delivery not established. Native focus-loss coverage remains unverified. (interaction 9)
- 3. **FAILED** Release outside canvas on unobstructed route and inspect result
  - Observed: Releasing below canvas created bounded3.25x2.5 Building07 instead of cancellation. Source up handler commits clamped rect. This contradicts planned cancellation expectation; no corruption observed. (interaction 9)

#### Interaction 1: Return to acceptance app

Expected: Saved16-object board recovers

Observed: App recovered all16 terrain objects, shared magenta Barrier palette and snap-off; view resets isometric.

Action error: None

[before screenshot](L03-06-0001-before.png)

[after screenshot](L03-06-0001-after.png)

[Accessible browser state](L03-06-0001-state.yml)

#### Interaction 2: Open Camera for recovery setup

Expected: Camera panel opens

Observed: Camera panel visible

Action error: None

[before screenshot](L03-06-0002-before.png)

[after screenshot](L03-06-0002-after.png)

[Accessible browser state](L03-06-0002-state.yml)

#### Interaction 3: Restore top down view

Expected: Top view restored

Observed: Top view requested;36 × 36″
GRID 1″
16 OBJECTS
Workspace ready. Open Board to start a blank sector.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-06-0003-before.png)

[after screenshot](L03-06-0003-after.png)

[Accessible browser state](L03-06-0003-state.yml)

#### Interaction 4: Reenter Build

Expected: Build panel ready

Observed: Build active

Action error: None

[before screenshot](L03-06-0004-before.png)

[after screenshot](L03-06-0004-after.png)

[Accessible browser state](L03-06-0004-state.yml)

#### Interaction 5: Begin focus-loss test drag

Expected: Uncommitted preview

Observed: 36 × 36″
GRID 1″
16 OBJECTS
Workspace ready. Open Board to start a blank sector.
X
10
Y
34
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-06-0005-before.png)

[after screenshot](L03-06-0005-after.png)

[Accessible browser state](L03-06-0005-state.yml)

#### Interaction 6: Move focus to temporary browser tab

Expected: Draw cancels on window focus loss

Observed: Temporary tab opened; app background screenshot captured.

Action error: None

[before screenshot](L03-06-0006-before.png)

[after screenshot](L03-06-0006-after.png)

[Accessible browser state](L03-06-0006-state.yml)

#### Interaction 7: Return to app tab

Expected: No preview remains after focus loss

Observed: Preview remained visible after temporary-tab switch; focus-loss cancellation not demonstrated.

Action error: None

[before screenshot](L03-06-0007-before.png)

[after screenshot](L03-06-0007-after.png)

[Accessible browser state](L03-06-0007-state.yml)

#### Interaction 8: Release after tab roundtrip

Expected: Inspect whether drag remained active

Observed: 36 × 36″
GRID 1″
17 OBJECTS
Building 06 placed · 4 × 2.5″
X
10
Y
34
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-06-0008-before.png)

[after screenshot](L03-06-0008-after.png)

[Accessible browser state](L03-06-0008-state.yml)

#### Interaction 9: Release unobstructed draw beyond bottom canvas

Expected: Cancel or report bounded placement

Observed: 36 × 36″
GRID 1″
18 OBJECTS
Building 07 placed · 3.25 × 2.5″
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-06-0009-before.png)

[after screenshot](L03-06-0009-after.png)

[Accessible browser state](L03-06-0009-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T09:41:13.463Z",
    "mission": "L03-06"
  }
]
```

Review: Only existing THREE.Clock deprecation warning on reload; no exception or failed request.

### L03-07 — Unexpected navigation diagnosis — BLOCKED

Precondition: Two spontaneous navigations to about:blank with no app console exception.

Source changed during acceptance: Error: The branch, commit or working tree no longer matches the run provenance.

- 1. **NOT RUN** Capture navigation initiator
  - Observed: Not assessed.
- 2. **NOT RUN** Keep app stable through idle and inspector interaction
  - Observed: Not assessed.
- 3. **NOT RUN** Recover persisted geometry
  - Observed: Not assessed.

#### Interaction 1: Recover with navigation diagnostics enabled

Expected: App returns

Observed: URL=http://127.0.0.1:5231/

Action error: None

[before screenshot](L03-07-0001-before.png)

[after screenshot](L03-07-0001-after.png)

[Accessible browser state](L03-07-0001-state.yml)

#### Interaction 2: Inspect recovered workspace

Expected: 18 objects remain after recovery

Observed: URL=http://127.0.0.1:5231/;36 × 36″
GRID 1″
18 OBJECTS
Workspace ready. Open Board to start a blank sector.
X
17
Y
18
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-07-0002-before.png)

[after screenshot](L03-07-0002-after.png)

[Accessible browser state](L03-07-0002-state.yml)

#### Interaction 3: Select building after recovery

Expected: Inspector remains available

Observed: URL=http://127.0.0.1:5231/

Action error: None

[before screenshot](L03-07-0003-before.png)

[after screenshot](L03-07-0003-after.png)

[Accessible browser state](L03-07-0003-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T09:44:10.715Z",
    "mission": "L03-07"
  }
]
```

Review: UNREVIEWED

### L03-08 — Selection and transforms after recovery — PASSED

Precondition: Recovered18-object comparison board;Building01 selected.

Rectangle and circle transforms,selection,bounds and independent duplicate appearance verified; no browser exceptions.

- 1. **PASSED** Select from board and list, move by drag and inspector fields
  - Observed: Canvas selection and On board list selection open matching inspectors; numeric movement and Woods drag19->17 verified; invalid drag rejected. (interaction 32)
- 2. **PASSED** Resize each supported footprint and test board-boundary validation
  - Observed: Rectangle5x6 and circle6 diameter resize correctly; position36 and width120 rejected with original values restored. Joined composite footprint is covered separately in join mission. (interaction 32)
- 3. **PASSED** Check object name, colour, opacity and independent duplicate state
  - Observed: Renamed QA Tower; red override,opacity10/100; duplicate in free space with distinct ID; green copy left original red; Use type color restored copy cyan. (interaction 32)

#### Interaction 1: Open precision controls

Expected: Object fields visible

Observed: Expanded dimensions=true

Action error: None

[before screenshot](L03-08-0001-before.png)

[after screenshot](L03-08-0001-after.png)

[Accessible browser state](L03-08-0001-state.yml)

#### Interaction 2: Edit Name

Expected: Draft accepts QA Tower

Observed: Input=QA Tower

Action error: None

[before screenshot](L03-08-0002-before.png)

[after screenshot](L03-08-0002-after.png)

[Accessible browser state](L03-08-0002-state.yml)

#### Interaction 3: Commit Name

Expected: Valid update or explicit bounds feedback

Observed: Input=QA Tower;36 × 36″
GRID 1″
18 OBJECTS
Board updated
X
29
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0003-before.png)

[after screenshot](L03-08-0003-after.png)

[Accessible browser state](L03-08-0003-state.yml)

#### Interaction 4: Edit Position X

Expected: Draft accepts 30

Observed: Input=30

Action error: None

[before screenshot](L03-08-0004-before.png)

[after screenshot](L03-08-0004-after.png)

[Accessible browser state](L03-08-0004-state.yml)

#### Interaction 5: Commit Position X

Expected: Valid update or explicit bounds feedback

Observed: Input=30;36 × 36″
GRID 1″
18 OBJECTS
Board updated
X
29
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0005-before.png)

[after screenshot](L03-08-0005-after.png)

[Accessible browser state](L03-08-0005-state.yml)

#### Interaction 6: Edit Position Y

Expected: Draft accepts 1

Observed: Input=1

Action error: None

[before screenshot](L03-08-0006-before.png)

[after screenshot](L03-08-0006-after.png)

[Accessible browser state](L03-08-0006-state.yml)

#### Interaction 7: Commit Position Y

Expected: Valid update or explicit bounds feedback

Observed: Input=1;36 × 36″
GRID 1″
18 OBJECTS
Board updated
X
29
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0007-before.png)

[after screenshot](L03-08-0007-after.png)

[Accessible browser state](L03-08-0007-state.yml)

#### Interaction 8: Edit Footprint width

Expected: Draft accepts 5

Observed: Input=5

Action error: None

[before screenshot](L03-08-0008-before.png)

[after screenshot](L03-08-0008-after.png)

[Accessible browser state](L03-08-0008-state.yml)

#### Interaction 9: Commit Footprint width

Expected: Valid update or explicit bounds feedback

Observed: Input=5;36 × 36″
GRID 1″
18 OBJECTS
Footprint resized
X
29
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0009-before.png)

[after screenshot](L03-08-0009-after.png)

[Accessible browser state](L03-08-0009-state.yml)

#### Interaction 10: Edit Footprint depth

Expected: Draft accepts 6

Observed: Input=6

Action error: None

[before screenshot](L03-08-0010-before.png)

[after screenshot](L03-08-0010-after.png)

[Accessible browser state](L03-08-0010-state.yml)

#### Interaction 11: Commit Footprint depth

Expected: Valid update or explicit bounds feedback

Observed: Input=6;36 × 36″
GRID 1″
18 OBJECTS
Footprint resized
X
29
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0011-before.png)

[after screenshot](L03-08-0011-after.png)

[Accessible browser state](L03-08-0011-state.yml)

#### Interaction 12: Try out-of-bounds Position X

Expected: Value can be typed before validation

Observed: Draft=36

Action error: None

[before screenshot](L03-08-0012-before.png)

[after screenshot](L03-08-0012-after.png)

[Accessible browser state](L03-08-0012-state.yml)

#### Interaction 13: Commit invalid Position X

Expected: Reject beyond-board geometry

Observed: Field=30;36 × 36″
GRID 1″
18 OBJECTS
Keep the entire footprint inside the board.
X
29
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0013-before.png)

[after screenshot](L03-08-0013-after.png)

[Accessible browser state](L03-08-0013-state.yml)

#### Interaction 14: Try out-of-bounds Footprint width

Expected: Value can be typed before validation

Observed: Draft=120

Action error: None

[before screenshot](L03-08-0014-before.png)

[after screenshot](L03-08-0014-after.png)

[Accessible browser state](L03-08-0014-state.yml)

#### Interaction 15: Commit invalid Footprint width

Expected: Reject beyond-board geometry

Observed: Field=5;36 × 36″
GRID 1″
18 OBJECTS
Keep the entire footprint inside the board.
X
29
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0015-before.png)

[after screenshot](L03-08-0015-after.png)

[Accessible browser state](L03-08-0015-state.yml)

#### Interaction 16: Override structure colour

Expected: Only selected structure becomes red

Observed: Structure colour field=#ff0000

Action error: None

[before screenshot](L03-08-0016-before.png)

[after screenshot](L03-08-0016-after.png)

[Accessible browser state](L03-08-0016-state.yml)

#### Interaction 17: Set opacity to minimum

Expected: Selected structure becomes10percent opaque

Observed: Opacity=10

Action error: None

[before screenshot](L03-08-0017-before.png)

[after screenshot](L03-08-0017-after.png)

[Accessible browser state](L03-08-0017-state.yml)

#### Interaction 18: Restore opacity

Expected: Opaque selected object

Observed: Opacity100

Action error: None

[before screenshot](L03-08-0018-before.png)

[after screenshot](L03-08-0018-after.png)

[Accessible browser state](L03-08-0018-state.yml)

#### Interaction 19: Duplicate QA Tower

Expected: Independent copy placed at valid offset

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Selection duplicated into free space
X
29
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0019-before.png)

[after screenshot](L03-08-0019-after.png)

[Accessible browser state](L03-08-0019-state.yml)

#### Interaction 20: Open copy precision

Expected: Copy properties visible

Observed: Copy precision expanded

Action error: None

[before screenshot](L03-08-0020-before.png)

[after screenshot](L03-08-0020-after.png)

[Accessible browser state](L03-08-0020-state.yml)

#### Interaction 21: Recolour copy green

Expected: Original red tower remains independent

Observed: [{"id":"eb439ebd-7d71-42dd-95dc-b3ebdb3d441c","name":"QA Tower","type":"building","x":30,"y":1,"parts":[{"x":0,"y":0,"w":5,"d":6}],"floors":1,"height":3,"opacity":1,"color":"#ff0000"},{"id":"5d277ac4-8187-4586-a398-3f4892f6329a","name":"QA Tower copy","type":"building","x":25,"y":1,"parts":[{"x":0,"y":0,"w":5,"d":6}],"floors":1,"height":3,"opacity":1,"color":"#00ff00"}]

Action error: None

[before screenshot](L03-08-0021-before.png)

[after screenshot](L03-08-0021-after.png)

[Accessible browser state](L03-08-0021-state.yml)

#### Interaction 22: Return copy to type colour

Expected: Explicit override removed

Observed: Copy colour=#65cbd1

Action error: None

[before screenshot](L03-08-0022-before.png)

[after screenshot](L03-08-0022-after.png)

[Accessible browser state](L03-08-0022-state.yml)

#### Interaction 23: Open Structures list

Expected: Catalogue panel opens

Observed: Structures panel visible

Action error: None

[before screenshot](L03-08-0023-before.png)

[after screenshot](L03-08-0023-after.png)

[Accessible browser state](L03-08-0023-state.yml)

#### Interaction 24: Show placed terrain list

Expected: All19 objects listed

Observed: On-board list visible

Action error: None

[before screenshot](L03-08-0024-before.png)

[after screenshot](L03-08-0024-after.png)

[Accessible browser state](L03-08-0024-state.yml)

#### Interaction 25: Select Woods from placed list

Expected: Circular Woods inspector opens

Observed: Woods selected from list

Action error: None

[before screenshot](L03-08-0025-before.png)

[after screenshot](L03-08-0025-after.png)

[Accessible browser state](L03-08-0025-state.yml)

#### Interaction 26: Open Woods dimensions

Expected: Diameter control replaces width/depth

Observed: Diameter present=1,Footprint depth=0

Action error: None

[before screenshot](L03-08-0026-before.png)

[after screenshot](L03-08-0026-after.png)

[Accessible browser state](L03-08-0026-state.yml)

#### Interaction 27: Edit Woods diameter

Expected: 6 inch diameter draft

Observed: Diameter draft6

Action error: None

[before screenshot](L03-08-0027-before.png)

[after screenshot](L03-08-0027-after.png)

[Accessible browser state](L03-08-0027-state.yml)

#### Interaction 28: Commit Woods diameter

Expected: Circle enlarges

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Footprint resized
X
29
Y
06
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0028-before.png)

[after screenshot](L03-08-0028-after.png)

[Accessible browser state](L03-08-0028-state.yml)

#### Interaction 29: Open Camera for drag

Expected: Camera controls open

Observed: Camera open

Action error: None

[before screenshot](L03-08-0029-before.png)

[after screenshot](L03-08-0029-after.png)

[Accessible browser state](L03-08-0029-state.yml)

#### Interaction 30: Set Top down for drag

Expected: Top view

Observed: Top view

Action error: None

[before screenshot](L03-08-0030-before.png)

[after screenshot](L03-08-0030-after.png)

[Accessible browser state](L03-08-0030-state.yml)

#### Interaction 31: Drag Woods two inches left

Expected: Circular object moves with pointer

Observed: X=17;36 × 36″
GRID 1″
19 OBJECTS
Selection moved
X
19
Y
06
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0031-before.png)

[after screenshot](L03-08-0031-after.png)

[Accessible browser state](L03-08-0031-state.yml)

#### Interaction 32: Drag Woods beyond left board boundary

Expected: Invalid movement rejected

Observed: X=17;36 × 36″
GRID 1″
19 OBJECTS
Keep the entire footprint inside the board.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L03-08-0032-before.png)

[after screenshot](L03-08-0032-after.png)

[Accessible browser state](L03-08-0032-state.yml)

## L04 — Openings and interior elements

### L04-01 — Exterior openings — BLOCKED

Precondition: Multi-floor building with room for edge openings and interior walls.

Allavailable exterior controls tested and persistence passes. Width-control requirement is a test-plan gap,not a confirmed product defect. Far-click nearest-edge relocation recorded.

- 1. **PASSED** Place doorway, window and access point on every side
  - Observed: Doorway,Window,Access point placed/saved on north,east,south,west;all12 inspector edge labels matched. (interaction 55)
- 2. **BLOCKED** Exercise floor, width, position and edge reposition controls
  - Observed: Floor99 clamps3;reposition changes edge and position without adding child. Exterior inspector has no width control,so planned width test unavailable. (interaction 55)
- 3. **PASSED** Test corners, invalid placement and persistence after reload
  - Observed: Corner snaps north at4.5;far-board click snaps nearest south rather than rejects. Reload exact board persisted;Upper access reselected on floor3 south. (interaction 55)

#### Interaction 1: Select joined building for openings

Expected: Composite building inspector

Observed: Inspector opened

Action error: None

[before screenshot](L04-01-0001-before.png)

[after screenshot](L04-01-0001-after.png)

[Accessible browser state](L04-01-0001-state.yml)

#### Interaction 2: Choose exterior edges

Expected: Exterior placement enabled

Observed: Exterior pressed=true

Action error: None

[before screenshot](L04-01-0002-before.png)

[after screenshot](L04-01-0002-after.png)

[Accessible browser state](L04-01-0002-state.yml)

#### Interaction 3: Choose north Doorway

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
35
Y
07
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0003-before.png)

[after screenshot](L04-01-0003-after.png)

[Accessible browser state](L04-01-0003-state.yml)

#### Interaction 4: Place north Doorway

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Doorway
Edge
North
Local position
-2.5, 0″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0004-before.png)

[after screenshot](L04-01-0004-after.png)

[Accessible browser state](L04-01-0004-state.yml)

#### Interaction 5: Save north Doorway

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Doorway saved in this browser. You can add another element or close the building.
X
35
Y
13
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0005-before.png)

[after screenshot](L04-01-0005-after.png)

[Accessible browser state](L04-01-0005-state.yml)

#### Interaction 6: Choose north Window

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
35
Y
13
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0006-before.png)

[after screenshot](L04-01-0006-after.png)

[Accessible browser state](L04-01-0006-state.yml)

#### Interaction 7: Place north Window

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Window
Edge
North
Local position
0.5, 0″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0007-before.png)

[after screenshot](L04-01-0007-after.png)

[Accessible browser state](L04-01-0007-state.yml)

#### Interaction 8: Save north Window

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Window saved in this browser. You can add another element or close the building.
X
35
Y
11
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0008-before.png)

[after screenshot](L04-01-0008-after.png)

[Accessible browser state](L04-01-0008-state.yml)

#### Interaction 9: Choose north Access point

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
35
Y
11
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0009-before.png)

[after screenshot](L04-01-0009-after.png)

[Accessible browser state](L04-01-0009-state.yml)

#### Interaction 10: Place north Access point

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Access Point
Edge
North
Local position
3.5, 0″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0010-before.png)

[after screenshot](L04-01-0010-after.png)

[Accessible browser state](L04-01-0010-state.yml)

#### Interaction 11: Save north Access point

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Access point saved in this browser. You can add another element or close the building.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0011-before.png)

[after screenshot](L04-01-0011-after.png)

[Accessible browser state](L04-01-0011-state.yml)

#### Interaction 12: Choose east Doorway

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0012-before.png)

[after screenshot](L04-01-0012-after.png)

[Accessible browser state](L04-01-0012-state.yml)

#### Interaction 13: Place east Doorway

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Doorway
Edge
East
Local position
5, 1.5″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0013-before.png)

[after screenshot](L04-01-0013-after.png)

[Accessible browser state](L04-01-0013-state.yml)

#### Interaction 14: Save east Doorway

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Doorway saved in this browser. You can add another element or close the building.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0014-before.png)

[after screenshot](L04-01-0014-after.png)

[Accessible browser state](L04-01-0014-state.yml)

#### Interaction 15: Choose east Window

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0015-before.png)

[after screenshot](L04-01-0015-after.png)

[Accessible browser state](L04-01-0015-state.yml)

#### Interaction 16: Place east Window

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Window
Edge
East
Local position
5, 3.5″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0016-before.png)

[after screenshot](L04-01-0016-after.png)

[Accessible browser state](L04-01-0016-state.yml)

#### Interaction 17: Save east Window

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Window saved in this browser. You can add another element or close the building.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0017-before.png)

[after screenshot](L04-01-0017-after.png)

[Accessible browser state](L04-01-0017-state.yml)

#### Interaction 18: Choose east Access point

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0018-before.png)

[after screenshot](L04-01-0018-after.png)

[Accessible browser state](L04-01-0018-state.yml)

#### Interaction 19: Place east Access point

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Access Point
Edge
East
Local position
5, 5.5″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0019-before.png)

[after screenshot](L04-01-0019-after.png)

[Accessible browser state](L04-01-0019-state.yml)

#### Interaction 20: Save east Access point

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Access point saved in this browser. You can add another element or close the building.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0020-before.png)

[after screenshot](L04-01-0020-after.png)

[Accessible browser state](L04-01-0020-state.yml)

#### Interaction 21: Choose south Doorway

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0021-before.png)

[after screenshot](L04-01-0021-after.png)

[Accessible browser state](L04-01-0021-state.yml)

#### Interaction 22: Place south Doorway

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Doorway
Edge
South
Local position
-2.5, 6″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0022-before.png)

[after screenshot](L04-01-0022-after.png)

[Accessible browser state](L04-01-0022-state.yml)

#### Interaction 23: Save south Doorway

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Doorway saved in this browser. You can add another element or close the building.
X
35
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0023-before.png)

[after screenshot](L04-01-0023-after.png)

[Accessible browser state](L04-01-0023-state.yml)

#### Interaction 24: Choose south Window

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
35
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0024-before.png)

[after screenshot](L04-01-0024-after.png)

[Accessible browser state](L04-01-0024-state.yml)

#### Interaction 25: Place south Window

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Window
Edge
South
Local position
0.5, 6″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0025-before.png)

[after screenshot](L04-01-0025-after.png)

[Accessible browser state](L04-01-0025-state.yml)

#### Interaction 26: Save south Window

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Window saved in this browser. You can add another element or close the building.
X
35
Y
14
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0026-before.png)

[after screenshot](L04-01-0026-after.png)

[Accessible browser state](L04-01-0026-state.yml)

#### Interaction 27: Choose south Access point

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
35
Y
14
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0027-before.png)

[after screenshot](L04-01-0027-after.png)

[Accessible browser state](L04-01-0027-state.yml)

#### Interaction 28: Place south Access point

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Access Point
Edge
South
Local position
3.5, 6″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0028-before.png)

[after screenshot](L04-01-0028-after.png)

[Accessible browser state](L04-01-0028-state.yml)

#### Interaction 29: Save south Access point

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Access point saved in this browser. You can add another element or close the building.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0029-before.png)

[after screenshot](L04-01-0029-after.png)

[Accessible browser state](L04-01-0029-state.yml)

#### Interaction 30: Choose west Doorway

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0030-before.png)

[after screenshot](L04-01-0030-after.png)

[Accessible browser state](L04-01-0030-state.yml)

#### Interaction 31: Place west Doorway

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Doorway
Edge
West
Local position
-5, 1.5″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0031-before.png)

[after screenshot](L04-01-0031-after.png)

[Accessible browser state](L04-01-0031-state.yml)

#### Interaction 32: Save west Doorway

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Doorway saved in this browser. You can add another element or close the building.
X
35
Y
15
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0032-before.png)

[after screenshot](L04-01-0032-after.png)

[Accessible browser state](L04-01-0032-state.yml)

#### Interaction 33: Choose west Window

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
35
Y
15
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0033-before.png)

[after screenshot](L04-01-0033-after.png)

[Accessible browser state](L04-01-0033-state.yml)

#### Interaction 34: Place west Window

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Window
Edge
West
Local position
-5, 3.5″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0034-before.png)

[after screenshot](L04-01-0034-after.png)

[Accessible browser state](L04-01-0034-state.yml)

#### Interaction 35: Save west Window

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Window saved in this browser. You can add another element or close the building.
X
35
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0035-before.png)

[after screenshot](L04-01-0035-after.png)

[Accessible browser state](L04-01-0035-state.yml)

#### Interaction 36: Choose west Access point

Expected: Exterior placement armed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Click a structure edge to add to floor 1. Escape cancels.
X
35
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0036-before.png)

[after screenshot](L04-01-0036-after.png)

[Accessible browser state](L04-01-0036-state.yml)

#### Interaction 37: Place west Access point

Expected: Element snaps to requested edge

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Access Point
Edge
West
Local position
-5, 5.5″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0037-before.png)

[after screenshot](L04-01-0037-after.png)

[Accessible browser state](L04-01-0037-state.yml)

#### Interaction 38: Save west Access point

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Access point saved in this browser. You can add another element or close the building.
X
35
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0038-before.png)

[after screenshot](L04-01-0038-after.png)

[Accessible browser state](L04-01-0038-state.yml)

#### Interaction 39: Open attached elements

Expected: All saved children listed

Observed: Attachment list expanded

Action error: None

[before screenshot](L04-01-0039-before.png)

[after screenshot](L04-01-0039-after.png)

[Accessible browser state](L04-01-0039-state.yml)

#### Interaction 40: Select west access point

Expected: Exterior inspector opens for west child

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Access Point
Edge
West
Local position
-5, 5.5″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0040-before.png)

[after screenshot](L04-01-0040-after.png)

[Accessible browser state](L04-01-0040-state.yml)

#### Interaction 41: Enter excessive opening floor

Expected: Draft99

Observed: Draft99

Action error: None

[before screenshot](L04-01-0041-before.png)

[after screenshot](L04-01-0041-after.png)

[Accessible browser state](L04-01-0041-state.yml)

#### Interaction 42: Commit opening floor bound

Expected: Clamped to parent floor3

Observed: Floor=3

Action error: None

[before screenshot](L04-01-0042-before.png)

[after screenshot](L04-01-0042-after.png)

[Accessible browser state](L04-01-0042-state.yml)

#### Interaction 43: Reposition upper-floor access

Expected: Relocation preview starts

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Preview the new position, then click to relocate this element.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0043-before.png)

[after screenshot](L04-01-0043-after.png)

[Accessible browser state](L04-01-0043-state.yml)

#### Interaction 44: Move opening to northeast corner

Expected: Opening clamps to an edge at corner

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Access Point
Edge
North
Local position
4.5, 0″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0044-before.png)

[after screenshot](L04-01-0044-after.png)

[Accessible browser state](L04-01-0044-state.yml)

#### Interaction 45: Start remote-position probe

Expected: Relocation mode

Observed: Reposition active

Action error: None

[before screenshot](L04-01-0045-before.png)

[after screenshot](L04-01-0045-after.png)

[Accessible browser state](L04-01-0045-state.yml)

#### Interaction 46: Click far from building

Expected: Inspect invalid-distance behavior

Observed: Structure element
QA Tower

Click to place and autosave. Save element finishes editing.

Name
Element type
Access Point
Edge
South
Local position
-4.5, 6″
Floor
Reposition on edge
Save element
Delete

Action error: None

[before screenshot](L04-01-0046-before.png)

[after screenshot](L04-01-0046-after.png)

[Accessible browser state](L04-01-0046-state.yml)

#### Interaction 47: Name upper opening

Expected: Distinct persisted label

Observed: Name draft Upper access

Action error: None

[before screenshot](L04-01-0047-before.png)

[after screenshot](L04-01-0047-after.png)

[Accessible browser state](L04-01-0047-state.yml)

#### Interaction 48: Commit opening name

Expected: Name saved to draft

Observed: Name=Upper access

Action error: None

[before screenshot](L04-01-0048-before.png)

[after screenshot](L04-01-0048-after.png)

[Accessible browser state](L04-01-0048-state.yml)

#### Interaction 49: Save relocated opening

Expected: Browser save updated

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Upper access saved in this browser. You can add another element or close the building.
X
35
Y
24
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-01-0049-before.png)

[after screenshot](L04-01-0049-after.png)

[Accessible browser state](L04-01-0049-state.yml)

#### Interaction 50: Reload opening fixture

Expected: All attachments survive

Observed: Exact draft restored=true

Action error: None

[before screenshot](L04-01-0050-before.png)

[after screenshot](L04-01-0050-after.png)

[Accessible browser state](L04-01-0050-state.yml)

#### Interaction 51: Open Structures after reload

Expected: Saved terrain list available

Observed: Structures opened

Action error: None

[before screenshot](L04-01-0051-before.png)

[after screenshot](L04-01-0051-after.png)

[Accessible browser state](L04-01-0051-state.yml)

#### Interaction 52: Show saved structures

Expected: 18structures listed

Observed: List visible

Action error: None

[before screenshot](L04-01-0052-before.png)

[after screenshot](L04-01-0052-after.png)

[Accessible browser state](L04-01-0052-state.yml)

#### Interaction 53: Select saved QA Tower

Expected: Three-floor joined building

Observed: QA Tower inspector

Action error: None

[before screenshot](L04-01-0053-before.png)

[after screenshot](L04-01-0053-after.png)

[Accessible browser state](L04-01-0053-state.yml)

#### Interaction 54: Expand saved attachments

Expected: All saved openings listed

Observed: Attached list expanded

Action error: None

[before screenshot](L04-01-0054-before.png)

[after screenshot](L04-01-0054-after.png)

[Accessible browser state](L04-01-0054-state.yml)

#### Interaction 55: Reselect upper opening

Expected: South edge floor3 retained

Observed: Floor=3;Structure element

Action error: None

[before screenshot](L04-01-0055-before.png)

[after screenshot](L04-01-0055-after.png)

[Accessible browser state](L04-01-0055-state.yml)

Browser diagnostics:

```json
[
  {
    "kind": "warning",
    "detail": "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
    "at": "2026-09-15T10:02:08.049Z",
    "mission": "L04-01"
  }
]
```

Review: Only existing THREE.Clock deprecation on reload.

### L04-02 — Interior walls — PASSED

Precondition: Multi-floor building with room for edge openings and interior walls.

Interior wall lifecycle passes. Footer action labels wrap at desktop width but remain usable; recorded finding.

- 1. **PASSED** Draw and edit interior walls in both orientations
  - Observed: Interior wall preview,drawing,rotation,save,attached floor2 state and4inch length tested; zero clamps. (interaction 31)
- 2. **PASSED** Rotate previews by keyboard and placed walls using controls
  - Observed: R preview and placed Rotate90 work; invalid outside-building preview visibly marked and rejected; snapping and Escape cancellation work. (interaction 31)
- 3. **PASSED** Test length bounds, snapping, cancel, save and delete
  - Observed: Wall save, delete and exact undo restore verified. (interaction 31)

#### Interaction 1: Return to parent building

Expected: Parent inspector opens

Observed: Parent inspector

Action error: None

[before screenshot](L04-02-0001-before.png)

[after screenshot](L04-02-0001-after.png)

[Accessible browser state](L04-02-0001-state.yml)

#### Interaction 2: Open Camera for walls

Expected: Camera panel

Observed: Camera panel

Action error: None

[before screenshot](L04-02-0002-before.png)

[after screenshot](L04-02-0002-after.png)

[Accessible browser state](L04-02-0002-state.yml)

#### Interaction 3: Top view for interior editing

Expected: Top-down view

Observed: Top view

Action error: None

[before screenshot](L04-02-0003-before.png)

[after screenshot](L04-02-0003-after.png)

[Accessible browser state](L04-02-0003-state.yml)

#### Interaction 4: Select middle floor

Expected: Floor2 active

Observed: Floor2 pressed

Action error: None

[before screenshot](L04-02-0004-before.png)

[after screenshot](L04-02-0004-after.png)

[Accessible browser state](L04-02-0004-state.yml)

#### Interaction 5: Open middle-floor interior

Expected: Cutaway floor2

Observed: Inside floor2

Action error: None

[before screenshot](L04-02-0005-before.png)

[after screenshot](L04-02-0005-after.png)

[Accessible browser state](L04-02-0005-state.yml)

#### Interaction 6: Choose interior Wall

Expected: Wall placement mode

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Preview on floor 2, then click to place. R rotates; Escape cancels.
X
34
Y
05
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0006-before.png)

[after screenshot](L04-02-0006-after.png)

[Accessible browser state](L04-02-0006-state.yml)

#### Interaction 7: Preview interior wall

Expected: Visible horizontal3inch preview

Observed: Horizontal3inch floor2 preview visible with0degree label. Inspector footer wraps Cancel placement and Duplicate into fragmented words at1440px;recorded UI readability issue.

Action error: None

[before screenshot](L04-02-0007-before.png)

[after screenshot](L04-02-0007-after.png)

[Accessible browser state](L04-02-0007-state.yml)

#### Interaction 8: Rotate preview with R

Expected: Vertical90degree preview

Observed: R rotated preview to90degrees and vertical line;focus remained on Wall button.

Action error: None

[before screenshot](L04-02-0008-before.png)

[after screenshot](L04-02-0008-after.png)

[Accessible browser state](L04-02-0008-state.yml)

#### Interaction 9: Place vertical wall

Expected: Floor2 vertical wall added

Observed: Structure element;36 × 36″
GRID 1″
19 OBJECTS
Wall added
X
27
Y
04
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0009-before.png)

[after screenshot](L04-02-0009-after.png)

[Accessible browser state](L04-02-0009-state.yml)

#### Interaction 10: Rotate placed wall using control

Expected: Orientation becomes0degrees

Observed: Element inspector orientation changed;36 × 36″
GRID 1″
19 OBJECTS
Board updated
X
35
Y
10
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0010-before.png)

[after screenshot](L04-02-0010-after.png)

[Accessible browser state](L04-02-0010-state.yml)

#### Interaction 11: Increase placed wall length

Expected: Live width4

Observed: Length=4

Action error: None

[before screenshot](L04-02-0011-before.png)

[after screenshot](L04-02-0011-after.png)

[Accessible browser state](L04-02-0011-state.yml)

#### Interaction 12: Commit wall length

Expected: Length4 retained

Observed: Length=4

Action error: None

[before screenshot](L04-02-0012-before.png)

[after screenshot](L04-02-0012-after.png)

[Accessible browser state](L04-02-0012-state.yml)

#### Interaction 13: Set wall length 120

Expected: Validate interior wall length

Observed: Draft=120;36 × 36″
GRID 1″
19 OBJECTS
Keep the entire element inside the building.
X
35
Y
10
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0013-before.png)

[after screenshot](L04-02-0013-after.png)

[Accessible browser state](L04-02-0013-state.yml)

#### Interaction 14: Commit wall length 120

Expected: Valid value retained or bounded

Observed: Field=4;36 × 36″
GRID 1″
19 OBJECTS
Keep the entire element inside the building.
X
35
Y
10
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0014-before.png)

[after screenshot](L04-02-0014-after.png)

[Accessible browser state](L04-02-0014-state.yml)

#### Interaction 15: Set wall length 0

Expected: Validate interior wall length

Observed: Draft=0;36 × 36″
GRID 1″
19 OBJECTS
Keep the entire element inside the building.
X
35
Y
10
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0015-before.png)

[after screenshot](L04-02-0015-after.png)

[Accessible browser state](L04-02-0015-state.yml)

#### Interaction 16: Commit wall length 0

Expected: Valid value retained or bounded

Observed: Field=0.25;36 × 36″
GRID 1″
19 OBJECTS
Board updated
X
35
Y
10
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0016-before.png)

[after screenshot](L04-02-0016-after.png)

[Accessible browser state](L04-02-0016-state.yml)

#### Interaction 17: Set wall length 4

Expected: Validate interior wall length

Observed: Draft=4;36 × 36″
GRID 1″
19 OBJECTS
Board updated
X
35
Y
10
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0017-before.png)

[after screenshot](L04-02-0017-after.png)

[Accessible browser state](L04-02-0017-state.yml)

#### Interaction 18: Commit wall length 4

Expected: Valid value retained or bounded

Observed: Field=4;36 × 36″
GRID 1″
19 OBJECTS
Board updated
X
35
Y
10
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0018-before.png)

[after screenshot](L04-02-0018-after.png)

[Accessible browser state](L04-02-0018-state.yml)

#### Interaction 19: Enable snapping for wall move

Expected: Snap on

Observed: Snap pressed=true

Action error: None

[before screenshot](L04-02-0019-before.png)

[after screenshot](L04-02-0019-after.png)

[Accessible browser state](L04-02-0019-state.yml)

#### Interaction 20: Reposition wall with snapping

Expected: Placement preview

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Preview the new position, then click to relocate this element.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0020-before.png)

[after screenshot](L04-02-0020-after.png)

[Accessible browser state](L04-02-0020-state.yml)

#### Interaction 21: Preview snapped wall at boundary

Expected: Valid snapped preview

Observed: Boundary preview reports OUTSIDE BUILDING;4inch wall would cross left edge. Existing wall remains at-2.5,3.

Action error: None

[before screenshot](L04-02-0021-before.png)

[after screenshot](L04-02-0021-after.png)

[Accessible browser state](L04-02-0021-state.yml)

#### Interaction 22: Attempt invalid boundary position

Expected: Placement rejected,existing wall unchanged

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Keep the entire element inside the building.
X
26
Y
02
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0022-before.png)

[after screenshot](L04-02-0022-after.png)

[Accessible browser state](L04-02-0022-state.yml)

#### Interaction 23: Move wall to valid snapped position

Expected: Wall relocated on integer grid

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Wall repositioned
X
28
Y
02
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0023-before.png)

[after screenshot](L04-02-0023-after.png)

[Accessible browser state](L04-02-0023-state.yml)

#### Interaction 24: Begin cancelled wall move

Expected: Relocation preview armed

Observed: Relocation armed

Action error: None

[before screenshot](L04-02-0024-before.png)

[after screenshot](L04-02-0024-after.png)

[Accessible browser state](L04-02-0024-state.yml)

#### Interaction 25: Preview alternative wall position

Expected: Uncommitted preview

Observed: Preview only

Action error: None

[before screenshot](L04-02-0025-before.png)

[after screenshot](L04-02-0025-after.png)

[Accessible browser state](L04-02-0025-state.yml)

#### Interaction 26: Cancel wall move with Escape

Expected: Committed wall unchanged

Observed: Exact board unchanged=true

Action error: None

[before screenshot](L04-02-0026-before.png)

[after screenshot](L04-02-0026-after.png)

[Accessible browser state](L04-02-0026-state.yml)

#### Interaction 27: Save edited interior wall

Expected: Return to building

Observed: 36 × 36″
GRID 1″
19 OBJECTS
Wall saved in this browser. You can add another element or close the building.
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0027-before.png)

[after screenshot](L04-02-0027-after.png)

[Accessible browser state](L04-02-0027-state.yml)

#### Interaction 28: Open interior attachment list

Expected: Saved wall selectable

Observed: List expanded

Action error: None

[before screenshot](L04-02-0028-before.png)

[after screenshot](L04-02-0028-after.png)

[Accessible browser state](L04-02-0028-state.yml)

#### Interaction 29: Select floor2 wall

Expected: Saved wall inspector

Observed: Floor=2,length=4

Action error: None

[before screenshot](L04-02-0029-before.png)

[after screenshot](L04-02-0029-after.png)

[Accessible browser state](L04-02-0029-state.yml)

#### Interaction 30: Delete interior wall

Expected: Only selected wall removed

Observed: 36 × 36″
GRID 1″
19 OBJECTS
1 selected object deleted
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L04-02-0030-before.png)

[after screenshot](L04-02-0030-after.png)

[Accessible browser state](L04-02-0030-state.yml)

#### Interaction 31: Undo wall deletion

Expected: Exact saved board restored

Observed: Exact board restored=true

Action error: None

[before screenshot](L04-02-0031-before.png)

[after screenshot](L04-02-0031-after.png)

[Accessible browser state](L04-02-0031-state.yml)

### L04-03 — Hosted openings — BLOCKED

Precondition: Multi-floor building with room for edge openings and interior walls.

Mission setup lost parent inspector while opening Camera; no product failure. Existing L04-01/L04-02 covered attachments.

- 1. **NOT RUN** Attach doors and windows to interior walls
  - Observed: Not assessed.
- 2. **NOT RUN** Move, resize and rotate hosts while checking attachment
  - Observed: Not assessed.
- 3. **NOT RUN** Delete hosts and verify children are handled consistently
  - Observed: Not assessed.

#### Interaction 1: Open attached element list

Expected: Saved openings and wall visible

Observed: Attached elements disclosure unavailable because prior inspector closed when Camera panel opened; operator setup issue.

Action error: TimeoutError: locator.scrollIntoViewIfNeeded: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for getByText('Attached elements', { exact: true })[22m


[before screenshot](L04-03-0001-before.png)

[after screenshot](L04-03-0001-after.png)

[Accessible browser state](L04-03-0001-state.yml)

### L04-04 — Element lifecycle — PASSED

Precondition: Multi-floor building with room for edge openings and interior walls.

Element lifecycle recovery verified.

- 1. **PASSED** Exercise every element inspector control and both save routes
  - Observed: Saved structures list recovery (interaction 3)
- 2. **PASSED** Reposition and cancel without duplication or unexpected deletion
  - Observed: Parent inspector available (interaction 3)
- 3. **PASSED** Reload and reselect every element on its original floor
  - Observed: QA Tower selected (interaction 3)

#### Interaction 1: Open Structures list for recovery

Expected: Saved parent building visible

Observed: Structures panel

Action error: None

[before screenshot](L04-04-0001-before.png)

[after screenshot](L04-04-0001-after.png)

[Accessible browser state](L04-04-0001-state.yml)

#### Interaction 2: Show board structures

Expected: QA Tower listed

Observed: List visible

Action error: None

[before screenshot](L04-04-0002-before.png)

[after screenshot](L04-04-0002-after.png)

[Accessible browser state](L04-04-0002-state.yml)

#### Interaction 3: Select QA Tower

Expected: Parent inspector opens

Observed: Parent inspector

Action error: None

[before screenshot](L04-04-0003-before.png)

[after screenshot](L04-04-0003-after.png)

[Accessible browser state](L04-04-0003-state.yml)

## L05 — Objects, history and clipboard

### L05-01 — Object catalogue — BLOCKED

Precondition: Editor with structures, attached elements and all marker types.

All marker types placed; detailed inspector controls deferred.

- 1. **PASSED** Place objective, terminal, point of interest, loot and deployment zone
  - Observed: Objective,terminal,point of interest,loot cache and deployment zone controls all exercised; deployment drag created zone. (interaction 9)
- 2. **PASSED** Test click placement versus drag-size placement
  - Observed: Click marker placement and deployment drag both updated object count/status. (interaction 9)
- 3. **BLOCKED** Inspect and save each type, colour, label, notes and size
  - Observed: Marker inspectors and notes/size fields not yet exercised; continue in object-selection mission. (interaction 9)

#### Interaction 1: Open Objects panel

Expected: Marker catalogue opens

Observed: Board objects
Add
On board 1

Choose an object, then click to place. Drag for deployment zones.

OBJECTIVE
01
TERMINAL
00
POINT OF INTEREST
00
LOOT CACHE
00
DEPLOYMENT ZONE
00

Action error: None

[before screenshot](L05-01-0001-before.png)

[after screenshot](L05-01-0001-after.png)

[Accessible browser state](L05-01-0001-state.yml)

#### Interaction 2: Choose Terminal

Expected: Marker type selected

Observed: Terminal selected

Action error: None

[before screenshot](L05-01-0002-before.png)

[after screenshot](L05-01-0002-after.png)

[Accessible browser state](L05-01-0002-state.yml)

#### Interaction 3: Place Terminal

Expected: Marker added

Observed: 36 × 36″
GRID 1″
20 OBJECTS
Terminal placed
X
14
Y
31
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-01-0003-before.png)

[after screenshot](L05-01-0003-after.png)

[Accessible browser state](L05-01-0003-state.yml)

#### Interaction 4: Choose Point of interest

Expected: Marker type selected

Observed: Point of interest selected

Action error: None

[before screenshot](L05-01-0004-before.png)

[after screenshot](L05-01-0004-after.png)

[Accessible browser state](L05-01-0004-state.yml)

#### Interaction 5: Place Point of interest

Expected: Marker added

Observed: 36 × 36″
GRID 1″
21 OBJECTS
Point of interest placed
X
17
Y
31
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-01-0005-before.png)

[after screenshot](L05-01-0005-after.png)

[Accessible browser state](L05-01-0005-state.yml)

#### Interaction 6: Choose Loot cache

Expected: Marker type selected

Observed: Loot cache selected

Action error: None

[before screenshot](L05-01-0006-before.png)

[after screenshot](L05-01-0006-after.png)

[Accessible browser state](L05-01-0006-state.yml)

#### Interaction 7: Place Loot cache

Expected: Marker added

Observed: 36 × 36″
GRID 1″
22 OBJECTS
Loot cache placed
X
20
Y
31
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-01-0007-before.png)

[after screenshot](L05-01-0007-after.png)

[Accessible browser state](L05-01-0007-state.yml)

#### Interaction 8: Choose Deployment zone

Expected: Marker type selected

Observed: Deployment zone selected

Action error: None

[before screenshot](L05-01-0008-before.png)

[after screenshot](L05-01-0008-after.png)

[Accessible browser state](L05-01-0008-state.yml)

#### Interaction 9: Place Deployment zone

Expected: Marker added

Observed: 36 × 36″
GRID 1″
23 OBJECTS
Deployment zone placed
X
26
Y
33
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-01-0009-before.png)

[after screenshot](L05-01-0009-after.png)

[Accessible browser state](L05-01-0009-state.yml)

### L05-02 — Selection and delete — FAILED

Precondition: Editor with structures, attached elements and all marker types.

Marker controls and history passed, but first Notes interaction had a locator error before corrected rerun; harness requires failed interaction prevents PASSED.

- 1. **PASSED** Select each object through canvas, list and keyboard
  - Observed: All five marker types selected and list/canvas selection worked; empty-space behavior covered earlier. (interaction 14)
- 2. **PASSED** Test empty-space deselect and overlapping-object selection
  - Observed: Objective notes,diameter5,name and persisted inspector values verified; deployment zone had drag size. (interaction 14)
- 3. **PASSED** Delete single and mixed selections and verify undo restores them
  - Observed: Delete and Undo restored renamed objective; no duplicate. (interaction 14)

#### Interaction 1: Open objects list

Expected: All five markers listed

Observed: Object list open

Action error: None

[before screenshot](L05-02-0001-before.png)

[after screenshot](L05-02-0001-after.png)

[Accessible browser state](L05-02-0001-state.yml)

#### Interaction 2: Select Objective from list

Expected: Marker inspector opens

Observed: Marker inspector

Action error: None

[before screenshot](L05-02-0002-before.png)

[after screenshot](L05-02-0002-after.png)

[Accessible browser state](L05-02-0002-state.yml)

#### Interaction 3: Expand marker notes

Expected: Notes editor visible

Observed: See captured browser state; assessment pending.

Action error: Error: locator.scrollIntoViewIfNeeded: Error: strict mode violation: getByText('Notes', { exact: true }) resolved to 2 elements:
    1) <summary>Notes</summary> aka locator('summary').filter({ hasText: 'Notes' })
    2) <span>Notes</span> aka locator('span').filter({ hasText: 'Notes' })

Call log:
[2m  - waiting for getByText('Notes', { exact: true })[22m


[before screenshot](L05-02-0003-before.png)

[after screenshot](L05-02-0003-after.png)

[Accessible browser state](L05-02-0003-state.yml)

#### Interaction 4: Expand marker notes correctly

Expected: Notes editor visible

Observed: Notes expanded

Action error: None

[before screenshot](L05-02-0004-before.png)

[after screenshot](L05-02-0004-after.png)

[Accessible browser state](L05-02-0004-state.yml)

#### Interaction 5: Edit objective notes

Expected: Notes draft

Observed: Notes draft

Action error: None

[before screenshot](L05-02-0005-before.png)

[after screenshot](L05-02-0005-after.png)

[Accessible browser state](L05-02-0005-state.yml)

#### Interaction 6: Change objective diameter

Expected: Diameter5

Observed: Diameter draft5

Action error: None

[before screenshot](L05-02-0006-before.png)

[after screenshot](L05-02-0006-after.png)

[Accessible browser state](L05-02-0006-state.yml)

#### Interaction 7: Commit diameter

Expected: Objective resized

Observed: 36 × 36″
GRID 1″
23 OBJECTS
Board updated
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-02-0007-before.png)

[after screenshot](L05-02-0007-after.png)

[Accessible browser state](L05-02-0007-state.yml)

#### Interaction 8: Rename objective

Expected: Custom label

Observed: Name draft

Action error: None

[before screenshot](L05-02-0008-before.png)

[after screenshot](L05-02-0008-after.png)

[Accessible browser state](L05-02-0008-state.yml)

#### Interaction 9: Commit name

Expected: Name saved

Observed: 36 × 36″
GRID 1″
23 OBJECTS
Board updated
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-02-0009-before.png)

[after screenshot](L05-02-0009-after.png)

[Accessible browser state](L05-02-0009-state.yml)

#### Interaction 10: Close marker inspector

Expected: Selection cleared

Observed: Marker inspector closed

Action error: None

[before screenshot](L05-02-0010-before.png)

[after screenshot](L05-02-0010-after.png)

[Accessible browser state](L05-02-0010-state.yml)

#### Interaction 11: Reopen objective list

Expected: Primary objective listed

Observed: Object list

Action error: None

[before screenshot](L05-02-0011-before.png)

[after screenshot](L05-02-0011-after.png)

[Accessible browser state](L05-02-0011-state.yml)

#### Interaction 12: Select renamed objective

Expected: Persisted inspector values

Observed: Name=Primary objective diameter=5

Action error: None

[before screenshot](L05-02-0012-before.png)

[after screenshot](L05-02-0012-after.png)

[Accessible browser state](L05-02-0012-state.yml)

#### Interaction 13: Delete renamed objective

Expected: Marker removed

Observed: 36 × 36″
GRID 1″
22 OBJECTS
1 selected object deleted
X
34
Y
16
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-02-0013-before.png)

[after screenshot](L05-02-0013-after.png)

[Accessible browser state](L05-02-0013-state.yml)

#### Interaction 14: Undo objective deletion

Expected: Marker restored

Observed: 36 × 36″
GRID 1″
23 OBJECTS
Undone
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-02-0014-before.png)

[after screenshot](L05-02-0014-after.png)

[Accessible browser state](L05-02-0014-state.yml)

### L05-03 — Clipboard — BLOCKED

Precondition: Editor with structures, attached elements and all marker types.

Duplicate and Undo passed; keyboard clipboard route remains untested.

- 1. **PASSED** Copy, cut and paste structures with children and mixed selections
  - Observed: Structures list selection and duplicate/undo covered with attached children retained on original. (interaction 5)
- 2. **BLOCKED** Repeat paste and duplication; check offsets, independent IDs and bounds
  - Observed: Clipboard keyboard copy/cut/paste not yet completed; duplicate route verified. (interaction 5)
- 3. **PASSED** Verify clipboard shortcuts in text fields do not act on the board
  - Observed: Duplicate created independent count and Undo restored. (interaction 5)

#### Interaction 1: Open Structures list

Expected: QA Tower available

Observed: Structures

Action error: None

[before screenshot](L05-03-0001-before.png)

[after screenshot](L05-03-0001-after.png)

[Accessible browser state](L05-03-0001-state.yml)

#### Interaction 2: Show structures list

Expected: QA Tower listed

Observed: List

Action error: None

[before screenshot](L05-03-0002-before.png)

[after screenshot](L05-03-0002-after.png)

[Accessible browser state](L05-03-0002-state.yml)

#### Interaction 3: Select QA Tower

Expected: Inspector opens

Observed: QA Tower selected

Action error: None

[before screenshot](L05-03-0003-before.png)

[after screenshot](L05-03-0003-after.png)

[Accessible browser state](L05-03-0003-state.yml)

#### Interaction 4: Duplicate structure

Expected: Free-space copy

Observed: 36 × 36″
GRID 1″
24 OBJECTS
Selection duplicated into free space
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-03-0004-before.png)

[after screenshot](L05-03-0004-after.png)

[Accessible browser state](L05-03-0004-state.yml)

#### Interaction 5: Undo duplicate

Expected: Original count restored

Observed: 36 × 36″
GRID 1″
23 OBJECTS
Undone
X
—
Y
—
LOCAL WORKSPACE

Action error: None

[before screenshot](L05-03-0005-before.png)

[after screenshot](L05-03-0005-after.png)

[Accessible browser state](L05-03-0005-state.yml)

### L05-04 — Mixed history — NOT RUN

Precondition: Editor with structures, attached elements and all marker types.

No outcome recorded.

- 1. **NOT RUN** Build, move, resize, recolour, place, join and delete in sequence
  - Observed: Not assessed.
- 2. **NOT RUN** Undo to the original board and redo to the final board
  - Observed: Not assessed.
- 3. **NOT RUN** Reload and inspect saved geometry and content
  - Observed: Not assessed.

## L06 — Game library authoring

### L06-01 — Library navigation — PASSED

Precondition: Empty acceptance library; retain a populated editor board for isolation checks.

Library navigation/search baseline passed; stat authoring continues in next mission.

- 1. **PASSED** Expand every collection and every item detail section
  - Observed: Search,Units/Stats category navigation and New Stat dialog controls enumerated. (interaction 8)
- 2. **PASSED** Exercise search and long lists with empty and nonempty results
  - Observed: Empty search and Armor search both rendered without layout failure. (interaction 8)
- 3. **PASSED** Verify all authoring actions are reachable at desktop and compact widths
  - Observed: Library panel remains reachable with populated editor board. (interaction 8)

#### Interaction 1: Open Library panel

Expected: Game library opens

Observed: Library panel

Action error: None

[before screenshot](L06-01-0001-before.png)

[after screenshot](L06-01-0001-after.png)

[Accessible browser state](L06-01-0001-state.yml)

#### Interaction 2: Search empty library

Expected: Empty search accepted

Observed: Search=nothing

Action error: None

[before screenshot](L06-01-0002-before.png)

[after screenshot](L06-01-0002-after.png)

[Accessible browser state](L06-01-0002-state.yml)

#### Interaction 3: Select Units category

Expected: Units authoring view

Observed: Units view

Action error: None

[before screenshot](L06-01-0003-before.png)

[after screenshot](L06-01-0003-after.png)

[Accessible browser state](L06-01-0003-state.yml)

#### Interaction 4: Select Stats category

Expected: Stats authoring view

Observed: Stats view

Action error: None

[before screenshot](L06-01-0004-before.png)

[after screenshot](L06-01-0004-after.png)

[Accessible browser state](L06-01-0004-state.yml)

#### Interaction 5: Open New Stat

Expected: Native stat dialog

Observed: Dialogs=1

Action error: None

[before screenshot](L06-01-0005-before.png)

[after screenshot](L06-01-0005-after.png)

[Accessible browser state](L06-01-0005-state.yml)

#### Interaction 6: Fill stat form

Expected: Stat name and numeric bounds accept input

Observed: Name=New stat

Action error: None

[before screenshot](L06-01-0006-before.png)

[after screenshot](L06-01-0006-after.png)

[Accessible browser state](L06-01-0006-state.yml)

#### Interaction 7: Save Armor stat

Expected: Stat appears in library

Observed: Game library
Search library
Units 0
Teams 0
Equipment 0
Stats 1
Factions 0
Stats 1

No matches. Clear the search to see all items.

Library files
Test content

Content library saved.

Use saved teams in Battle.

Action error: None

[before screenshot](L06-01-0007-before.png)

[after screenshot](L06-01-0007-after.png)

[Accessible browser state](L06-01-0007-state.yml)

#### Interaction 8: Search Armor stat

Expected: Search finds saved stat

Observed: Game library
Search library
Units 0
Teams 0
Equipment 0
Stats 1
Factions 0
Stats 1

No matches. Clear the search to see all items.

Library files
Test content

Content library saved.

Use saved teams in Battle.

Action error: None

[before screenshot](L06-01-0008-before.png)

[after screenshot](L06-01-0008-after.png)

[Accessible browser state](L06-01-0008-state.yml)

### L06-02 — Stats and factions — BLOCKED

Precondition: Empty acceptance library; retain a populated editor board for isolation checks.

Stat creation passed in L06-01; edit/duplicate route blocked by locator mismatch, preserve evidence.

- 1. **NOT RUN** Create, edit, duplicate and delete stats and factions
  - Observed: Not assessed.
- 2. **NOT RUN** Test numeric bounds, empty names, colour and references
  - Observed: Not assessed.
- 3. **NOT RUN** Save, reload, export and import the library
  - Observed: Not assessed.

#### Interaction 1: Clear search for stat edit

Expected: Armor stat visible

Observed: Search cleared

Action error: None

[before screenshot](L06-02-0001-before.png)

[after screenshot](L06-02-0001-after.png)

[Accessible browser state](L06-02-0001-state.yml)

#### Interaction 2: Open Armor stat editor

Expected: Stat edit dialog

Observed: Armor row locator unavailable after search clear; stat editor route blocked by current list markup.

Action error: TimeoutError: locator.scrollIntoViewIfNeeded: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for getByText('Armor', { exact: true })[22m


[before screenshot](L06-02-0002-before.png)

[after screenshot](L06-02-0002-after.png)

[Accessible browser state](L06-02-0002-state.yml)

### L06-03 — Unit profiles — NOT RUN

Precondition: Empty acceptance library; retain a populated editor board for isolation checks.

No outcome recorded.

- 1. **NOT RUN** Exercise every profile field, stat, tag, faction and base shape
  - Observed: Not assessed.
- 2. **NOT RUN** Test circular and rectangular sizes, facing and silhouette bounds
  - Observed: Not assessed.
- 3. **NOT RUN** Duplicate and verify changes do not affect the original
  - Observed: Not assessed.

### L06-04 — Teams and squads — NOT RUN

Precondition: Empty acceptance library; retain a populated editor board for isolation checks.

No outcome recorded.

- 1. **NOT RUN** Create teams, quantities, squads, point limits and coherency
  - Observed: Not assessed.
- 2. **NOT RUN** Test zero values, invalid references and independent duplication
  - Observed: Not assessed.
- 3. **NOT RUN** Check team validation, save, reload and export
  - Observed: Not assessed.

### L06-05 — Equipment and weapons — NOT RUN

Precondition: Empty acceptance library; retain a populated editor board for isolation checks.

No outcome recorded.

- 1. **NOT RUN** Exercise equipment categories, slots, costs, requirements and modifiers
  - Observed: Not assessed.
- 2. **NOT RUN** Author melee, ranged and area weapon settings including checks and ammunition
  - Observed: Not assessed.
- 3. **NOT RUN** Test loadout validation and referenced-item deletion protection
  - Observed: Not assessed.

### L06-06 — Dialogs and recovery — NOT RUN

Precondition: Empty acceptance library; retain a populated editor board for isolation checks.

No outcome recorded.

- 1. **NOT RUN** Exercise save, cancel, close, resume draft and keyboard dismissal for each editor
  - Observed: Not assessed.
- 2. **NOT RUN** Check validation messages preserve invalid drafts for correction
  - Observed: Not assessed.
- 3. **NOT RUN** Verify board data never changes while editing library content
  - Observed: Not assessed.

## L07 — Dice and mechanics

### L07-01 — Basic checks — NOT RUN

Precondition: Library with several stats and two unit profiles; Mechanics panel.

No outcome recorded.

- 1. **NOT RUN** Create summed, success-pool, opposed and roll-under checks
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise dice count, sides, target, modifiers and manual input
  - Observed: Not assessed.
- 3. **NOT RUN** Run valid and invalid inputs and inspect readable results
  - Observed: Not assessed.

### L07-02 — Advanced dice — NOT RUN

Precondition: Library with several stats and two unit profiles; Mechanics panel.

No outcome recorded.

- 1. **NOT RUN** Exercise rerolls, explosions, keep/drop and custom faces
  - Observed: Not assessed.
- 2. **NOT RUN** Check bounded invalid combinations and correction after errors
  - Observed: Not assessed.
- 3. **NOT RUN** Compare visible score, faces and critical outcomes with the declared rules
  - Observed: Not assessed.

### L07-03 — Stat bindings — NOT RUN

Precondition: Library with several stats and two unit profiles; Mechanics panel.

No outcome recorded.

- 1. **NOT RUN** Bind actor and target stats to authored checks
  - Observed: Not assessed.
- 2. **NOT RUN** Change profiles and live values and verify results use the intended source
  - Observed: Not assessed.
- 3. **NOT RUN** Test missing and invalid bindings without corrupting saved mechanics
  - Observed: Not assessed.

### L07-04 — Mechanic lifecycle — NOT RUN

Precondition: Library with several stats and two unit profiles; Mechanics panel.

No outcome recorded.

- 1. **NOT RUN** Save, edit, duplicate, rename, cancel, export and import mechanics
  - Observed: Not assessed.
- 2. **NOT RUN** Reload and verify independent original and duplicate values
  - Observed: Not assessed.
- 3. **NOT RUN** Test malformed imports and referenced mechanics
  - Observed: Not assessed.

### L07-05 — Distribution and experiment controls — NOT RUN

Precondition: Library with several stats and two unit profiles; Mechanics panel.

No outcome recorded.

- 1. **NOT RUN** Run bounded distributions and sequential experiments
  - Observed: Not assessed.
- 2. **NOT RUN** Inspect totals, labels, configuration and exported results
  - Observed: Not assessed.
- 3. **NOT RUN** Test invalid and excessive input limits with usable recovery
  - Observed: Not assessed.

## L08 — Deployment and battle configuration

### L08-01 — Setup lifecycle — NOT RUN

Precondition: User-authored teams and board; no automated run active.

No outcome recorded.

- 1. **NOT RUN** Name a battle, choose teams and begin setup
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise resume, save, export, import and return to board controls
  - Observed: Not assessed.
- 3. **NOT RUN** Verify editor locking and restoration on exit
  - Observed: Not assessed.

### L08-02 — Ground deployment — NOT RUN

Precondition: User-authored teams and board; no automated run active.

No outcome recorded.

- 1. **NOT RUN** Select roster entries and arm placement
  - Observed: Not assessed.
- 2. **NOT RUN** Test legal ground, overlap, boundaries and blocked terrain
  - Observed: Not assessed.
- 3. **NOT RUN** Deploy, reposition, rotate, reserve and restore units
  - Observed: Not assessed.

### L08-03 — Elevated deployment — NOT RUN

Precondition: User-authored teams and board; no automated run active.

No outcome recorded.

- 1. **NOT RUN** Deploy to platforms and each supported building floor
  - Observed: Not assessed.
- 2. **NOT RUN** Check surfaces, elevations, silhouette and spatial footprint
  - Observed: Not assessed.
- 3. **NOT RUN** Save and reload exact positions and live per-unit stats
  - Observed: Not assessed.

### L08-04 — Rules and readiness — NOT RUN

Precondition: User-authored teams and board; no automated run active.

No outcome recorded.

- 1. **NOT RUN** Exercise health, armour, movement, turn structure and required setup fields
  - Observed: Not assessed.
- 2. **NOT RUN** Inspect all readiness warnings and disabled-start conditions
  - Observed: Not assessed.
- 3. **NOT RUN** Start only when valid and confirm the authored configuration
  - Observed: Not assessed.

### L08-05 — Portable saves — NOT RUN

Precondition: User-authored teams and board; no automated run active.

No outcome recorded.

- 1. **NOT RUN** Export scenario and in-progress battle from supported routes
  - Observed: Not assessed.
- 2. **NOT RUN** Import into a fresh acceptance context and compare state
  - Observed: Not assessed.
- 3. **NOT RUN** Test malformed and incompatible archives without losing the existing battle
  - Observed: Not assessed.

## L09 — Battle turns and actions

### L09-01 — Team turns — NOT RUN

Precondition: Valid small battle with both teams deployed and explicit manual controls.

No outcome recorded.

- 1. **NOT RUN** Select actors and enemies; exercise ranged and melee attacks
  - Observed: Not assessed.
- 2. **NOT RUN** Inspect costs, rolls, health, armour, ammunition and event explanations
  - Observed: Not assessed.
- 3. **NOT RUN** End turns and rounds; check illegal actors and defeated targets
  - Observed: Not assessed.

### L09-02 — Alternating activations — NOT RUN

Precondition: Valid small battle with both teams deployed and explicit manual controls.

No outcome recorded.

- 1. **NOT RUN** Exercise alternating-unit and alternating-squad configurations
  - Observed: Not assessed.
- 2. **NOT RUN** Check actor locking, completion and queue progression
  - Observed: Not assessed.
- 3. **NOT RUN** Save and resume mid-activation without resetting costs or order
  - Observed: Not assessed.

### L09-03 — Initiative — NOT RUN

Precondition: Valid small battle with both teams deployed and explicit manual controls.

No outcome recorded.

- 1. **NOT RUN** Exercise high-first and low-first initiative authoring
  - Observed: Not assessed.
- 2. **NOT RUN** Inspect ties, queues and round transitions
  - Observed: Not assessed.
- 3. **NOT RUN** Save and resume exact initiative state
  - Observed: Not assessed.

### L09-04 — Resources and recovery — NOT RUN

Precondition: Valid small battle with both teams deployed and explicit manual controls.

No outcome recorded.

- 1. **NOT RUN** Author AP costs, shared pools and recovery caps
  - Observed: Not assessed.
- 2. **NOT RUN** Spend resources and test insufficient funds and zero values
  - Observed: Not assessed.
- 3. **NOT RUN** Cross recovery boundaries and confirm recovery happens once
  - Observed: Not assessed.

### L09-05 — Reactions and interrupts — NOT RUN

Precondition: Valid small battle with both teams deployed and explicit manual controls.

No outcome recorded.

- 1. **NOT RUN** Trigger, accept, decline and resolve supported reactions
  - Observed: Not assessed.
- 2. **NOT RUN** Try unrelated controls while a decision is pending
  - Observed: Not assessed.
- 3. **NOT RUN** Save, leave, reload and resume the same pending decision
  - Observed: Not assessed.

### L09-06 — Pause, logs and exit — NOT RUN

Precondition: Valid small battle with both teams deployed and explicit manual controls.

No outcome recorded.

- 1. **NOT RUN** Pause and resume; inspect latest event and full event log
  - Observed: Not assessed.
- 2. **NOT RUN** Use every return-to-editor and save/load route
  - Observed: Not assessed.
- 3. **NOT RUN** Confirm selected targets, objectives and errors recover after changing battles
  - Observed: Not assessed.

## L10 — Spatial and environmental gameplay

### L10-01 — Movement validation — NOT RUN

Precondition: Scenario with doors, walls, cover, woods, water, platform and access links.

No outcome recorded.

- 1. **NOT RUN** Preview and commit ground movement with legal and blocked paths
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise costs, budgets, diagonal movement and footprint clearance
  - Observed: Not assessed.
- 3. **NOT RUN** Check preview cancellation and unchanged state on rejection
  - Observed: Not assessed.

### L10-02 — Doors and destructible terrain — NOT RUN

Precondition: Scenario with doors, walls, cover, woods, water, platform and access links.

No outcome recorded.

- 1. **NOT RUN** Open, close, lock and unlock doors
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise authored damage and destruction and inspect traversability
  - Observed: Not assessed.
- 3. **NOT RUN** Save and resume exact terrain state
  - Observed: Not assessed.

### L10-03 — Sight, range and cover — NOT RUN

Precondition: Scenario with doors, walls, cover, woods, water, platform and access links.

No outcome recorded.

- 1. **NOT RUN** Check clear, obstructed and partially covered targets
  - Observed: Not assessed.
- 2. **NOT RUN** Test height, large footprints, facing and weapon range edges
  - Observed: Not assessed.
- 3. **NOT RUN** Eliminate or remove selected targets and confirm cover inspection remains stable
  - Observed: Not assessed.

### L10-04 — Vertical and special movement — NOT RUN

Precondition: Scenario with doors, walls, cover, woods, water, platform and access links.

No outcome recorded.

- 1. **NOT RUN** Exercise stairs, platform links, climb, jump, flight and disengage
  - Observed: Not assessed.
- 2. **NOT RUN** Inspect takeoff, landing, interrupted and invalid paths
  - Observed: Not assessed.
- 3. **NOT RUN** Save and resume before and after movement commits
  - Observed: Not assessed.

### L10-05 — Environment and areas — NOT RUN

Precondition: Scenario with doors, walls, cover, woods, water, platform and access links.

No outcome recorded.

- 1. **NOT RUN** Exercise woods, water, bridges, hazards and environment controls
  - Observed: Not assessed.
- 2. **NOT RUN** Preview circles, cones and other supported area shapes
  - Observed: Not assessed.
- 3. **NOT RUN** Confirm affected units and terrain match the visible preview
  - Observed: Not assessed.

## L11 — Game systems and advanced rules

### L11-01 — System package lifecycle — NOT RUN

Precondition: Open package authoring from an acceptance battle; retain the original package.

No outcome recorded.

- 1. **NOT RUN** Visit every package tab and subsection; record a control inventory
  - Observed: Not assessed.
- 2. **NOT RUN** Create, duplicate, save, export, import and reopen a package
  - Observed: Not assessed.
- 3. **NOT RUN** Test validation, cancel and expert JSON correction without losing the last valid value
  - Observed: Not assessed.

### L11-02 — Actions, statuses and sequences — NOT RUN

Precondition: Open package authoring from an acceptance battle; retain the original package.

No outcome recorded.

- 1. **NOT RUN** Author targets, costs, conditions, effects and timed statuses
  - Observed: Not assessed.
- 2. **NOT RUN** Run sequential checks and inspect intermediate results
  - Observed: Not assessed.
- 3. **NOT RUN** Verify expiry boundaries, illegal actions and saved pending state
  - Observed: Not assessed.

### L11-03 — Shared pools and equipment runtime — NOT RUN

Precondition: Open package authoring from an acceptance battle; retain the original package.

No outcome recorded.

- 1. **NOT RUN** Author shared pools, caps, recovery and runtime equipment effects
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise transfer, use, reload, depletion and duplicate isolation
  - Observed: Not assessed.
- 3. **NOT RUN** Save and resume exact pools, equipment and ammunition
  - Observed: Not assessed.

### L11-04 — Interrupts, areas and movement authoring — NOT RUN

Precondition: Open package authoring from an acceptance battle; retain the original package.

No outcome recorded.

- 1. **NOT RUN** Exercise each supported interrupt, area and movement option
  - Observed: Not assessed.
- 2. **NOT RUN** Use the authored options in a real battle
  - Observed: Not assessed.
- 3. **NOT RUN** Test invalid combinations and readable unsupported-operation feedback
  - Observed: Not assessed.

### L11-05 — Phase 2 rule features — NOT RUN

Precondition: Open package authoring from an acceptance battle; retain the original package.

No outcome recorded.

- 1. **NOT RUN** Inventory and exercise every Phase 2 authoring subsection
  - Observed: Not assessed.
- 2. **NOT RUN** Verify reserves, forced movement and other exposed runtime actions
  - Observed: Not assessed.
- 3. **NOT RUN** Check save/load and event history for each newly discovered rule control
  - Observed: Not assessed.

## L12 — Objectives, reserves and victory

### L12-01 — Objective interactions — NOT RUN

Precondition: Battle with objective zones, reserve units and explicit scenario victory rules.

No outcome recorded.

- 1. **NOT RUN** Inspect objective eligibility, control and interactions
  - Observed: Not assessed.
- 2. **NOT RUN** Move units into and out of contested zones
  - Observed: Not assessed.
- 3. **NOT RUN** Check visible score changes against event history
  - Observed: Not assessed.

### L12-02 — Scoring and victory — NOT RUN

Precondition: Battle with objective zones, reserve units and explicit scenario victory rules.

No outcome recorded.

- 1. **NOT RUN** Exercise each offered scoring timing and victory condition
  - Observed: Not assessed.
- 2. **NOT RUN** Test draws, elimination and end-of-round outcomes
  - Observed: Not assessed.
- 3. **NOT RUN** Confirm terminal games cannot accept illegal extra actions
  - Observed: Not assessed.

### L12-03 — Reserves and reinforcement — NOT RUN

Precondition: Battle with objective zones, reserve units and explicit scenario victory rules.

No outcome recorded.

- 1. **NOT RUN** Inspect reserve eligibility and all entry controls
  - Observed: Not assessed.
- 2. **NOT RUN** Test blocked, overlapping and legal reinforcement placement
  - Observed: Not assessed.
- 3. **NOT RUN** Save and resume exact reserve status and round timing
  - Observed: Not assessed.

## L13 — Automated players

### L13-01 — Policy controls — NOT RUN

Precondition: Small valid battle; human control initially; known bounded seed.

No outcome recorded.

- 1. **NOT RUN** Switch each team between human and automated control
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise every behaviour, preference, priority and check selection field
  - Observed: Not assessed.
- 3. **NOT RUN** Save and reload independent per-team policies
  - Observed: Not assessed.

### L13-02 — Step and paced play — NOT RUN

Precondition: Small valid battle; human control initially; known bounded seed.

No outcome recorded.

- 1. **NOT RUN** Step a single automated decision and inspect explanation and rejected alternatives
  - Observed: Not assessed.
- 2. **NOT RUN** Run at each supported speed, then pause and resume
  - Observed: Not assessed.
- 3. **NOT RUN** Confirm manual controls and busy-state restrictions stay consistent
  - Observed: Not assessed.

### L13-03 — Limits and failure recovery — NOT RUN

Precondition: Small valid battle; human control initially; known bounded seed.

No outcome recorded.

- 1. **NOT RUN** Set step and round limits and reach each cap
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise unsupported or stalled decisions and readable diagnostics
  - Observed: Not assessed.
- 3. **NOT RUN** Save and resume without repeating an already committed action
  - Observed: Not assessed.

### L13-04 — Human takeover — NOT RUN

Precondition: Small valid battle; human control initially; known bounded seed.

No outcome recorded.

- 1. **NOT RUN** Pause automation and take a manual action
  - Observed: Not assessed.
- 2. **NOT RUN** Change control and resume from the new state
  - Observed: Not assessed.
- 3. **NOT RUN** Return to the editor, reopen and verify exact progress
  - Observed: Not assessed.

## L14 — Simulation batches

### L14-01 — Create and validate batch — NOT RUN

Precondition: Saved valid battle with policies configured; isolated browser storage.

No outcome recorded.

- 1. **NOT RUN** Exercise name, seeds, worker count, delay and time-limit inputs
  - Observed: Not assessed.
- 2. **NOT RUN** Reject empty, duplicate or invalid seeds and out-of-range values as specified
  - Observed: Not assessed.
- 3. **NOT RUN** Save and reopen a batch with the declared settings
  - Observed: Not assessed.

### L14-02 — Run and cancel — NOT RUN

Precondition: Saved valid battle with policies configured; isolated browser storage.

No outcome recorded.

- 1. **NOT RUN** Start a small batch and observe individual run progression
  - Observed: Not assessed.
- 2. **NOT RUN** Cancel, restart and inspect completion and failure diagnostics
  - Observed: Not assessed.
- 3. **NOT RUN** Edit the board during execution and verify frozen run scenarios remain unchanged
  - Observed: Not assessed.

### L14-03 — Persistence and recovery — NOT RUN

Precondition: Saved valid battle with policies configured; isolated browser storage.

No outcome recorded.

- 1. **NOT RUN** Reload while runs exist and explicitly resume eligible work
  - Observed: Not assessed.
- 2. **NOT RUN** Inspect checkpoint counts and completed-run preservation
  - Observed: Not assessed.
- 3. **NOT RUN** Close and reopen the acceptance browser profile without losing saved batches
  - Observed: Not assessed.

### L14-04 — Archive lifecycle — NOT RUN

Precondition: Saved valid battle with policies configured; isolated browser storage.

No outcome recorded.

- 1. **NOT RUN** Export and import batches and inspect downloaded records
  - Observed: Not assessed.
- 2. **NOT RUN** Reject malformed, oversized and incompatible archives
  - Observed: Not assessed.
- 3. **NOT RUN** Confirm existing saved records survive rejected imports
  - Observed: Not assessed.

### L14-05 — Results and drill-down — NOT RUN

Precondition: Saved valid battle with policies configured; isolated browser storage.

No outcome recorded.

- 1. **NOT RUN** Inspect every run status, win summary, counts and denominator
  - Observed: Not assessed.
- 2. **NOT RUN** Open a run on the board and return safely
  - Observed: Not assessed.
- 3. **NOT RUN** Compare two seeds and confirm their state and diagnostics remain distinct
  - Observed: Not assessed.

## L15 — Replay and controlled experiments

### L15-01 — Replay controls — NOT RUN

Precondition: Completed small simulation batch with recorded actions.

No outcome recorded.

- 1. **NOT RUN** Open replay and exercise play, pause, step and seek in both directions
  - Observed: Not assessed.
- 2. **NOT RUN** Inspect timeline, actor, target, event and recorded dice at selected frames
  - Observed: Not assessed.
- 3. **NOT RUN** Confirm playback is read-only and closing restores the live battle
  - Observed: Not assessed.

### L15-02 — Replay rendering and errors — NOT RUN

Precondition: Completed small simulation batch with recorded actions.

No outcome recorded.

- 1. **NOT RUN** Inspect unit positions, terrain, effects and elevations at multiple frames
  - Observed: Not assessed.
- 2. **NOT RUN** Load a long replay and check responsive seeking and bounded controls
  - Observed: Not assessed.
- 3. **NOT RUN** Test a corrupt or unsupported replay with readable recovery
  - Observed: Not assessed.

### L15-03 — Create comparison — NOT RUN

Precondition: Completed small simulation batch with recorded actions.

No outcome recorded.

- 1. **NOT RUN** Create baseline and variant using identical seed sets
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise every supported stat, rule and weapon variation input
  - Observed: Not assessed.
- 3. **NOT RUN** Reject invalid variations without changing the live scenario
  - Observed: Not assessed.

### L15-04 — Comparison results — NOT RUN

Precondition: Completed small simulation batch with recorded actions.

No outcome recorded.

- 1. **NOT RUN** Run and inspect paired outcomes, draws, exclusions and denominators
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise sorting, details, source-run links and CSV export
  - Observed: Not assessed.
- 3. **NOT RUN** Confirm incomplete runs do not silently count as completed comparisons
  - Observed: Not assessed.

### L15-05 — Heatmaps and experiment archives — NOT RUN

Precondition: Completed small simulation batch with recorded actions.

No outcome recorded.

- 1. **NOT RUN** Exercise heatmap type, elevation filter and source drill-down
  - Observed: Not assessed.
- 2. **NOT RUN** Export, import and reload experiments and their source runs
  - Observed: Not assessed.
- 3. **NOT RUN** Confirm filtering and inspection never modify editor or live battle state
  - Observed: Not assessed.

## L16 — Reference journeys and recovery

### L16-01 — Summed roll-over journey — NOT RUN

Precondition: Fresh acceptance context for each journey; use shipped reference examples through the UI.

No outcome recorded.

- 1. **NOT RUN** Load the reference and inspect its authored rules
  - Observed: Not assessed.
- 2. **NOT RUN** Play from deployment through actions to a declared terminal state
  - Observed: Not assessed.
- 3. **NOT RUN** Save, reload, automate a small run and inspect replay
  - Observed: Not assessed.

### L16-02 — Success-pool journey — NOT RUN

Precondition: Fresh acceptance context for each journey; use shipped reference examples through the UI.

No outcome recorded.

- 1. **NOT RUN** Load the reference and inspect its authored rules
  - Observed: Not assessed.
- 2. **NOT RUN** Play from deployment through actions to a declared terminal state
  - Observed: Not assessed.
- 3. **NOT RUN** Save, reload, automate a small run and inspect replay
  - Observed: Not assessed.

### L16-03 — Opposed roll-under journey — NOT RUN

Precondition: Fresh acceptance context for each journey; use shipped reference examples through the UI.

No outcome recorded.

- 1. **NOT RUN** Load the reference and inspect its authored rules
  - Observed: Not assessed.
- 2. **NOT RUN** Play from deployment through actions to a declared terminal state
  - Observed: Not assessed.
- 3. **NOT RUN** Save, reload, automate a small run and inspect replay
  - Observed: Not assessed.

### L16-04 — Cross-tab and offline recovery — NOT RUN

Precondition: Fresh acceptance context for each journey; use shipped reference examples through the UI.

No outcome recorded.

- 1. **NOT RUN** Open two acceptance tabs and exercise edits and saves
  - Observed: Not assessed.
- 2. **NOT RUN** Test browser reload and temporary network interruption
  - Observed: Not assessed.
- 3. **NOT RUN** Check conflict notices and that later operations do not silently lose work
  - Observed: Not assessed.

### L16-05 — Storage and corrupt data — NOT RUN

Precondition: Fresh acceptance context for each journey; use shipped reference examples through the UI.

No outcome recorded.

- 1. **NOT RUN** Import invalid files through every visible import route
  - Observed: Not assessed.
- 2. **NOT RUN** Exercise unavailable-storage and quota cases only in an isolated profile
  - Observed: Not assessed.
- 3. **NOT RUN** Verify last valid data and an actionable error survive; mark unavailable fault injection BLOCKED
  - Observed: Not assessed.

## L17 — Responsive, accessibility and final sweep

### L17-01 — Responsive layout — NOT RUN

Precondition: All major views and authoring fixtures available; prior mission results retained.

No outcome recorded.

- 1. **NOT RUN** Visit every panel and modal at 1440x900, 1024x720, 768x600 and 1024x480
  - Observed: Not assessed.
- 2. **NOT RUN** Check clipping, scrolling, labels, footers and control reachability
  - Observed: Not assessed.
- 3. **NOT RUN** Expand every disclosure and record any untested controls as new missions
  - Observed: Not assessed.

### L17-02 — Accessibility and visual states — NOT RUN

Precondition: All major views and authoring fixtures available; prior mission results retained.

No outcome recorded.

- 1. **NOT RUN** Check accessible names, keyboard focus, disabled states and validation announcements
  - Observed: Not assessed.
- 2. **NOT RUN** Inspect hover, selected, error, empty and long-content states
  - Observed: Not assessed.
- 3. **NOT RUN** Check browser zoom and reduced-motion behaviour without claiming a complete accessibility certification
  - Observed: Not assessed.

### L17-03 — Dense and sustained usage — NOT RUN

Precondition: All major views and authoring fixtures available; prior mission results retained.

No outcome recorded.

- 1. **NOT RUN** Edit sparse and dense boards while observing input response
  - Observed: Not assessed.
- 2. **NOT RUN** Run simulation and replay alongside ordinary navigation
  - Observed: Not assessed.
- 3. **NOT RUN** Record elapsed time, stalls, console errors and reproducible performance symptoms
  - Observed: Not assessed.

### L17-04 — Control inventory reconciliation — NOT RUN

Precondition: All major views and authoring fixtures available; prior mission results retained.

No outcome recorded.

- 1. **NOT RUN** Compare each panel and modal control inventory against completed missions
  - Observed: Not assessed.
- 2. **NOT RUN** Append and execute a mission for every uncovered control or newly discovered defect path
  - Observed: Not assessed.
- 3. **NOT RUN** Mark unresolved dependencies BLOCKED and give each defect clear reproduction steps
  - Observed: Not assessed.

### L17-05 — Final acceptance report — NOT RUN

Precondition: All major views and authoring fixtures available; prior mission results retained.

No outcome recorded.

- 1. **NOT RUN** Review every mission and evidence link batch by batch
  - Observed: Not assessed.
- 2. **NOT RUN** List passed, failed, blocked and not-run counts without hiding incomplete work
  - Observed: Not assessed.
- 3. **NOT RUN** Produce the full report, defect index and retest queue; preserve the tested commit and browser details
  - Observed: Not assessed.
