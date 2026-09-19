# Recorded interactions — D2 (M12-06)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M12-06 interaction 4 — 2026-09-18T21:02:59.352Z

**Step:** Edit QA Kit: set notes to "Draft kept probe", clear Item name, then press Save

**Expected:** Save is refused with a focused alert and the dialog keeps the invalid draft

**Observed:** After Save with a blank name: dialog open true, {"title":"Edit Equipment","name":"","cost":"14","notes":"Draft kept probe","alert":"$.equipment[4].name: expected a non-empty string","alertFocused":true}, focus on "P:$.equipment[4].name: expected a non-empt". Stored item unchanged: {"name":"QA Kit","cost":14,"notes":"QA notes: issued to scouts only."}.

**Files:** `screenshots/M12-06-0004-after.png`, `M12-06-0004-state.yml`


## M12-06 interaction 8 — 2026-09-18T21:04:09.187Z

**Step:** Measure the validation alert layout: Edit QA Kit, clear Item name, Save, and measure the alert against the dialog

**Expected:** Record whether the alert fits inside the dialog

**Observed:** Alert box {"left":943,"right":1232,"width":289} (scrollWidth 384 vs clientWidth 285); dialog {"left":180,"right":1260,"width":1080}; dialog body {"left":181,"right":1259,"width":1079} with scrollWidth 1150 vs clientWidth 1063; the alert is a child of the Save/Close .button-pair (["BUTTON:365","BUTTON:365","P[alert]:289"], grid columns "none"), white-space nowrap. The alert's right edge 1232 passes the dialog's right edge 1260, so its text is clipped and the body scrolls horizontally.

**Files:** `screenshots/M12-06-0008-after.png`, `M12-06-0008-state.yml`
