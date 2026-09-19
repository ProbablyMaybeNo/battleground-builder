# Round-2 retest interactions — D3 (run 2026-09-19T23-25-20-543Z, commit 2a7714a)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M23-01 — D3 retest: empty-ground click during setup — **FAILED**

**Outcome:** D3 is only partly fixed on 2a7714a. The new `runtime &&` guard works in a clean page session, but `combat.leave()` never clears `combat.runtime`, so after the user has started and left any battle — the normal case in a working session — an empty-ground click during setup again selects the first placed unit. Suggested direction: clear (or null) the runtime in leave(), or gate on the live battle's status rather than on the presence of a runtime object. Token clicks and live-battle selection are correct. Carried forward: LIVE BATTLE of setup "QA D3 clean" (8/8), camera Top down, calibration ctx.vars.cal.


**Check 1 — FAILED:** With a unit selected, clicking empty ground at three different cells clears the selection each time

🔴 PARTLY FIXED, still reproduces after any battle has been run. State A — the carried-forward session in which a battle had been started and left during M23-04: with the 8/8 setup resumed, all three empty-ground clicks (cells 32,8 / 31,26 / 30,14, each after selecting a different token) re-selected the first placed unit, Alpha Leader, and it persisted 800 ms later — exactly the 7abdfb7 and 6c5c475 behaviour (interactions 2–7). State B — a clean page session: after a reload (which clears the in-memory runtime) and a fresh 2-unit setup, the same clicks CLEARED the selection and it stayed clear (interactions 9–10). ⚠️ HOLD → 🔴 CONFIRMED, not a harness artefact: the roster confirms the units were placed exactly at 22.5, 19.5 and 24.5, 19.5, every empty cell resolved to bare CANVAS, and the same screen coordinates were used in both states. Cause: the new guard is `runtime && battleActive && first && !selectedId` (CombatPanel.tsx:123), but `combat.leave()` (state/combat.ts:80-87) never clears `runtime` — it only pauses and resets useBattle — so once any battle has been run and left, `runtime` stays truthy for the rest of the page session and the guard passes again during setup.


**Check 2 — PASSED:** Clicking a token still selects that token's unit

Token clicks select their own unit in both states: Bravo Scout, Alpha Trooper and Bravo Leader in state A (interactions 2, 4, 6) and Alpha Trooper and Alpha Leader in state B (interactions 9–10), each aimed at the drawn token centre.


**Check 3 — PASSED:** In a live battle, unit selection is unchanged: a unit is selected when the battle starts, and clicking a token selects it

Live battle unchanged: after Start battle a unit is already active ("Bravo Scout #8 / Team Bravo", interaction 12) and clicking a different unit's token switched the active unit to "Alpha Leader #1 / Team Alpha" (interaction 14).


### M23-01 interaction 1 — 2026-09-19T23:31:04.047Z

**Step:** Recorded setup: open the Battle panel and press "Resume current setup" (the 8/8 "QA R1 setup")

**Expected:** The setup is active with the Battle panel open

**Observed:** Resumed: {"brand":"BATTLE SETUP","panel":"Battle setup","selectedUnit":"Alpha Leader","rosterSelected":["Team Alpha"]}.


### M23-01 interaction 2 — 2026-09-19T23:31:09.664Z

**Step:** Click Bravo Scout's token at board 28.5, 21.5 (drawn centre)

**Expected:** Bravo Scout becomes the selected unit

**Observed:** After clicking Bravo Scout's token: selected unit "Bravo Scout", roster selection ["Team Bravo"].


### M23-01 interaction 3 — 2026-09-19T23:31:13.068Z

**Step:** With Bravo Scout selected, click empty ground at board cell 32,8 and wait 800 ms

**Expected:** The selection clears and stays clear

**Observed:** After the empty-ground click at 32,8: selected unit "Alpha Leader"; 800 ms later "Alpha Leader" (roster ["Team Alpha"]).


### M23-01 interaction 4 — 2026-09-19T23:31:17.297Z

**Step:** Click Alpha Trooper's token at board 24.5, 19.5 (drawn centre)

**Expected:** Alpha Trooper becomes the selected unit

**Observed:** After clicking Alpha Trooper's token: selected unit "Alpha Trooper", roster selection ["Team Alpha"].


### M23-01 interaction 5 — 2026-09-19T23:31:20.698Z

**Step:** With Alpha Trooper selected, click empty ground at board cell 31,26 and wait 800 ms

**Expected:** The selection clears and stays clear

**Observed:** After the empty-ground click at 31,26: selected unit "Alpha Leader"; 800 ms later "Alpha Leader" (roster ["Team Alpha"]).


### M23-01 interaction 6 — 2026-09-19T23:31:24.916Z

**Step:** Click Bravo Leader's token at board 22.5, 21.5 (drawn centre)

**Expected:** Bravo Leader becomes the selected unit

**Observed:** After clicking Bravo Leader's token: selected unit "Bravo Leader", roster selection ["Team Bravo"].


### M23-01 interaction 7 — 2026-09-19T23:31:28.317Z

**Step:** With Bravo Leader selected, click empty ground at board cell 30,14 and wait 800 ms

**Expected:** The selection clears and stays clear

**Observed:** After the empty-ground click at 30,14: selected unit "Alpha Leader"; 800 ms later "Alpha Leader" (roster ["Team Alpha"]).


### M23-01 interaction 8 — 2026-09-19T23:32:30.978Z

**Step:** Diagnostic: reload the page (which clears the in-memory battle runtime), set the camera to Top down again, then reopen the Battle panel and press "Resume current setup"

**Expected:** A setup with no battle run in this page session

**Observed:** After reload: readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP"; resumed {"brand":"BOARD EDITOR","selectedUnit":null,"rosterSelected":[]}.


### M23-01 interaction 9 — 2026-09-19T23:33:35.858Z

**Step:** Diagnostic (clean page session, no battle run since the reload): begin a fresh setup "QA D3 clean" with Team Alpha + Team Bravo and deploy two units at 22,19 and 24,19

**Expected:** A setup with two placed units

**Observed:** Fresh setup: begin pressed; {"brand":"BATTLE SETUP","selectedUnit":"Alpha Trooper","nav":"Deploy · 2/8"}.


### M23-01 interaction 10 — 2026-09-19T23:33:55.096Z

**Step:** Clean session: click Alpha Trooper's token, then click empty ground at cell 31,26 and wait

**Expected:** The selection clears and stays clear

**Observed:** Alpha Trooper token → "Alpha Trooper"; empty 31,26 → null; after 800 ms null.


### M23-01 interaction 11 — 2026-09-19T23:34:01.595Z

**Step:** Clean session: click Alpha Leader's token, then click empty ground at cell 30,14 and wait

**Expected:** The selection clears and stays clear

**Observed:** Alpha Leader token → "Alpha Leader"; empty 30,14 → null; after 800 ms null.


### M23-01 interaction 12 — 2026-09-19T23:35:29.730Z

**Step:** Deploy the remaining six units (x 26.5–28.5 × 19.5 and 22.5–28.5 × 21.5) so the battle can start

**Expected:** Deploy · 8/8, readiness Ready

**Observed:** Deployed: {"nav":"Deploy · 8/8","readiness":"Deployment readiness · Ready"}.


### M23-01 interaction 13 — 2026-09-19T23:36:07.016Z

**Step:** Open "Rules & play" and press "Start battle"

**Expected:** LIVE BATTLE starts with a unit already selected in the combat controls

**Observed:** Start pressed: {"brand":"LIVE BATTLE","activeUnit":"Bravo Scout #8 / Team Bravo","header":"BATTLE / ROUND 1"}.


### M23-01 interaction 14 — 2026-09-19T23:36:14.101Z

**Step:** In the live battle, click Bravo Scout's token (cell 28,21 drawn centre)

**Expected:** The active unit changes to Bravo Scout

**Observed:** After the live token click: {"brand":"LIVE BATTLE","activeUnit":"Bravo Scout #8 / Team Bravo","header":"BATTLE / ROUND 1"}.


### M23-01 interaction 15 — 2026-09-19T23:36:35.704Z

**Step:** In the live battle, click Alpha Leader's token (cell 22,19 drawn centre) — a different unit from the active one

**Expected:** The active unit changes to Alpha Leader

**Observed:** Active unit before "Bravo Scout #8 / Team Bravo" → after clicking Alpha Leader's token "Alpha Leader #1 / Team Alpha".


**Diagnostics:**

- 2026-09-19T23:32:31.192Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.
