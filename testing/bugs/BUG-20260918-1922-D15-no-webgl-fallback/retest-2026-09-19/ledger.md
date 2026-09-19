# Retest interactions — D15 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-15 — D15 retest: WebGL fallback — **PASSED**

**Outcome:** D15 FIXED. Without WebGL the app now shows "The 3D workspace could not start" with a working "Reload workspace" button instead of a blank workspace, the rest of the UI stays usable, and a WebGL-capable browser is unaffected. The fault browser has been closed.


**Check 1 — PASSED:** "The 3D workspace could not start" and "Reload workspace" appear

A separate Chrome launched with --disable-webgl --disable-webgl2 --disable-3d-apis (getContext("webgl") and ("webgl2") both false) opened http://127.0.0.1:5231/ and rendered the fallback: heading "The 3D workspace could not start", hint "Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser." and a "Reload workspace" button, with 0 canvas elements (screenshot M22-15-webgl-off.png). No console errors or page errors were logged — the boundary now detects the missing context before mounting the renderer (App.tsx componentDidMount probes webgl2/webgl). At 7abdfb7 the 3D area was blank black, the status bar said "Workspace ready…", no fallback appeared, and the console carried "THREE.WebGLRenderer: Error creating WebGL context." as an uncaught page error.


**Check 2 — PASSED:** The rest of the UI stays usable

"Reload workspace" was present exactly once and worked: pressing it reloaded the page, which (WebGL still disabled) showed the same fallback. The rest of the UI stayed usable in that browser — the rail opened "Board settings" (11 buttons, "Board name / New board · dimensions / Clear board …") and "Game library" (15 buttons, category counts) — screenshot M22-15-webgl-off-panels.png.


**Check 3 — PASSED:** With WebGL available (the main test browser), the board renders and no fallback is shown

Control in the main test browser, where WebGL is available: no fallback element, one canvas of 1365 × 788 with a live WebGL context, brand "LIVE BATTLE" — the board renders normally and the new detection does not trigger a false fallback.


### M22-15 interaction 1 — 2026-09-19T22:21:37.040Z

**Step:** Launch a separate Chrome with WebGL disabled (--disable-webgl --disable-webgl2 --disable-3d-apis), open http://127.0.0.1:5231/, confirm WebGL is unavailable, and read the workspace

**Expected:** The app shows "The 3D workspace could not start" with a "Reload workspace" button instead of a blank page

**Observed:** WebGL in the fault browser {"webgl":false,"webgl2":false}. Page {"error":"The 3D workspace could not start","hint":"Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser.","reload":["Reload workspace"],"brand":"BOARD EDITOR","rail":10,"canvases":0,"status":"No active battle.","bodyText":"NEXUS BOARD EDITOR Outpost / Sector 07 Select V Build B Place P Save board The 3D workspace could not start Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser. Relo"}. Console errors/warnings []. Screenshot M22-15-webgl-off.png.


### M22-15 interaction 2 — 2026-09-19T22:21:42.600Z

**Step:** In the WebGL-disabled browser press "Reload workspace", then open the Board and Library panels from the rail; close the fault browser

**Expected:** The control works and the rest of the UI stays usable

**Observed:** "Reload workspace" buttons 1; pressed true; after the reload {"error":"The 3D workspace could not start","reload":["Reload workspace"]}. Board panel {"label":"Board settings","buttons":11,"text":"Board settings Board name New board · dimensions Clear board Removes objects; keeps settin"}; Library panel {"label":"Game library","buttons":15,"text":"Game library Search library Units 0 Teams 0 Equipment 0 Stats 0 Factions 0 Stats 0 No stat"}. Console []. Screenshot M22-15-webgl-off-panels.png. Fault browser closed.


### M22-15 interaction 3 — 2026-09-19T22:21:49.382Z

**Step:** Control: in the main test browser (WebGL available) read the workspace for a fallback and a rendering canvas

**Expected:** The board renders normally and no fallback is shown

**Observed:** Main browser: {"fallback":null,"canvases":1,"canvasSize":"1365x788","webglContext":true,"brand":"LIVE BATTLE"}.
