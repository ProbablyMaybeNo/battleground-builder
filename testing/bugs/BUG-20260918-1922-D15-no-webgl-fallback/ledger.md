# Recorded interactions — D15 (M21-04)

Verbatim from the sealed run ledger `report.json`. Times are UTC as recorded.

## M21-04 interaction 1 — 2026-09-19T02:22:41.863Z

**Step:** Launch a separate Chrome with WebGL disabled (--disable-webgl --disable-webgl2 --disable-3d-apis), open http://127.0.0.1:5231/, confirm WebGL is unavailable, and read the workspace

**Expected:** With WebGL unavailable the app shows "The 3D workspace could not start" instead of a blank page

**Observed:** WebGL in the fault browser {"webgl":false,"webgl2":false}. Page {"error":null,"hint":null,"reload":[],"brand":"BOARD EDITOR","rail":10,"canvases":1,"bodyText":"NEXUS BOARD EDITOR Outpost / Sector 07 Select V Build B Place P Save board BOARD 36 × 36 IN STRUCTURES 08 GRID 1 IN SNAP ON CAMERA ISO SELECT Drag to select · Shift adds Grid Snap Reset view BOARD STR"}. Console errors/warnings ["warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.","error: THREE.WebGLRenderer: A WebGL context could not be created. Reason:  disabled by enterprise policy or commandline switch","error: THREE.WebGLRenderer: A WebGL context could not be created. Reason:  disabled by enterprise policy or commandline switch","error: THREE.WebGLRenderer: THREE.WebGLRenderer: Error creating WebGL context.","pageerror: Error: THREE.WebGLRenderer: Error creating WebGL context."]. Screenshot M21-04-webgl-off.png.

## M21-04 interaction 2 — 2026-09-19T02:22:47.536Z

**Step:** In the WebGL-disabled browser: press "Reload workspace" and read the page again; then open the Board panel and the Library panel from the rail and read their content; close the fault browser

**Expected:** "Reload workspace" is present and the rest of the UI stays usable

**Observed:** Reload workspace buttons 0; reloaded undefined; after reload {"error":null,"reload":[]}. Board panel {"label":"Toggle Board panel","state":"opened","panel":"Board settings","text":"Board settings Board name New board · dimensions Clear board Removes objects; keeps settings. Undo available. Grid One square equals one inch Snap to grid Off e","buttons":11}. Library panel {"label":"Toggle Library panel","state":"opened","panel":"Game library","text":"Game library Search library Units 0 Teams 0 Equipment 0 Stats 0 Factions 0 Stats 0 No stats yet. Use + to add one. Library files Test content Use saved teams in","buttons":15}; category Units 0. Screenshot M21-04-webgl-off-panels.png. Fault browser closed.
