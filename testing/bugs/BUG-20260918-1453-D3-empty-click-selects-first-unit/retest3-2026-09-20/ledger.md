# Round-2 retest interactions — D3 (run 2026-09-20T01-47-13-552Z, commit 0895d33)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M24-01 — D3 retest: empty-ground click during setup — **PASSED**

**Outcome:** D3 FIXED on 0895d33, in both page states. combat.leave() now clears the runtime (runtime: null on both the success and error paths), so the CombatPanel auto-select guard no longer lapses after a battle has been run and left: empty-ground clicks during setup clear the selection, token clicks still select their unit, and live-battle selection is unchanged. Carried forward: setup "QA D3 A" active at 8/8, a battle has been run and left in this page session.


**Check 1 — PASSED:** In a clean page session, clicking empty ground at three different cells clears the selection each time

State A — clean page session (reloaded; no battle run since load), setup "QA D3 A" with four placed units: clicking Alpha Leader's, Alpha Trooper's and Bravo Leader's tokens selected each unit, and the following empty-ground clicks at cells 32,8 / 31,26 / 30,14 each CLEARED the selection, which stayed null 800 ms later (interactions 3–5).


**Check 2 — PASSED:** After a battle has been started and left in the same page session, clicking empty ground still clears the selection each time

🟢 The case that failed on 2a7714a now passes. State B — the same page session after a battle had been started and left: the four remaining units were deployed, Start battle ran, "Back to board editor" left the battle, and "Resume current setup" reopened the 8/8 setup with NO unit auto-selected. Clicking Bravo Scout, Alpha Trooper and Bravo Leader selected each in turn, and the empty-ground clicks at 32,8 / 31,26 / 30,14 each cleared the selection and it stayed clear (interactions 8–10). On 2a7714a all three re-selected Alpha Leader, because combat.leave() left runtime set; leave() now sets runtime: null.


**Check 3 — PASSED:** Clicking a token still selects that token's unit, and live-battle selection is unchanged

Token clicks select their own unit in both states (six token clicks in total), and live-battle selection is unchanged: after Start battle the Active unit was "Bravo Scout #8 / Team Bravo" and clicking Alpha Leader's token switched it to "Alpha Leader #1 / Team Alpha" (interaction 6).


### M24-01 interaction 1 — 2026-09-20T01:51:28.852Z

**Step:** State A (clean page session): reload the page, set the camera to Top down, then begin a setup "QA D3 A" with Team Alpha + Team Bravo and deploy four units

**Expected:** A setup with placed units in a session where no battle has been run

**Observed:** After reload: readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".


### M24-01 interaction 2 — 2026-09-20T01:52:05.653Z

**Step:** State A: open the Battle panel, begin setup "QA D3 A" and deploy four units at 22,19 / 24,19 / 22,21 / 24,21

**Expected:** Deploy · 4/8 with four tokens on the board

**Observed:** State A setup: begin pressed; {"brand":"BATTLE SETUP","selectedUnit":"Bravo Trooper","nav":"Deploy · 4/8","roster":["Alpha Leader · Placed · 22.5, 19.5″","Alpha Trooper · Placed · 24.5, 19.5″","Alpha Trooper · Reserve","Alpha Scout · Reserve"]}.


### M24-01 interaction 3 — 2026-09-20T01:52:37.987Z

**Step:** State A: click Alpha Leader's token, then click empty ground at cell 32,8 and wait

**Expected:** The selection clears and stays clear

**Observed:** State A — Alpha Leader token → "Alpha Leader"; empty 32,8 → null; after 800 ms null.


### M24-01 interaction 4 — 2026-09-20T01:52:44.538Z

**Step:** State A: click Alpha Trooper's token, then click empty ground at cell 31,26 and wait

**Expected:** The selection clears and stays clear

**Observed:** State A — Alpha Trooper token → "Alpha Trooper"; empty 31,26 → null; after 800 ms null.


### M24-01 interaction 5 — 2026-09-20T01:52:51.114Z

**Step:** State A: click Bravo Leader's token, then click empty ground at cell 30,14 and wait

**Expected:** The selection clears and stays clear

**Observed:** State A — Bravo Leader token → "Bravo Leader"; empty 30,14 → null; after 800 ms null.


### M24-01 interaction 6 — 2026-09-20T01:53:39.217Z

**Step:** State B: deploy the remaining four units, press "Start battle", and check the live selection — a unit is active, and clicking a different unit's token switches to it

**Expected:** A live battle runs and live selection behaves as before

**Observed:** Deployed "Deploy · 8/8"; Start pressed → {"brand":"LIVE BATTLE","selectedUnit":null,"activeUnit":"Bravo Scout #8 / Team Bravo"}; after clicking Alpha Leader's token in the live battle {"brand":"LIVE BATTLE","selectedUnit":null,"activeUnit":"Alpha Leader #1 / Team Alpha"}.


### M24-01 interaction 7 — 2026-09-20T01:54:12.603Z

**Step:** State B: press "Back to board editor" to leave the live battle, then reopen the Battle panel and press "Resume current setup"

**Expected:** The setup is active again in a session where a battle has been run and left

**Observed:** After leaving the battle: {"brand":"BOARD EDITOR","selectedUnit":null,"activeUnit":null,"nav":null}; after Resume current setup: {"brand":"BATTLE SETUP","selectedUnit":null,"activeUnit":null,"nav":"Deploy · 8/8"}.


### M24-01 interaction 8 — 2026-09-20T01:54:20.696Z

**Step:** State B (a battle has been run and left): click Bravo Scout's token, then click empty ground at cell 32,8 and wait

**Expected:** The selection clears and stays clear

**Observed:** State B — Bravo Scout token → "Bravo Scout"; empty 32,8 → null; after 800 ms null.


### M24-01 interaction 9 — 2026-09-20T01:54:27.252Z

**Step:** State B (a battle has been run and left): click Alpha Trooper's token, then click empty ground at cell 31,26 and wait

**Expected:** The selection clears and stays clear

**Observed:** State B — Alpha Trooper token → "Alpha Trooper"; empty 31,26 → null; after 800 ms null.


### M24-01 interaction 10 — 2026-09-20T01:54:33.782Z

**Step:** State B (a battle has been run and left): click Bravo Leader's token, then click empty ground at cell 30,14 and wait

**Expected:** The selection clears and stays clear

**Observed:** State B — Bravo Leader token → "Bravo Leader"; empty 30,14 → null; after 800 ms null.


**Diagnostics:**

- 2026-09-20T01:51:29.071Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.
