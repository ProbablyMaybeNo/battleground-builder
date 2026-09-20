# Round-2 retest interactions — R1 (run 2026-09-20T01-47-13-552Z, commit 0895d33)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M24-03 — R1 guard: editor notices in the status bar — **PASSED**

**Outcome:** R1 guard PASSED on 0895d33: editor notices remain visible (save, refused overlapping build, legal build, and after a battle has been run and left), and the core tier stays at 22/22. The new BattleExit editor notification did not reintroduce the masking. Carried forward: test content added; a battle has been started and left in this page session; camera Top down with calibration.


**Check 1 — PASSED:** Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"

Fresh profile: the status bar read "Workspace ready. Open Board to start a blank sector."; "Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 2); a right-drag over the "Operations" building was refused with "Structures cannot overlap. Place them edge to edge to join." and the board stayed at 8 structures (interaction 4); the control right-drag in free space built "Building 04" and showed "Building 04 placed · 3 × 3″" before Undo restored 8 (interaction 5). R1 stays fixed after the D4 change.


**Check 2 — PASSED:** After a battle has run and been left, an editor action's notice is shown, not a stale battle line

After a battle had run: Start battle opened LIVE BATTLE, and "Back to board editor" showed the editor cue "Battle paused. Original editor board restored." (interaction 7); pressing "Save board" then showed "Board saved in this browser. Export JSON for a portable copy." (interaction 8) — an editor action's own notice, not a stale battle line.


**Check 3 — PASSED:** The QA core tier stays at 22/22, with BLD-002 and PER-001…PER-003 passing

The QA core tier was re-run on this commit: 22 missions, 22 PASS, 0 FAIL (testing/reports/RUN-0012.md, provenance commit 0895d33), including BLD-002 and PER-001…PER-003. Note: the runner reused the number RUN-0012 because this checkout does not contain the QA commit that held the previous RUN-0012 (2a7714a); both are preserved, see the retest report.


### M24-03 interaction 1 — 2026-09-20T01:47:30.462Z

**Step:** Open the production app at http://127.0.0.1:5231 in the fresh test profile and read the status bar

**Expected:** The editor loads with the sample board

**Observed:** Loaded "NEXUS — Skirmish Board Builder" (Chrome/153.0.0.0), brand "BOARD EDITOR"; localStorage keys []; status bar {"text":"Workspace ready. Open Board to start a blank sector.","title":"Workspace ready. Open Board to start a blank sector."}.


### M24-03 interaction 2 — 2026-09-20T01:47:34.624Z

**Step:** Press "Save board" in the toolbar and read the status bar

**Expected:** The status bar shows the editor notice for the save

**Observed:** After Save board: status bar {"text":"Board saved in this browser. Export JSON for a portable copy.","title":"Board saved in this browser. Export JSON for a portable copy."}; named save "Outpost / Sector 07"; notices {"alerts":[],"statuses":["Board saved in this browser. Export JSON for a portable copy."]}.


### M24-03 interaction 3 — 2026-09-20T01:47:39.190Z

**Step:** Open the Camera panel, choose "Top down", and close the panel

**Expected:** The CAMERA readout reads TOP so the board can be aimed at

**Observed:** Readouts "BOARD 36 × 36 INSTRUCTURES 08GRID 1 INSNAP ONCAMERA TOP".


### M24-03 interaction 4 — 2026-09-20T01:48:14.938Z

**Step:** Build mode: right-drag a footprint from board cell 22,12 to 24,14 over the "Operations" building (21–28 × 11–17) so the build is refused, then read the status bar

**Expected:** The refusal reason ("Structures cannot overlap…") is shown in the status bar

**Observed:** Refused build over "Operations": board {"name":"Outpost / Sector 07","size":"36x36","structures":8} → {"name":"Outpost / Sector 07","size":"36x36","structures":8}; status bar {"text":"Structures cannot overlap. Place them edge to edge to join.","title":"Structures cannot overlap. Place them edge to edge to join."}; notices {"alerts":[],"statuses":["Structures cannot overlap. Place them edge to edge to join."]}.


### M24-03 interaction 5 — 2026-09-20T01:48:20.778Z

**Step:** Control: right-drag a footprint in free space from board cell 30,4 to 32,6, read the status bar, then press Undo and return to Select mode

**Expected:** A legal build succeeds and shows its own notice; Undo removes it

**Observed:** Legal build: board {"name":"Outpost / Sector 07","size":"36x36","structures":9}; status bar {"text":"Building 04 placed · 3 × 3″","title":"Building 04 placed · 3 × 3″"}. After Undo {"name":"Outpost / Sector 07","size":"36x36","structures":8}.


### M24-03 interaction 6 — 2026-09-20T01:48:59.045Z

**Step:** Recorded setup: Library > Test content > "Add test content", then Battle panel > Begin setup "QA R1 guard" with Team Alpha + Team Bravo, and deploy all 8 units

**Expected:** An 8/8 setup ready to start

**Observed:** Add test content pressed; Begin setup pressed; deployed {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready"}.


### M24-03 interaction 7 — 2026-09-20T01:50:04.072Z

**Step:** Open "Rules & play", press "Start battle", then press "Back to board editor" to leave the live battle and read the status bar

**Expected:** Leaving the battle shows an editor cue

**Observed:** Start pressed (LIVE BATTLE); after leaving the battle: {"brand":"BOARD EDITOR","status":"Battle paused. Original editor board restored."}.


### M24-03 interaction 8 — 2026-09-20T01:50:13.649Z

**Step:** Press "Save board" and read the status bar

**Expected:** The editor notice for the save is shown, not a stale battle line

**Observed:** After Save board (following a battle): status bar "Board saved in this browser. Export JSON for a portable copy.".


**Diagnostics:**

- 2026-09-20T01:47:30.681Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at first load — the known library deprecation, not an application error.
