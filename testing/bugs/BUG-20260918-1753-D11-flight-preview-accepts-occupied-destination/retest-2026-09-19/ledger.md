# Retest interactions — D11 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-11 — D11 retest: occupied Flight destinations — **PASSED**

**Outcome:** D11 FIXED. The Flight preview now rejects a destination occupied by another model, in the engine (scripted repro), in the UI (Commit Flight disabled with a reason) and in automation (the seed that used to fail now finishes). Carried forward: automated Summed roll-over reference battle live; saved batch "QA Retest D11" with 4 completed runs in IndexedDB.


**Check 1 — PASSED:** The scripted repro (`npx tsx …/repro.ts …/D11-seed13-run.json`) reports 9,9 and 7.75,9 as illegal with a reason, and 5,5 still legal

Scripted repro run exactly as specified from the repository root at 6c5c475 (2026-09-19T21:17:33Z, node v24.6.0): "npx tsx testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/repro.ts …/D11-seed13-run.json" printed: flight to {"x":9,"y":9,"z":0} -> legal FALSE, errors ["Destination overlaps another model (amber:unit:1:amber-scout)."]; flight to {"x":7.75,"y":9,"z":0} -> legal FALSE, errors ["Destination overlaps another model (amber:unit:2:amber-scout)."]; flight to {"x":5,"y":5,"z":0} -> legal true, errors [] (exit 0). At 7abdfb7 the first two were legal with no errors. Source: clearanceErrors now runs footprintOverlaps against every other model at the same elevation (advancedMovement.ts:19).


**Check 2 — PASSED:** In the UI, a Flight preview onto another model's base is refused with a reason

In the UI (Summed roll-over reference, Scout #1 / Cyan moved to 11,4, unengaged): Flight to 16 / 4 / 0 — the base of Amber Scout #4 — previews "FLIGHT PATH PREVIEW Destination overlaps another model (amber:unit:2:amber-scout). Movement enters contact with amber:unit:2:amber-scout, amber:unit:1:amber-scout." with "Commit Flight" DISABLED (interaction 5). Control: Flight to free ground 13 / 6 / 0 previews "(11.0, 4.0, 0.0) → (13.0, 6.0, 0.0) · 2.83″ · 3 AP · landing valid" with Commit Flight enabled (interaction 6). Disclosed: interaction 3 previewed from 14,4 where Scout #1 was engaged, which also blocks Flight ("The unit is engaged and this movement mode does not allow departure"), so the check was redone from an unengaged position. Unchanged product-decision observation: the reason names raw unit ids.


**Check 3 — PASSED:** An automated batch on the Summed roll-over reference battle has no run that fails with the overlap error

Automated batch "QA Retest D11" (seeds 11, 12, 13, 14; 1 worker; 120 s limit) on the Summed roll-over reference battle with both teams automated: "Queue finished. Review each outcome below." — seed 13 FINISHED with 146 actions, seeds 11, 12 and 14 stalled with "No legal candidate is available within this policy and destination search." No run failed, and no run message mentions "The model base overlaps blocked geometry". At 7abdfb7 seed 13 ended "failed" with "Action could not resolve: Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry."


### M22-11 interaction 1 — 2026-09-19T22:01:31.177Z

**Step:** Recorded setup: open the Battle panel and load the Summed roll-over reference battle with automation unticked

**Expected:** The reference battle is live with Cyan to act

**Observed:** Load {"load":"pressed","brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"],"mode":"MODE: WHOLE TEAM","msgs":["STATUS: Battle restored with its original state."]}; units ["Scout #1 / Cyan","Scout #2 / Cyan","Scout #3 / Amber","Scout #4 / Amber"].


### M22-11 interaction 2 — 2026-09-19T22:01:40.745Z

**Step:** Recorded setup: Scout #1 / Cyan standard move: destination 14 / 4 / 0, Preview move, Commit move

**Expected:** Scout #1 stands 2 inches from Amber Scout #4 (16, 4)

**Observed:** Actor chosen Scout #1 / Cyan; move {"preview":"pressed","hint":"Legal path / cost 10.54 / ","commit":"pressed","unit":"Scout / HP 2 / actions 13/14 AP","latest":"Latest event / move resolved.","details":["Scout spends 1 AP; 13 remaining.","Moved 9.49 inches; cost 10.54.","enter hazards resolved.","Hazard strip: 1 damage to cyan:unit:1:relay-scout."]}.


### M22-11 interaction 3 — 2026-09-19T22:01:52.734Z

**Step:** Scout #1: Movement destination 16 / 4 / 0 (the base of Amber Scout #4), then "Advanced and forced movement" mode "Flight"; read the Movement preview and the Commit button

**Expected:** The Flight preview refuses the occupied destination with a reason

**Observed:** Mode chosen Flight; preview at 16,4: {"preview":"FLIGHT PATH PREVIEWThe unit is engaged and this movement mode does not allow departure. Destination overlaps another model (amber:unit:2:amber-scout). Movement enters contact with amber:unit:1:amber-scout.","commit":["Commit Flight:disabled"],"modes":["Climb","Jump","Flight","Disengage"]}.


### M22-11 interaction 4 — 2026-09-19T22:02:02.267Z

**Step:** Control: change the Movement destination to free ground 14 / 6 / 0 with mode "Flight"; read the preview

**Expected:** The Flight preview to free ground is legal

**Observed:** Preview at 14,6: {"preview":"FLIGHT PATH PREVIEWThe unit is engaged and this movement mode does not allow departure.","commit":["Commit Flight:disabled"],"modes":["Climb","Jump","Flight","Disengage"]}.


### M22-11 interaction 5 — 2026-09-19T22:02:26.572Z

**Step:** Disclosed: at 14,4 Scout #1 is engaged, which confounds the Flight preview. Standard move Scout #1 back to 11 / 4 / 0 (5 inches from the Amber scouts)

**Expected:** Scout #1 is no longer engaged

**Observed:** Move to 11,4: {"preview":"pressed","hint":"Legal path / cost 3.00 / ","commit":"pressed","unit":"Scout / HP 2 / actions 12/14 AP","latest":"Latest event / move resolved.","details":["Scout spends 1 AP; 12 remaining.","Moved 3.00 inches; cost 3.00."]}.


### M22-11 interaction 6 — 2026-09-19T22:02:38.479Z

**Step:** Scout #1 at 11,4: Movement destination 16 / 4 / 0 (Amber Scout #4's base), mode "Flight"; read the preview and Commit Flight

**Expected:** The Flight preview refuses the occupied destination with a reason

**Observed:** Mode chosen Flight; preview to 16,4: {"mode":"Flight","preview":"FLIGHT PATH PREVIEWDestination overlaps another model (amber:unit:2:amber-scout). Movement enters contact with amber:unit:2:amber-scout, amber:unit:1:amber-scout.","commit":["Commit Flight:disabled"]}.


### M22-11 interaction 7 — 2026-09-19T22:02:46.916Z

**Step:** Control: destination 13 / 6 / 0 (free ground), mode "Flight"; read the preview

**Expected:** The Flight preview to free ground is legal (landing valid)

**Observed:** Preview to 13,6: {"mode":"Flight","preview":"FLIGHT PATH PREVIEW(11.0, 4.0, 0.0) → (13.0, 6.0, 0.0) · 2.83″ · 3 AP · landing valid","commit":["Commit Flight:enabled"]}.


### M22-11 interaction 8 — 2026-09-19T22:03:17.621Z

**Step:** Reload the Summed roll-over reference battle with "Configure both teams for automation" ticked

**Expected:** An automated reference battle is live

**Observed:** Automation box true; load pressed; {"brand":"LIVE BATTLE","header":"BATTLE / ROUND 1","live":["Cyan","playing"]}.


### M22-11 interaction 9 — 2026-09-19T22:03:28.196Z

**Step:** Simulation batches > Create a batch: name "QA Retest D11", seeds "11, 12, 13, 14", workers 1, delay 0, time limit 120; "Save new batch"

**Expected:** The batch is saved with 4 ready runs

**Observed:** Fields ["Batch name:true","Batch seeds:true","Batch workers:true","Batch delay:true","Batch time limit:true"]; save pressed: "Batch saved. Start it when ready."; selected 4766454d-fb3f-4460-ab03-f27efb26ee19; {"summary":"4 runs · 1 workers · 4 ready","runs":["Seed 11 · ready · 0 actions","Seed 12 · ready · 0 actions","Seed 13 · ready · 0 actions","Seed 14 · ready · 0 actions"]}.


### M22-11 interaction 10 — 2026-09-19T22:03:44.717Z

**Step:** Press "Start / resume batch" and wait (up to 7 minutes) until the queue finishes; read every run's status and message

**Expected:** No run fails with "The model base overlaps blocked geometry" (the D11 failure of seed 13 at 7abdfb7)

**Observed:** Start pressed; runner {"trail":["Running 4 unfinished runs with up to 1 workers.","Queue finished. Review each outcome below."],"final":"Queue finished. Review each outcome below."}. Run list {"summary":"4 runs · 1 workers · 1 finished, 3 stalled","runs":["Seed 11 · stalled · 51 actions","Seed 12 · stalled · 77 actions","Seed 13 · finished · 146 actions","Seed 14 · stalled · 71 actions"]}. Stored runs {"batch":{"id":"4766454d-fb3f-4460-ab03-f27efb26ee19","seeds":[11,12,13,14]},"runs":[{"seed":11,"status":"stalled","message":"No legal candidate is available within this policy and destination search. No victory awarded.","steps":52},{"seed":12,"status":"stalled","message":"No legal candidate is available within this policy and destination search. No victory awarded.","steps":78},{"seed":13,"status":"finished","message":"No higher-priority useful legal action remains; end the activation. Authored priority 0.","steps":147},{"seed":14,"status":"stalled","message":"No legal candidate is available within this policy and destination search. No victory awarded.","steps":72}]}.
