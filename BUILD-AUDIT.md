# Battle Builder — initial build audit

> Superseded by [PHASE1-VERIFICATION.md](PHASE1-VERIFICATION.md). The findings below preserve the initial, pre-fix audit.

Audit date: September 7, 2026

## Status

**Phase 1: Incomplete.** The project is at an initial implementation / integration stage. Most requested feature areas have code, but the build does not pass and the required real-browser acceptance work has not begun. Code coverage of the brief is not evidence that the workflows work reliably.

This audit inspected the current workspace, reread the Phase 1 requirements and later clarifications, ran the build and test commands, and checked the configured development port. No application code was changed during the audit.

## What exists

The project uses React, TypeScript, Vite, React Three Fiber / Three.js, Drei, and Zustand. Twelve source files separate board entities and persistence, editor state, 3D geometry/rendering, and interface components. The original brief remains in README.md.

| Area | Current implementation | Verification status |
| --- | --- | --- |
| Board | Default 36 × 36 inches; configurable dimensions; generated one-inch grid; grid visibility and snapping controls | Code reviewed; browser workflow unverified |
| Camera | Orthographic 3D scene; orbit/pan/zoom; isometric/top/low presets and reset | Code reviewed; mouse interactions unverified |
| Build | Right-drag footprint creation; live dimensions; grid snapping; overlap and board-bound checks | Code reviewed; drag workflow unverified |
| Structures | Buildings, walls, barriers, platforms, containers; per-type colors and live counts | Code reviewed; rendered results unverified |
| Editing | Selection, drag movement, numeric resize, delete, duplicate, type/color/opacity/floor edits | Code present; known defect below; browser workflow unverified |
| Building height | Building height calculated from floor count × 3 inches | Present in creation and property update logic; untested |
| Multi-selection | Shift-click, box selection, select all, group movement/delete/duplicate/floors | Code reviewed; input behavior unverified |
| Join | Adjacent same-height buildings merge into the largest building; compound footprint and child elements retained | Model and union geometry present; untested |
| Attached elements | Stored doorways, windows, access points and wall segments; edge snapping, floor selection, inspector | Code present; repositioning is defective |
| Board objects | Objectives, terminals, points of interest, loot, deployment zones | Code reviewed; selection/placement unverified |
| History | Snapshot-based undo and redo for edits | Present; operation coverage untested |
| Persistence | Browser draft, explicit browser save/load, versioned JSON import/export and validation | Present; complex-board round trip untested |
| Interface | Compact toolbar, left navigation, collapsible panels, contextual inspector, dark/cyan styling | Styles and components present; no rendered visual review |
| Simulation | No combat, units, dice, AI, turns or simulation engine implemented | Correctly outside Phase 1 scope |

## Confirmed blockers and defects

### 1. Build fails

`npm run build` exits with code 1:

- `src/main.tsx:4`: TypeScript cannot resolve type declarations for the stylesheet side-effect import. The CSS file exists; the stylesheet typing setup is missing.
- `src/scene/BoardScene.tsx:108` and `:116`: `Edges` is used without being imported. This is also a runtime-rendering defect if the development server transpiles past type checking.

These are three reported errors with two underlying causes. A successful build is the first remaining gate.

### 2. Element repositioning adds instead of moves

The inspector's **Reposition on edge** button (`src/ui/Inspector.tsx:22`) enters the same placement mode used for new elements. The handler (`src/state/editor.ts:38`) always creates and appends a new entity. It does not update the selected element. The original remains behind. This is confirmed from the connected code paths, not a browser reproduction.

### 3. Rejected numeric edits can display an incorrect value

The numeric input (`src/ui/Controls.tsx:5`) retains the requested value after calling its change handler. Structure movement and resizing can reject that value because of overlap or board limits. Since the underlying property does not change, the input's synchronization effect does not reset it. This can make the inspector disagree with actual board state. Confirmed by code inspection; browser reproduction pending.

### 4. Selection hitboxes require correction or verification

Non-zone markers currently include an invisible 1 × 1 × 1 picking box (`src/scene/Entities.tsx:49`), larger than their visible marker shapes. This is a risk against the explicit requirement that invisible/oversized hitboxes must not prevent selection of other objects. Actual interference has not been tested.

## Testing and availability

- **Build:** failed, as above.
- **Automated tests:** `npm test` exits with code 1 because no test files exist. Vitest and Playwright dependencies are installed, but there is no implemented test suite.
- **Manual browser acceptance:** not performed. None of the 42 acceptance items can be signed off as manually verified.
- **Visual review:** not performed at any desktop resolution.
- **Complex board save/load test:** not performed.
- **Console/runtime review:** not performed.
- **Performance and input-conflict testing:** not performed.
- **Development server:** no listener was found on the configured port 5173. `http://127.0.0.1:5173` is the configured address, not a verified live preview.

## Remaining work, in order

1. Fix the build blockers and verify the app actually renders.
2. Correct element repositioning and rejected numeric-field behavior.
3. Exercise camera, build, selection and dragging together in a real browser; correct hitbox or input conflicts.
4. Verify all structure and marker edits, group actions, adjacency/overlap rules, joined geometry and attachment preservation.
5. Add focused regression tests for geometry, overlap, joins, history and persistence; browser interaction tests supplement rather than replace hands-on verification.
6. Create the required complex board through the UI; save, reload, compare complete domain data, and continue editing.
7. Review the rendered UI for clutter, contrast, clipping and responsiveness; refine it.
8. Restart cleanly and complete the full 42-item acceptance pass, including console checks and retests after fixes.

No reliable percentage-complete estimate is justified yet: implementation breadth is substantial, but successful integration and real-browser workflow verification remain unproven.

