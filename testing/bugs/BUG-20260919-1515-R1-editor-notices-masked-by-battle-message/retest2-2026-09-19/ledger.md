# Round-2 retest interactions — R1 (run 2026-09-19T23-25-20-543Z, commit 2a7714a)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M23-04 — R1 retest: editor notices in the status bar — **FAILED**

**Outcome:** R1 is FIXED: editor notices are visible again in the status bar (save, refused overlapping build, legal build, and after a battle has run), and the automated core tier is back to 22/22. The mission FAILS on check 2 because the same change REGRESSED D4: leaving a battle SETUP now shows no pause cue at all (the status bar keeps a stale editor notice), although "Resume current setup" still restores the setup exactly. The new notice added in combat.ts leave() only covers leaving a live battle. Carried forward: test content added; setup "QA R1 setup" 8/8 paused; a battle has been started and left; camera Top down with calibration ctx.vars.cal.


**Check 1 — PASSED:** In a fresh profile, Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"

Fresh profile (localStorage empty at load): the status bar read the editor line "Workspace ready. Open Board to start a blank sector." — not "No active battle." as on 6c5c475. "Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 2). In Build mode a right-drag over the "Operations" building was refused and the status bar read "Structures cannot overlap. Place them edge to edge to join." (interaction 4; board unchanged at 8 structures). Control: a legal right-drag in free space built "Building 04" and showed "Building 04 placed · 3 × 3″" (interaction 5), then Undo restored 8 structures. Every editor notice is visible again; R1 is fixed.


**Check 2 — FAILED:** After leaving a setup the pause cue is still visible, and "Resume current setup" restores the setup exactly (D4's checks)

🔴 D4 HAS REGRESSED with this fix. After deploying 8/8 and pressing "Back to board editor" from the SETUP (interaction 9), the status bar showed the stale editor notice "Test board examples added. Undo available." and the string "Battle paused" appeared NOWHERE in the page (screenshot M23-04-0009-after.png). D4's check 1 — a visible cue that the setup is paused and can be resumed — no longer holds; it passed on 6c5c475 (M22-04). D4 check 2 still holds: "Resume current setup" restored the setup exactly (8/8, roster identical entry-for-entry). Cause: App.tsx now renders battle.active ? battle.message : notice, so battle.message ("Battle paused. Resume to continue deployment.", set by battle.ts stop()) is unreachable while inactive, and the new editor notice added in combat.ts leave() covers only leaving a LIVE BATTLE, not leaving a setup.


**Check 3 — PASSED:** After a battle has run and been left, an editor action's notice is shown, not the last battle line

After a battle had run: Start battle → LIVE BATTLE / ROUND 1 with status "Initiative determined." (interaction 11); "Back to board editor" then showed the new editor notice "Battle paused. Original editor board restored." (interaction 12), i.e. a cue for the battle-leave path and not a stale battle line; and "Save board" then showed "Board saved in this browser. Export JSON for a portable copy." (interaction 13). Editor notices are shown after a battle has run.


**Check 4 — PASSED:** The QA core tier returns BLD-002 and PER-001…PER-003 to PASS

The QA core tier was re-run on this commit while the session was idle: RUN-0012 — 22 missions, 22 PASS, 0 FAIL. BLD-002, PER-001, PER-002 and PER-003 are all back to PASS (they failed on 6c5c475 in RUN-0011 with "Received string: \"No active battle.\""). Evidence: testing/reports/RUN-0012.md.


### M23-04 interaction 1 — 2026-09-19T23:26:16.284Z

**Step:** Open the production app at http://127.0.0.1:5231 in the fresh test profile and read the status bar

**Expected:** The editor loads with the sample board

**Observed:** Loaded "NEXUS — Skirmish Board Builder" (Chrome/153.0.0.0), brand "BOARD EDITOR"; localStorage keys []; status bar {"text":"Workspace ready. Open Board to start a blank sector.","title":"Workspace ready. Open Board to start a blank sector."}.


### M23-04 interaction 2 — 2026-09-19T23:26:20.294Z

**Step:** Press "Save board" in the toolbar and read the status bar

**Expected:** The status bar shows the editor notice for the save

**Observed:** After Save board: status bar {"text":"Board saved in this browser. Export JSON for a portable copy.","title":"Board saved in this browser. Export JSON for a portable copy."}; named save "Outpost / Sector 07"; notices {"alerts":[],"statuses":["Board saved in this browser. Export JSON for a portable copy."]}.


### M23-04 interaction 3 — 2026-09-19T23:26:23.555Z

**Step:** Open the Camera panel, choose "Top down", and close the panel

**Expected:** The CAMERA readout reads TOP so the board can be aimed at

**Observed:** Readouts "BOARD 36 × 36 INSTRUCTURES 08GRID 1 INSNAP ONCAMERA TOP".


### M23-04 interaction 4 — 2026-09-19T23:26:57.576Z

**Step:** Build mode: right-drag a footprint from board cell 22,12 to 24,14 over the "Operations" building (21–28 × 11–17) so the build is refused, then read the status bar

**Expected:** The refusal reason ("Structures cannot overlap…") is shown in the status bar

**Observed:** Refused build over "Operations": board {"name":"Outpost / Sector 07","size":"36x36","structures":8} → {"name":"Outpost / Sector 07","size":"36x36","structures":8}; status bar {"text":"Structures cannot overlap. Place them edge to edge to join.","title":"Structures cannot overlap. Place them edge to edge to join."}; notices {"alerts":[],"statuses":["Structures cannot overlap. Place them edge to edge to join."]}.


### M23-04 interaction 5 — 2026-09-19T23:27:03.474Z

**Step:** Control: right-drag a footprint in free space from board cell 30,4 to 32,6, read the status bar, then press Undo and return to Select mode

**Expected:** A legal build succeeds and shows its own notice; Undo removes it

**Observed:** Legal build: board {"name":"Outpost / Sector 07","size":"36x36","structures":9}; status bar {"text":"Building 04 placed · 3 × 3″","title":"Building 04 placed · 3 × 3″"}. After Undo {"name":"Outpost / Sector 07","size":"36x36","structures":8}.


### M23-04 interaction 6 — 2026-09-19T23:27:57.780Z

**Step:** Recorded setup: open the Library panel, open "Test content" and press "Add test content"

**Expected:** The library gains the example teams

**Observed:** Add test content pressed; status bar "Test board examples added. Undo available.".


### M23-04 interaction 7 — 2026-09-19T23:28:07.682Z

**Step:** Recorded setup: open the Battle panel, keep Team Alpha + Team Bravo selected, name the battle "QA R1 setup" and press Begin setup

**Expected:** An 8-unit setup opens

**Observed:** Begin setup pressed: {"brand":"BATTLE SETUP","status":"Deployment ready. Select a unit to place.","nav":["Deploy · 0/8","Rules & play"],"roster":["Alpha Leader · Reserve","Alpha Trooper · Reserve","Alpha Trooper · Reserve","Alpha Scout · Reserve","Bravo Leader · Reserve","Bravo Trooper · Reserve","Bravo Trooper · Reserve","Bravo Scout · Reserve"],"resume":false,"pausedText":false}.


### M23-04 interaction 8 — 2026-09-19T23:28:16.118Z

**Step:** Recorded setup: deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5)

**Expected:** Deploy · 8/8, readiness Ready

**Observed:** Deployed: {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready"}; state {"brand":"BATTLE SETUP","status":"Unit placed.","nav":["Deploy · 8/8","Rules & play"],"roster":["Alpha Leader · Placed · 22.5, 19.5″","Alpha Trooper · Placed · 24.5, 19.5″","Alpha Trooper · Placed · 26.5, 19.5″","Alpha Scout · Placed · 28.5, 19.5″","Bravo Leader · Placed · 22.5, 21.5″","Bravo Trooper · Placed · 24.5, 21.5″","Bravo Trooper · Placed · 26.5, 21.5″","Bravo Scout · Placed · 28.5, 21.5″"],"resume":false,"pausedText":false}.


### M23-04 interaction 9 — 2026-09-19T23:29:05.884Z

**Step:** Press "Back to board editor" while the setup is in progress, and read the status bar

**Expected:** A visible cue says the setup is paused and can be resumed (D4 check 1)

**Observed:** After Back to board editor: brand "BOARD EDITOR", status bar "Test board examples added. Undo available.", "Battle paused" anywhere in the page false.


### M23-04 interaction 10 — 2026-09-19T23:29:09.379Z

**Step:** Open the Battle panel and press "Resume current setup"

**Expected:** The setup returns exactly as it was left (D4 check 2)

**Observed:** After Resume: brand "BATTLE SETUP", nav ["Deploy · 8/8","Rules & play"], status "Deployment resumed."; roster identical to before leaving: true.


### M23-04 interaction 11 — 2026-09-19T23:29:42.766Z

**Step:** Open "Rules & play" and press "Start battle", then read the status bar

**Expected:** A live battle starts

**Observed:** Start battle pressed: {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","status":"Initiative determined."}.


### M23-04 interaction 12 — 2026-09-19T23:29:49.910Z

**Step:** Press "Back to board editor" to leave the live battle, and read the status bar

**Expected:** Leaving the battle shows a cue and returns the editor board

**Observed:** After leaving the live battle: {"brand":"BOARD EDITOR","status":"Battle paused. Original editor board restored.","paused":true}.


### M23-04 interaction 13 — 2026-09-19T23:29:53.533Z

**Step:** Press "Save board" in the toolbar and read the status bar

**Expected:** The editor notice for the save is shown, not the last battle line

**Observed:** After Save board (following a battle): status bar "Board saved in this browser. Export JSON for a portable copy."; named save "Outpost / Sector 07".


**Diagnostics:**

- 2026-09-19T23:26:16.538Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at first load — the known library deprecation, not an application error.
