# Phase 1 verification

> Historical verification record. See [PHASE1-AUDIT.md](PHASE1-AUDIT.md) for the subsequent original-README audit, additional fixes and current test coverage.

September 7, 2026 — **Complete** for the supplied Phase 1 board-builder objective.

Continued the existing React/TypeScript/R3F/Zustand implementation. No simulation systems were added. The initial findings in BUILD-AUDIT.md describe the state before this work.

## Browser verification

Performed interactive checks in a headed browser using real pointer drags, clicks, keyboard input, inspector controls, and screenshots. Read browser persistence to verify domain data independently of the rendered meshes. Then restarted the development server and repeated the full workflow in a fresh Chrome session using Playwright. This automated repeat supplements the interactive checks.

| Acceptance items | Verified workflow |
| --- | --- |
| 1–4 | Application opens; blank 36 × 36 and 48 × 24 boards; real one-inch grid boundaries and correct stored dimensions. Geometry regression checks confirm exactly width + depth + 2 grid lines. |
| 5–8 | Right-drag orbit, middle-drag pan, wheel zoom, isometric reset, top and low views. Navigation preserves the entire board state. |
| 9–14 | Build mode, type selection, right-drag, live snapped 6 × 8-inch preview and dimensions, release creates a 6 × 8 footprint at (2, 2). Browser context menu suppressed. |
| 15–18 | Building, wall, barrier, platform and container creation; automatic counts; canvas selection and contextual inspector. |
| 19–22 | Snapped drag move, numeric resizing, deletion, duplication into free space; rejected out-of-bounds edit resets its field to the actual value. |
| 23–25 | Floor changes update building height; nonbuilding height edits; custom structure color and opacity appear immediately. Structure type changed and restored. |
| 26–29 | Doorway, window, access point and wall added to edges; each directly selected on the canvas. Doorway reposition preserves ID and count; floor editing moves it vertically. Child deletion and undo verified. |
| 30–34 | Objective, terminal, point of interest, loot cache and multi-cell deployment zone placed. |
| 35 | Every marker type selected on the canvas, renamed, deleted and restored; objective moved and annotated; zone resized from 8 × 4 to 9 × 5. |
| 36–37 | Undo and redo across creation, deletion, duplication and properties; regression tests additionally check movement rejection and child reposition history. |
| 38–40 | Populated board saved and page reloaded; full domain JSON equality checked. Explicit browser load restores the board after New Board; editing continues afterward. JSON export/import also passes the complete-state comparison. |
| 41–42 | New Board clears structures, elements and markers. Another structure is successfully built afterward. Saved complex board restored at the end. |

Grid visibility and snapping toggled in the browser. Build-mode left-drag orbit was checked separately and did not create or change entities. Selection of empty space, editing, camera navigation, and panel interaction remained independent.

## Fixes

- Added missing Edges import and Vite stylesheet declarations to restore the build.
- Corrected element repositioning to update the existing child rather than append a duplicate.
- Corrected rejected numeric inputs so displayed values match domain state.
- Removed the invisible oversized marker picking box; visible marker geometry and ring receive selection.
- Corrected shadow bias to remove surface striping, and explicitly selected the supported PCF shadow mode.
- Added an embedded favicon, eliminating the missing-resource console error in a clean browser.

## Final checks and evidence

- `npm run build`: passed, including strict TypeScript checks.
- `npm test`: 5 regression tests passed.
- `npm run test:e2e`: complete fresh-browser workflow passed (13.7 seconds); no console errors or uncaught runtime errors.
- Desktop visual review: 1280 × 800 and 1440 × 900. Panels collapse, controls remain readable, and no page clipping or unexpected page scrollbars were observed. Panel scrolling is intentional.
- `verification/manual-board.json`: full board created and edited through the interactive browser session.
- `verification/final-editor.png`: final restored board.
- `verification/browser-preview.png`: 6 × 8-inch drag preview.
- `verification/browser-element-floor.png`: selected doorway on floor 2.
- `test-results/phase1-board.json`: portable board exported during the repeat workflow.

No known Phase 1 functional blockers remain. The installed React Three Fiber dependency emits a non-fatal Three.Clock deprecation warning in development; no application error accompanies it. This work does not claim mobile/touch support or a simulation engine.

Development server: http://127.0.0.1:5173/ (port 5173).

To repeat: `npm run dev`, then in another terminal `npm test` and `npm run test:e2e`. The browser suite uses installed Google Chrome and an isolated context.
