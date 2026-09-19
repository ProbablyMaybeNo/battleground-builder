# Retest interactions — D12 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-12 — D12 retest: experiment Variant value — **PASSED**

**Outcome:** D12 FIXED. The experiment "Variant value" no longer rewrites partial or invalid input: invalid entries are refused with "Variant value must be a finite number." and nothing is stored, valid values save exactly as typed (2.5), and a rule-invalid value (-1) is kept as typed and refused with a stated reason. Not covered by this retest: the same Number(e.target.value) pattern still exists in the automation, batch, inspector, display and replay number fields (only ExperimentPanel was changed in 6c5c475). Carried forward: one stored experiment "QA D12 decimal" (rule damage → 2.5).


**Check 1 — PASSED:** Saving with "1e999", "-" or an empty Variant value is refused with a message each time, and nothing is stored

Three refusals, one interaction each, on the automated Summed roll-over reference battle. "1e999" typed key by key left the field "" (the number input rejects the overflowing entry; keystroke trail 1→"1", e→"", 9→"1e9", 9→"1e99", 9→"") and Save gave "Variant value must be a finite number." with nothing stored. "-" left the field "" and was refused the same way. An empty field was refused the same way. The IndexedDB experiments store stayed empty across all three (0 entries). At 7abdfb7 each transiently invalid entry became "0" and typing continued after it, so "1e999" silently saved 999.


**Check 2 — PASSED:** "2.5" and "-1" store exactly what was typed, or are refused by a stated rule

"2.5" was kept exactly as typed and saved: "Both frozen versions saved. Run each version, then compare.", stored as {name: "QA D12 decimal", kind: "rule", value: 2.5}. "-1" was also kept exactly as typed ("-" left the field empty, then "1" produced "-1" — at 7abdfb7 this sequence produced "0" then "01" and saved 1) and was refused by a stated rule: "Invalid battle mechanics or damage rules." (negative damage), with nothing stored.


### M22-12 interaction 1 — 2026-09-19T22:07:45.475Z

**Step:** Create an experiment: name "QA D12 non-finite", type "1e999" into Variant value key by key, then press "Save controlled experiment"

**Expected:** refused with a message; nothing stored

**Observed:** "QA D12 non-finite" — keystrokes ["(cleared)=\"\"","1=\"1\"","e=\"\"","9=\"1e9\"","9=\"1e99\"","9=\"\""]; field before save ""; Save pressed; messages ["Variant value must be a finite number. Queue finished. Review each outcome below."]; stored entries with this name []; total experiments 0.


### M22-12 interaction 2 — 2026-09-19T22:07:54.962Z

**Step:** Create an experiment: name "QA D12 dash", type "-" into Variant value key by key, then press "Save controlled experiment"

**Expected:** refused with a message; nothing stored

**Observed:** "QA D12 dash" — keystrokes ["(cleared)=\"\"","-=\"\""]; field before save ""; Save pressed; messages ["Variant value must be a finite number. Queue finished. Review each outcome below."]; stored entries with this name []; total experiments 0.


### M22-12 interaction 3 — 2026-09-19T22:08:03.084Z

**Step:** Create an experiment: name "QA D12 empty", type nothing (empty field) into Variant value key by key, then press "Save controlled experiment"

**Expected:** refused with a message; nothing stored

**Observed:** "QA D12 empty" — keystrokes ["(cleared)=\"\""]; field before save ""; Save pressed; messages ["Variant value must be a finite number. Queue finished. Review each outcome below."]; stored entries with this name []; total experiments 0.


### M22-12 interaction 4 — 2026-09-19T22:08:10.844Z

**Step:** Create an experiment: name "QA D12 decimal", type "2.5" into Variant value key by key, then press "Save controlled experiment"

**Expected:** stored exactly as typed, or refused by a stated rule

**Observed:** "QA D12 decimal" — keystrokes ["(cleared)=\"\"","2=\"2\"",".=\"2\"","5=\"2.5\""]; field before save "2.5"; Save pressed; messages ["Both frozen versions saved. Run each version, then compare. Queue finished. Review each outcome below."]; stored entries with this name [{"name":"QA D12 decimal","kind":"rule","value":2.5}]; total experiments 1.


### M22-12 interaction 5 — 2026-09-19T22:08:19.701Z

**Step:** Create an experiment: name "QA D12 negative", type "-1" into Variant value key by key, then press "Save controlled experiment"

**Expected:** stored exactly as typed, or refused by a stated rule

**Observed:** "QA D12 negative" — keystrokes ["(cleared)=\"\"","-=\"\"","1=\"-1\""]; field before save "-1"; Save pressed; messages ["Invalid battle mechanics or damage rules. Queue finished. Review each outcome below."]; stored entries with this name []; total experiments 1.
