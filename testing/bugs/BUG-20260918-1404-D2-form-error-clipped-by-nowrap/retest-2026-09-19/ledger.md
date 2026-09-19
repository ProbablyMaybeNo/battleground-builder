# Retest interactions — D2 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-02 — D2 retest: Library validation alert visibility — **PASSED**

**Outcome:** D2 FIXED. The Library validation alert now wraps on a full-width row below Save/Close (1036 px, text fits, no horizontal scroll) in both the Equipment and Unit dialogs, and still takes focus while keeping the invalid draft. Unchanged observation (product-decision list, not D2): the message is a raw data path ("$.equipment[2].name"). Separate note for M22-04: the status bar read "No active battle." throughout these editor-only missions.


**Check 1 — PASSED:** In the Equipment dialog, Save with a blank Item name shows the whole alert message, and the dialog body does not scroll horizontally

Equipment dialog (Edit Field kit), blank Item name, Save at 1440x900 (interaction 3): the role=alert "$.equipment[2].name: expected a non-empty string" renders on its own full-width row below Save/Close, 1036 px wide with scrollWidth 1036 (text fits), white-space normal, entirely inside the dialog (193–1232 within 180–1260). No element inside the dialog scrolls horizontally, and the dialog itself does not. Screenshot M22-02-0003-after.png shows the whole message. At 7abdfb7 the same alert was 285 px wide with 384 px of text, clipped at "…expected a non-emp", and the body scrolled horizontally (1150 vs 1063).


**Check 2 — PASSED:** The same holds in the Unit dialog

Unit dialog (Edit Alpha Scout), blank Profile name, Save (interaction 7): the alert "$.profiles[2].name: expected a non-empty string" is 1036 px wide with scrollWidth 1036, white-space normal, inside the dialog, and fully visible below Save/Close in M22-02-0007-after.png. No horizontal scrolling anywhere in the dialog.


**Check 3 — PASSED:** The alert still takes focus, and the invalid draft is kept for correction (regression of M12-06 check 2)

In both dialogs the alert held keyboard focus (document.activeElement is the alert), the dialog stayed open, and the invalid draft was kept exactly as typed: Equipment name "" with cost "7" (stored item unchanged: Field kit, cost 5); Unit name "" with Base point cost "12" (stored profile unchanged: Alpha Scout, 10). Closing after retyping the name discarded the drafts; nothing was stored.


### M22-02 interaction 1 — 2026-09-19T21:22:39.297Z

**Step:** Select the Equipment library category

**Expected:** The Equipment list shows the three example items

**Observed:** Equipment selected; rows ["Training rifle","Light armor","Field kit"].


### M22-02 interaction 2 — 2026-09-19T21:22:42.734Z

**Step:** Press "Edit Field kit"

**Expected:** The Edit Equipment dialog opens

**Observed:** Dialog "Edit Equipment" opened with fields ["Item name","Item point cost","Catalog kind","Slot name","Slot cost","Required unit tags","Item tags","Health modifier","Armor modifier","Move modifier","Equipment notes"].


### M22-02 interaction 3 — 2026-09-19T21:23:27.468Z

**Step:** Edit Field kit: change Item point cost from 5 to 7, clear Item name, then press Save

**Expected:** A focused alert shows the whole validation message; the dialog body does not scroll horizontally; the draft is kept

**Observed:** Equipment alert: {"text":"$.equipment[2].name: expected a non-empty string","clientWidth":1036,"scrollWidth":1036,"clientHeight":41,"scrollHeight":41,"rect":[193,666,1232,708],"whiteSpace":"normal","focused":true,"insideDialog":true}; dialog [180,1260]; horizontally scrolling elements inside the dialog []; dialog itself null; active element P:$.equipment[2].name: expected a non-empty string. Draft kept: name "", cost "7". Stored item unchanged: {"name":"Field kit","cost":5} (before {"name":"Field kit","cost":5}).


### M22-02 interaction 4 — 2026-09-19T21:23:35.535Z

**Step:** Type the name "Field kit" back into Item name, then press Close

**Expected:** The dialog closes without saving; the stored cost stays 5

**Observed:** Closed: open dialogs 0; stored item {"name":"Field kit","cost":5}.


### M22-02 interaction 5 — 2026-09-19T21:24:05.095Z

**Step:** Select the Units library category

**Expected:** The Units list shows six profiles

**Observed:** Units rows ["Alpha Leader","Alpha Trooper","Alpha Scout","Bravo Leader","Bravo Trooper","Bravo Scout"].


### M22-02 interaction 6 — 2026-09-19T21:24:08.645Z

**Step:** Press "Edit Alpha Scout"

**Expected:** The Edit Unit dialog opens

**Observed:** Edit Unit open; Profile name field 1, Base point cost field 1.


### M22-02 interaction 7 — 2026-09-19T21:24:12.371Z

**Step:** Change Base point cost from 10 to 12, clear Profile name, then press Save

**Expected:** A focused alert shows the whole validation message; no horizontal scroll; the draft is kept

**Observed:** Unit alert: {"text":"$.profiles[2].name: expected a non-empty string","clientWidth":1036,"scrollWidth":1036,"rect":[193,829,1232,871],"whiteSpace":"normal","focused":true,"insideDialog":true}; dialog [180,1260]; horizontally scrolling elements []. Draft kept: name "", cost "12". Stored profile {"id":"example.alpha.scout","name":"Alpha Scout","baseCost":10} (before {"id":"example.alpha.scout","name":"Alpha Scout","baseCost":10}).


### M22-02 interaction 8 — 2026-09-19T21:24:20.498Z

**Step:** Type "Alpha Scout" back into Profile name, then press Close

**Expected:** The dialog closes without saving

**Observed:** Closed: open dialogs 0; stored profile {"id":"example.alpha.scout","name":"Alpha Scout","baseCost":10}.
