# Round-4 retest interactions — R1 (run 2026-09-20T09-53-25-882Z, commit 5500cd2)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M25-04 — R1 guard: editor notices in the status bar — **PASSED**

**Outcome:** R1 guard PASSED on 5500cd2: editor notices, the D4 setup-exit cue and the battle-exit notice all still appear, and the core tier is unchanged at 22/22.


**Check 1 — PASSED:** Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"

"Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 1), and a right-drag over the "Operations" building was refused with "Structures cannot overlap. Place them edge to edge to join." while the board stayed at 14 structures (interaction 3). Editor notices are intact.


**Check 2 — PASSED:** Leaving a setup still shows the pause cue (D4), and leaving a battle still shows its editor notice

Leaving a setup showed the D4 pause cue "Battle paused. Resume to continue deployment.", and leaving a live battle showed "Battle paused. Original editor board restored." (interaction 4). Both exit paths still write their own editor notice after the clearEditorBackup() change.


**Check 3 — PASSED:** The QA core tier stays at 22/22

The QA core tier stayed at 22/22 on this commit: 22 missions, 22 PASS, 0 FAIL (testing/reports/RUN-0014-5500cd2.md; the runner assigned RUN-0013, renamed to avoid colliding with the round-3 run).


### M25-04 interaction 1 — 2026-09-20T10:00:39.431Z

**Step:** Press "Save board" and read the status bar

**Expected:** The save notice is shown

**Observed:** Save board: status bar "Board saved in this browser. Export JSON for a portable copy.".


### M25-04 interaction 2 — 2026-09-20T10:00:42.625Z

**Step:** Set the camera to Top down and close the Camera panel

**Expected:** The CAMERA readout reads TOP

**Observed:** Readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".


### M25-04 interaction 3 — 2026-09-20T10:01:16.189Z

**Step:** Build mode: right-drag from cell 22,12 to 24,14 over the "Operations" building so the build is refused, then read the status bar

**Expected:** The refusal reason is shown

**Observed:** Refused build: structures 14 → 14; status bar "Structures cannot overlap. Place them edge to edge to join.".


### M25-04 interaction 4 — 2026-09-20T10:01:23.554Z

**Step:** Begin a setup, leave it with "Back to board editor", then start a battle from the resumed setup and leave that too, reading the status bar after each exit

**Expected:** The setup exit shows the pause cue and the battle exit shows its own editor notice

**Observed:** After leaving the setup: status bar "Battle paused. Resume to continue deployment.". After loading a battle (pressed) and leaving it: "Battle paused. Original editor board restored.".
