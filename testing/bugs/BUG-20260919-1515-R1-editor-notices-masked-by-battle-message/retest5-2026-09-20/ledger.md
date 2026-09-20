# Round-5 retest interactions — R1 (run 2026-09-20T18-19-30-791Z, commit d1e4646)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M26-04 — R1 guard: editor notices in the status bar — **PASSED**

**Outcome:** R1 guard passes on d1e4646. Status-bar messages stay specific on all four paths exercised — save, refused build, setup exit and battle exit — and the core tier holds at 22/22. The camera calibration needed for the build drag verified at three probe cells before use.


**Check 1 — PASSED:** Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"

"Save board" showed its own notice, "Board saved in this browser. Export JSON for a portable copy." (interaction 1) — not the generic battle message that R1 was about. A right-drag build from 22,12 to 24,14 across the "Operations" building was refused with the specific reason "Structures cannot overlap. Place them edge to edge to join.", and the structure count was unchanged at 14 (interaction 3), so the refusal was real and its reason reached the status bar.


**Check 2 — PASSED:** Leaving a setup still shows the pause cue (D4), and leaving a battle still shows its editor notice

Leaving a setup begun from the editor board showed the D4 cue "Battle paused. Resume to continue deployment."; loading the Summed roll-over battle and leaving it showed the battle-exit notice "Battle paused. Original editor board restored." (interaction 4). The two exits keep their distinct messages, which is what R1 collapsed.


**Check 3 — PASSED:** The QA core tier stays at 22/22

The QA core tier on this commit ran 22 missions: 22 passed, 0 failed, 0 blocked, 0 skipped (node testing/scripts/run.mjs --tier core against d1e4646, report preserved as testing/reports/RUN-0015-d1e4646.md).


### M26-04 interaction 1 — 2026-09-20T18:27:57.134Z

**Step:** Press "Save board" and read the status bar

**Expected:** The save notice is shown

**Observed:** Save board: status bar "Board saved in this browser. Export JSON for a portable copy.".


### M26-04 interaction 2 — 2026-09-20T18:28:00.591Z

**Step:** Set the camera to Top down and close the Camera panel

**Expected:** The CAMERA readout reads TOP

**Observed:** Readouts "BOARD 36 × 36 INSTRUCTURES 14GRID 1 INSNAP ONCAMERA TOP".


### M26-04 interaction 3 — 2026-09-20T18:28:35.504Z

**Step:** Build mode: right-drag from cell 22,12 to 24,14 over the "Operations" building so the build is refused, then read the status bar

**Expected:** The refusal reason is shown

**Observed:** Refused build: structures 14 → 14; status bar "Structures cannot overlap. Place them edge to edge to join.".


### M26-04 interaction 4 — 2026-09-20T18:28:43.452Z

**Step:** Begin a setup, leave it with "Back to board editor", then start a battle from the resumed setup and leave that too, reading the status bar after each exit

**Expected:** The setup exit shows the pause cue and the battle exit shows its own editor notice

**Observed:** After leaving the setup: status bar "Battle paused. Resume to continue deployment.". After loading a battle (pressed) and leaving it: "Battle paused. Original editor board restored.".
