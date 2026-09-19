# Retest interactions — D1 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-01 — D1 retest: step-0.1 number precision — **BLOCKED**

**Outcome:** Operator harness error: interaction 2 clicked the hidden "Add test content" button (inside the closed "Test content" disclosure) without pre-checking the locator, so the interaction errored and the mission cannot be passed. Interaction 1 loaded the app normally. Re-run as M22-01A with the same checks.


**Check 1 — NOT ASSESSED:** Typing 1.4, 0.3, 0.7 and 2.3 into a step-0.1 field (Base diameter) and saving stores and displays each value exactly


**Check 2 — NOT ASSESSED:** An off-step 1.25 still rounds to 1.3


### M22-01 interaction 1 — 2026-09-19T21:18:41.079Z

**Step:** Open the production app at http://127.0.0.1:5231 in the fresh test profile

**Expected:** The editor loads with the sample board

**Observed:** Loaded "NEXUS — Skirmish Board Builder", brand "BOARD EDITOR". Header: "NEXUS BOARD EDITOR Outpost / Sector 07 Select V Build B Place P Save board". localStorage keys at start: []. User agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36.


### M22-01 interaction 2 — 2026-09-19T21:18:45.288Z

**Step:** Open the Library panel and press "Add test content"

**Expected:** The library gains example stats, factions, units, equipment and teams

**Observed:** Harness error, not an application fault: the operator clicked "Add test content" without first opening its collapsed "Test content" disclosure in the Game library panel, so the click timed out on a hidden button. A read-only probe afterwards confirmed the button sits inside <details> "Test content" (closed).

**Action error:** TimeoutError: locator.click: Timeout 10000ms exceeded.
Call log:
[2m  - waiting for locator('button').filter({ hasText: /^Add test content$/ })[22m
[2m    - locator resolved to <button class="action " data-tone="neutral">Add test content</button>[22m
[2m  - attempting click action[22m
[2m    2 × waiting for element to be visible, enabled and stable[22m
[2m      - element is not visible[2


**Diagnostics:**

- 2026-09-19T21:18:41.300Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** No browser diagnostics were recorded; the only error is the operator's own click timeout.


## M22-01A — D1 retest: step-0.1 number precision (re-run of M22-01) — **PASSED**

**Outcome:** D1 FIXED. Step-0.1 Base diameter stores and shows 1.4, 0.3, 0.7 and 2.3 exactly (all four produced IEEE noise at 7abdfb7), and off-step 1.25 still rounds to 1.3. Fixture: "Add test content" (6 profiles, 2 teams, 3 equipment). Carried forward: Alpha Scout base diameter 1.3.


**Check 1 — PASSED:** Typing 1.4, 0.3, 0.7 and 2.3 into a step-0.1 field (Base diameter) and saving stores and displays each value exactly

Each on-step value was typed key by key into the step-0.1 Base diameter field of Edit Unit (Alpha Scout), committed with Tab and saved; the dialog was then reopened. 1.4 → field "1.4", stored 1.4, reopened "1.4" (screenshot M22-01A-0006-after.png shows "1.4 in"); 0.3 → "0.3", stored 0.3, reopened "0.3"; 0.7 → "0.7", 0.7, "0.7"; 2.3 → "2.3", 2.3, "2.3". No floating-point noise in the field, in storage (IndexedDB nexus.content.v1 profile baseDiameter) or on reopen. At 7abdfb7 the same 1.4 gave 1.4000000000000001.


**Check 2 — PASSED:** An off-step 1.25 still rounds to 1.3

Typing the off-step 1.25 committed as "1.3" on Tab, stored 1.3 and reopened as "1.3", so step rounding still applies (interactions 13–14).


### M22-01A interaction 1 — 2026-09-19T21:19:31.612Z

**Step:** In the Game library panel, open the "Test content" disclosure

**Expected:** The disclosure opens and shows "Add test content"

**Observed:** "Test content" opened; "Add test content" visible true, enabled true.


### M22-01A interaction 2 — 2026-09-19T21:19:34.783Z

**Step:** Press "Add test content"

**Expected:** The library gains example stats, factions, units, equipment and teams

**Observed:** Library after Add test content: {"stats":3,"factions":2,"profiles":6,"teams":2,"equipment":3}; profiles [{"name":"Alpha Leader","shape":"circle","d":1},{"name":"Alpha Trooper","shape":"circle","d":1},{"name":"Alpha Scout","shape":"circle","d":1},{"name":"Bravo Leader","shape":"circle","d":1},{"name":"Bravo Trooper","shape":"circle","d":1},{"name":"Bravo Scout","shape":"circle","d":1}]; panel status ["Test content ready: Team Alpha, Team Bravo, library entries, checks and board objects."].


### M22-01A interaction 3 — 2026-09-19T21:20:17.208Z

**Step:** Select the Units library category

**Expected:** The Units list shows the six example profiles

**Observed:** Units pressed true; rows ["Alpha Leader","Alpha Trooper","Alpha Scout","Bravo Leader","Bravo Trooper","Bravo Scout"].


### M22-01A interaction 4 — 2026-09-19T21:20:20.631Z

**Step:** Press "Edit Alpha Scout"

**Expected:** The Edit Unit dialog opens

**Observed:** Dialog "Edit Unit" opened. Token appearance disclosure 1, Base shape select 1, Base diameter input 1, footer buttons ["Save","Close"].


### M22-01A interaction 5 — 2026-09-19T21:20:41.364Z

**Step:** Token appearance > Base diameter: select the field, type "1.4" key by key, press Tab, then press Save

**Expected:** The field commits and Save stores the value

**Observed:** Typed "1.4". After Tab the field read "1.4". Save closed the dialog (open dialogs 0); stored baseDiameter = 1.4.


### M22-01A interaction 6 — 2026-09-19T21:20:49.369Z

**Step:** Press "Edit Alpha Scout" and read Token appearance > Base diameter

**Expected:** The field shows the saved value

**Observed:** Reopened Edit Unit: Base diameter reads "1.4" (stored 1.4).


### M22-01A interaction 7 — 2026-09-19T21:20:55.326Z

**Step:** Token appearance > Base diameter: select the field, type "0.3" key by key, press Tab, then press Save

**Expected:** The field commits and Save stores the value

**Observed:** Typed "0.3". After Tab the field read "0.3". Save closed the dialog (open dialogs 0); stored baseDiameter = 0.3.


### M22-01A interaction 8 — 2026-09-19T21:21:01.797Z

**Step:** Press "Edit Alpha Scout" and read Token appearance > Base diameter

**Expected:** The field shows the saved value

**Observed:** Reopened Edit Unit: Base diameter reads "0.3" (stored 0.3).


### M22-01A interaction 9 — 2026-09-19T21:21:07.790Z

**Step:** Token appearance > Base diameter: select the field, type "0.7" key by key, press Tab, then press Save

**Expected:** The field commits and Save stores the value

**Observed:** Typed "0.7". After Tab the field read "0.7". Save closed the dialog (open dialogs 0); stored baseDiameter = 0.7.


### M22-01A interaction 10 — 2026-09-19T21:21:14.411Z

**Step:** Press "Edit Alpha Scout" and read Token appearance > Base diameter

**Expected:** The field shows the saved value

**Observed:** Reopened Edit Unit: Base diameter reads "0.7" (stored 0.7).


### M22-01A interaction 11 — 2026-09-19T21:21:20.570Z

**Step:** Token appearance > Base diameter: select the field, type "2.3" key by key, press Tab, then press Save

**Expected:** The field commits and Save stores the value

**Observed:** Typed "2.3". After Tab the field read "2.3". Save closed the dialog (open dialogs 0); stored baseDiameter = 2.3.


### M22-01A interaction 12 — 2026-09-19T21:21:27.184Z

**Step:** Press "Edit Alpha Scout" and read Token appearance > Base diameter

**Expected:** The field shows the saved value

**Observed:** Reopened Edit Unit: Base diameter reads "2.3" (stored 2.3).


### M22-01A interaction 13 — 2026-09-19T21:21:33.238Z

**Step:** Token appearance > Base diameter: select the field, type "1.25" key by key, press Tab, then press Save

**Expected:** The field commits and Save stores the value

**Observed:** Typed "1.25". After Tab the field read "1.3". Save closed the dialog (open dialogs 0); stored baseDiameter = 1.3.


### M22-01A interaction 14 — 2026-09-19T21:21:39.924Z

**Step:** Press "Edit Alpha Scout" and read Token appearance > Base diameter

**Expected:** The field shows the saved value

**Observed:** Reopened Edit Unit: Base diameter reads "1.3" (stored 1.3).


### M22-01A interaction 15 — 2026-09-19T21:22:16.397Z

**Step:** Close the Edit Unit dialog without changes

**Expected:** The dialog closes and nothing is saved

**Observed:** Closed without saving: open dialogs 0. Alpha Scout keeps base diameter 1.3 (carried forward).
