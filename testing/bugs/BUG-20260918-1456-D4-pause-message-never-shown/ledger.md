# Recorded interactions — D4 (M14-04)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M14-04 interaction 2 — 2026-09-18T21:56:23.015Z

**Step:** Change the setup without saving: return Bravo Trooper (13.5, 5.5) to reserve (6/8), then press "Back to board editor"

**Expected:** The setup pauses; record where "Battle paused. Resume to continue deployment." appears

**Observed:** Unsaved change: Deploy · 6/8. After Back to board editor: brand "BOARD EDITOR", panel null, status bar "Board saved in this browser. Export JSON for a portable copy." (title "Board saved in this browser. Export JSON for a portable copy."), "Battle paused…" text anywhere on the page: false, in any title: false. Reopened Battle panel: Resume current setup true, statuses ["Select teams below to begin."], "Battle paused…" anywhere: false.

**Files:** `screenshots/M14-04-0002-before.png`, `screenshots/M14-04-0002-after.png`, `M14-04-0002-state.yml`


## M14-04 interaction 3 — 2026-09-18T21:56:31.176Z

**Step:** Press "Resume current setup"

**Expected:** The paused setup returns exactly as it was left, including the unsaved change

**Observed:** Resumed: brand "BATTLE SETUP", Deploy · 6/8, Bravo Leader "Bravo Leader · Reserve", Bravo Trooper "Bravo Trooper · Reserve", statuses ["2 units in reserve","Deployment resumed."], hints ["Deployment resumed.","Deployment resumed.","Each seed starts a fresh copy of this battle’s frozen scenario and team policies. Runs save after every action and continue while you edit the board. Closing the app stops work; reopen and resume explicitly."].

**Files:** `screenshots/M14-04-0003-after.png`, `M14-04-0003-state.yml`
