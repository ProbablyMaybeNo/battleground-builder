# Recorded interactions — D1 (M12-01)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M12-01 interaction 7 — 2026-09-17T18:13:47.963Z

**Step:** Edit QA Ranger: type 1.25 into Base diameter and read the field, then type 1.4 and Save

**Expected:** The step-0.1 field rounds 1.25 to 1.3; an on-step 1.4 saves exactly with no depth

**Observed:** Base shape "circle"; Base diameter declares step 0.1. Typing 1.25 settled the field on "1.3" (rounded to the step); typing 1.4 settled on "1.4000000000000001"; Base depth fields present: 0. After Save (dialog open 0) the stored profile is {"baseShape":"circle","baseDiameter":1.4000000000000001,"hasDepth":false} (before this edit: diameter 1.3).

**Files:** `screenshots/M12-01-0007-after.png`, `M12-01-0007-state.yml`


## M12-01 interaction 8 — 2026-09-17T18:14:47.538Z

**Step:** Reopen Edit QA Ranger and scroll Token appearance > Base diameter into view

**Expected:** The field shows the value that was saved for a typed 1.4

**Observed:** Reopened Edit QA Ranger: the Base diameter field reads "1.4000000000000001", and the stored baseDiameter is 1.4000000000000001. The value typed in the previous interaction was "1.4".

**Files:** `screenshots/M12-01-0008-after.png`, `M12-01-0008-state.yml`
