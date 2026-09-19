# Recorded interactions — D9 (M17-01A)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M17-01A interaction 2 — 2026-09-19T00:16:08.175Z

**Step:** Battle panel: select Team Bravo + QA Squad Team, name "QA Portable Battle", Begin setup; deploy QA Squad Team at 10,22 / 12,22 / 14,22 / 16,22 and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25; Rules & play: Whole team, Seed 7; Start battle; End turn once

**Expected:** A UI-started live battle (with its Phase 2 package) with a few events

**Observed:** Begin pressed; roster ["Team BravoBravo Leader · Placed · 10.5, 25.5″","Team BravoBravo Trooper · Placed · 12.5, 25.5″","Team BravoBravo Trooper · Placed · 14.5, 25.5″","Team BravoBravo Scout · Placed · 16.5, 25.5″","QA Squad TeamQA Ranger / Fire team · Placed · 10.5, 22.5″","QA Squad TeamQA Ranger / Fire team · Placed · 12.5, 22.5″","QA Squad TeamQA Ranger / Fire team · Placed · 14.5, 22.5″","QA Squad TeamQA Ranger Copy · Placed · 16.5, 22.5″"]; misplaced []. Start pressed ["Invalid battle setup: $.units[0].stats.armor: references a missing stat"]; live false; End turn undefined; undefined; scenario "undefined".

**Files:** `screenshots/M17-01A-0002-after.png`, `M17-01A-0002-state.yml`
