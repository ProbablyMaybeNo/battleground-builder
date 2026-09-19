# Retest interactions — D14 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-14 — D14 retest: experiment export and import size — **PASSED**

**Outcome:** D14 FIXED. The reproducible experiment now exports as compact JSON (26.29 MB for 12 seeds) and imports successfully on a second local origin, and a batch export imports there too. Observations for Ross (not D14 criteria): (1) re-importing an archive that is already stored reports "Simulation storage failed; last committed checkpoint retained." rather than the duplicate-identity refusal PHASE3-QUICKSTART describes; (2) after importing an experiment archive the "Saved experiment" select stayed empty until the page was reloaded. Carried forward: second-origin tab closed; the main tab still holds the automated Summed roll-over battle and experiment "QA Retest D13".


**Check 1 — PASSED:** "Export reproducible experiment" for the 12-seed experiment downloads a file of at most 50 MB

"Export reproducible experiment" for "QA Retest D13" (12 seeds, both sides run, 3 completed pairs) downloaded 1789856302765-experiment-archive.json at 26,288,752 bytes = 26.29 MB, well under the 50 MB import limit (interaction 2). At 7abdfb7 the equivalent 12-seed export was 68.2 MB because it was pretty-printed while the limit was checked on compact JSON; runStorage.ts now returns JSON.stringify(result) for exportExperiment and JSON.stringify(archive) for exportBatch.


**Check 2 — PASSED:** Importing that file on a second local origin (`http://localhost:5231`) succeeds

On a second local origin (http://localhost:5231, IndexedDB empty at the start: 0 batches, 0 experiments), "Import simulation archive" with that 26.29 MB file reported "Archive imported. Choose the saved batch or reopen experiments." and stored the experiment plus its two batches (interaction 4; later listing shows experiment "QA Retest D13" and batches "QA Retest D13 · baseline" and "· variant", 12 seeds each). At 7abdfb7 the import was refused with "Archive exceeds 50 MB." and nothing was stored.


**Check 3 — PASSED:** A batch export imports on the second origin as well

"Export batch records" produced 1789856308157-simulation-4766454d-….json at 5.59 MB (schema nexus.simulation_archive v2, batch "QA Retest D11", interaction 3). Importing it on the second origin reported "Archive imported. Choose the saved batch or reopen experiments." (interaction 5) and the batch is stored there: the later listing shows batch 4766454d "QA Retest D11" with seeds [11,12,13,14] and the Saved batch select offers "QA Retest D11 · 4 runs" (interaction 7). Disclosed: the counts read immediately after interaction 5 still showed 2 batches because the write had not settled; the verification interaction re-read them.


### M22-14 interaction 1 — 2026-09-19T22:18:16.463Z

**Step:** Close the Battle replay and Experiment results dialogs

**Expected:** The Controlled experiments panel is reachable again

**Observed:** Closed replay closed via icon, results closed via icon; dialogs now [].


### M22-14 interaction 2 — 2026-09-19T22:18:21.150Z

**Step:** Press "Export reproducible experiment" for "QA Retest D13" (12 seeds, both sides run) and read the downloaded file size

**Expected:** The exported archive is at most 50 MB

**Observed:** Export pressed; new download(s) [{"f":"1789856302765-experiment-archive.json","mb":26.29,"bytes":26288752}]; status "Comparison loaded from saved records. Queue finished. Review each outcome below.".


### M22-14 interaction 3 — 2026-09-19T22:18:27.041Z

**Step:** Press "Export batch records" for the selected batch and read the downloaded file size

**Expected:** A batch export is produced for the second-origin import check

**Observed:** Export batch records pressed; new download(s) [{"f":"1789856308157-simulation-4766454d-fb3f-4460-ab03-f27efb26ee19.json","mb":5.59,"bytes":5587368}].


### M22-14 interaction 4 — 2026-09-19T22:18:58.068Z

**Step:** Open a tab on http://localhost:5231 (a separate local origin), open Battle panel > Simulation batches, and import the exported reproducible experiment (26.29 MB) with "Import simulation archive"

**Expected:** The archive imports successfully on the second origin

**Observed:** Second origin before import {"batches":0,"experiments":0}; experiment import {"input":1,"msg":"Archive imported. Choose the saved batch or reopen experiments."}; after {"batches":2,"experiments":1}; Saved experiment options ["Choose experiment"].


### M22-14 interaction 5 — 2026-09-19T22:19:10.982Z

**Step:** On the same second-origin tab, import the exported batch records file (5.59 MB)

**Expected:** The batch archive also imports successfully

**Observed:** Batch import {"input":1,"msg":"Archive imported. Choose the saved batch or reopen experiments."}; stored after {"batches":2,"experiments":1}; Saved batch options ["Choose a batch","QA Retest D13 · baseline · 12 runs","QA Retest D13 · variant · 12 runs"].


### M22-14 interaction 6 — 2026-09-19T22:19:13.609Z

**Step:** Close the second-origin tab

**Expected:** Only the main test tab remains

**Observed:** Second-origin tab closed; open pages 1.


### M22-14 interaction 7 — 2026-09-19T22:20:04.914Z

**Step:** Re-open the second-origin tab and re-import the batch records file, reading the stored batches before and after

**Expected:** Records whether the batch archive really lands on the second origin

**Observed:** Batch file header {"schema":"nexus.simulation_archive","version":"2","name":"QA Retest D11","id":"4766454d-fb3f-4460-ab03-f27efb26ee19"}. Second origin before: {"batches":[{"id":"4766454d-fb3f-4460-ab03-f27efb26ee19","name":"QA Retest D11","seeds":[11,12,13,14]},{"id":"98338e9d-bf18-4591-a429-59919bf094a6","name":"QA Retest D13 · baseline","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]},{"id":"ee10031d-2853-4996-b239-6d1d43a29fd5","name":"QA Retest D13 · variant","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]}],"runs":28}. Import message "Simulation storage failed; last committed checkpoint retained."; after: {"batches":[{"id":"4766454d-fb3f-4460-ab03-f27efb26ee19","name":"QA Retest D11","seeds":[11,12,13,14]},{"id":"98338e9d-bf18-4591-a429-59919bf094a6","name":"QA Retest D13 · baseline","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]},{"id":"ee10031d-2853-4996-b239-6d1d43a29fd5","name":"QA Retest D13 · variant","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]}],"runs":28}; Saved batch options ["Choose a batch","QA Retest D13 · variant · 12 runs","QA Retest D13 · baseline · 12 runs","QA Retest D11 · 4 runs"]. After a reload: {"batches":[{"id":"4766454d-fb3f-4460-ab03-f27efb26ee19","name":"QA Retest D11","seeds":[11,12,13,14]},{"id":"98338e9d-bf18-4591-a429-59919bf094a6","name":"QA Retest D13 · baseline","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]},{"id":"ee10031d-2853-4996-b239-6d1d43a29fd5","name":"QA Retest D13 · variant","seeds":[1,2,3,4,5,6,7,8,9,10,11,12]}],"runs":28}; batch options ["Choose a batch","QA Retest D13 · variant · 12 runs","QA Retest D13 · baseline · 12 runs","QA Retest D11 · 4 runs"]; experiment options ["Choose experiment","QA Retest D13"].


**Diagnostics:**

- 2026-09-19T22:18:58.372Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.

- 2026-09-19T22:20:05.210Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.

- 2026-09-19T22:20:12.687Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** Three "THREE.Clock: This module has been deprecated" warnings from three.js, logged when the second-origin tab loaded the app and when it was reloaded — the known library deprecation, not application errors. No page errors or failed requests.
