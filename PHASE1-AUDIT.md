# Phase 1 README audit

September 7, 2026. Status: **Complete for the Phase 1 board-builder scope after fixes and verification.**

## Scope and evidence

Reviewed the original README in full, including its 35-item Definition of Done, and cross-checked the attached goal objective's more granular 42-item checklist. Continued the existing implementation. The later request for stronger terminal glow takes precedence over the original brief's restrained-glow wording. No simulation features were introduced.

Verification combines source/domain review, interactive Chrome checks with screenshots and persisted-data inspection, and a complete repeatable browser workflow. Tests use isolated headless Chrome contexts so they do not capture the user's mouse or alter their board. A separate interactive browser session was used for visual review. The earlier interactive evidence remains in `verification/`; this audit adds `audit-*.png` and the fresh test outputs listed below.

## Issues reproduced and corrected

1. **Stale board dimensions:** Undo while Board settings stayed open restored the board but left the width/depth fields at the newer values. Those fields now follow restored/loaded board dimensions.
2. **Unintended build after Undo:** Starting a footprint, undoing, then releasing the mouse created a structure after the undo. Board or mode changes now cancel the drag immediately.
3. **Pointer capture cleanup:** Interrupted editing now releases capture, clears previews and restores camera controls. Lost capture cancels a footprint; a subsequent normal drag succeeds. Pointer ownership and initiating button are tracked.
4. **Orphaned attachment tool:** Undo or Delete could remove a parent while leaving attachment mode active. The editor now exits that invalid tool and clears its target. Redo also clears attachment targeting.
5. **Invalid imported marker type:** An inherited JavaScript property name such as `toString` passed the marker-type check. Import validation now accepts only the declared marker kinds.

Regression tests first failed for stale dimensions, the post-undo build, orphaned attachment tools, and invalid marker types, then passed after correction.

## README completion checklist

| # | Requirement | Result | Evidence |
|---|---|---|---|
| 1 | Open the application | PASS | Chrome starts without runtime errors; isolated interactive browser and fresh-server workflow. |
| 2 | Create a board such as 36 × 36 inches | PASS | UI creates 36 × 36 and 48 × 24 boards; persisted dimensions checked. |
| 3 | Correct 1-inch grid, 36 × 36 cells | PASS | Geometry boundary test for square and rectangular boards; visual top-down check. |
| 4 | Orbit, pan, zoom | PASS | Real right/middle drags and wheel; top/low/isometric presets; board JSON unchanged. |
| 5 | Enter Build Mode | PASS | Toolbar and shortcut; active mode and mouse instructions visible. |
| 6 | Select a structure type | PASS | All five catalog types exercised. |
| 7 | Drag across the board grid | PASS | Native right-button drag; context-menu suppression. |
| 8 | Snapped live footprint preview | PASS | Observed 6 × 8 preview before release; saved screenshot. |
| 9 | Release creates structure | PASS | 6 × 8 footprint at (2,2), confirmed from persisted data. |
| 10 | Simple 3D geometric forms | PASS | Visual review of populated isometric board. |
| 11 | Multiple structure types | PASS | Building, wall, barrier, platform, container placed. |
| 12 | Automatic counts | PASS | Catalog counts checked after additions; domain/UI totals updated after deletion. |
| 13 | Select structure | PASS | Direct canvas clicks and on-board list selection. |
| 14 | Contextual property panel | PASS | Floating terminal panel; floor controls and four attachment actions visible. |
| 15 | Move structure | PASS | Snapped pointer drag, numeric positioning, keyboard nudge; invalid boundary move rejected. |
| 16 | Resize structure | PASS | Footprint fields update stored dimensions; attached child retained and repositioned. |
| 17 | Delete structure | PASS | Delete, undo, redo; deleting parent also removes its children. |
| 18 | Duplicate structure | PASS | Copy placed in free space with new IDs; attached-child duplication tested. |
| 19 | Modify height/floors | PASS | Building floors update height; nonbuilding height edited; floor-2 attachment checked. |
| 20 | Modify color | PASS | Custom structure color and global type color; inherited color verified in inspector. |
| 21 | Modify opacity | PASS | 55% opacity in complex board; transparency visually inspected and persisted. |
| 22 | Add doorway | PASS | Edge placement creates stored child; selection/reposition coverage. |
| 23 | Add window | PASS | Edge placement, floor-2 targeting, persisted parent ID and floor. |
| 24 | Add access point | PASS | Stored edge child in complex saved board. |
| 25 | Add wall element | PASS | Stored attached wall and visible geometry; no complex interior editor required. |
| 26 | Place objective | PASS | Canvas placement, selection, rename, deletion and restoration. |
| 27 | Place terminal | PASS | Canvas placement, selection, rename, deletion and restoration. |
| 28 | Place point of interest | PASS | Canvas placement, selection, rename, deletion and restoration. |
| 29 | Place loot cache | PASS | Canvas placement, selection, rename, deletion and restoration. |
| 30 | Create deployment zones | PASS | Multi-cell drag; resize from 8 × 4 to 9 × 5. |
| 31 | Edit/remove board objects | PASS | All five kinds selected on canvas and edited/deleted; property history tested. |
| 32 | Undo/redo | PASS | Exact snapshots for create/move/resize/properties/duplicate/delete; interrupted-tool regressions. |
| 33 | Save board | PASS | Explicit browser save and JSON export of populated board. |
| 34 | Reload without data loss | PASS | Full JSON equality after page reload, browser load and JSON import; further editing succeeds. |
| 35 | Start new board | PASS | Dimensions applied and all three entity collections cleared; another structure built successfully. |

## Additional requirements outside the numbered list

- Domain state is the source of truth: `src/domain/model.ts` and `persistence.ts` define and validate portable board data; `src/state/editor.ts` manages history and editor actions. Rendering and UI live in separate scene/UI modules. Grid coordinates, entity bounds, heights, parent IDs and local attachment positions remain queryable without Three.js meshes.
- The board stays central; settings and lists collapse; selected structures have a contextual popup. Neon cyan outlines, orange labels, monospace typography and glow are present across the UI. Reviewed screenshots at 1440 × 900, 1280 × 800 and 1024 × 768; no horizontal page overflow and all primary floor/attachment/delete controls fit.
- Grid visibility, snapping and board appearance are editable. Snapping off deliberately uses quarter-inch placement, as explained in the UI. Camera state is not saved; the README makes this optional.
- Save/load preserves complete domain JSON, including all IDs, positions, sizes, heights, floors, colors, opacity, all four attached element types and all five marker types. Invalid imports do not replace the active board.
- Dense-board check: 48 × 48 board, 100 structures, 20 attached doors and 20 terminals. Imported data matched exactly; selection, nudge, undo, orbit and zoom worked. Sampled stationary frame intervals were approximately 16.7 ms median and 16.7–16.8 ms p95 on this machine. This is a local sample, not a cross-device performance guarantee.

## Verification results

- `npm test`: 9 passing domain regression tests.
- `npm run build`: TypeScript and production build passed.
- `npm run test:e2e`: 6 passing browser tests, including the full populated-board workflow, floor/type/resize/responsive checks, dense-board test and interruption regressions.
- Repeated the browser suite against a freshly launched isolated server at port 5174, leaving the user's server at port 5173 untouched.
- Interactive spot-checks: selected floor 2, added a window and inspected its stored floor/parent/edge; saved and reloaded with exact JSON equality; created a blank board, drew and observed a 6 × 8 preview, released and confirmed the stored footprint; loaded the previous saved board successfully.
- No uncaught browser runtime errors or console errors in the full and dense workflows. Chrome reports a non-blocking upstream Three.js Clock deprecation warning; no functional Phase 1 issue was found from it.

## Reproducible evidence

- `e2e/phase1.spec.ts`: complete user workflow and populated persistence roundtrip.
- `e2e/audit.spec.ts`: board-history fields and interrupted pointer workflows.
- `e2e/extended.spec.ts`: floor targeting, color/type/height, resize, screen sizes and density.
- `src/domain/editor.test.ts`: grid, history, bounds, imports and child relationships.
- `verification/audit-live-preview.png`: observed live 6 × 8 footprint.
- `verification/audit-popup.png`: interactive terminal popup with floor 2 active.
- `verification/audit-final-board.png`: current complex workflow's visual result.
- `verification/audit-layout-1024.png`: laptop popup review.
- `verification/audit-dense-board.png`: density test visual result.
- `verification/audit-populated-board.json`: exported complete test board.

The running app remains available at **http://127.0.0.1:5173/** (port **5173**). No known blocking Phase 1 defects remain after this audit. This does not include combat, units, rules, AI or simulation.

