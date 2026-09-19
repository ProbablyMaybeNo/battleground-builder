# Retest interactions — D10 (run 2026-09-19T21-18-02-338Z, commit 6c5c475)

Verbatim from the sealed retest ledger `report.json`. Times are UTC as recorded.


## M22-10 — D10 retest: mid-battle reload and editor board — **PASSED**

**Outcome:** D10 FIXED (the campaign's only HIGH defect). A mid-battle reload now restores the pre-battle editor board and clears the backup, edits made after the reload survive later battle round trips, and the normal enter/leave path is still exact. Note: this retest covers the reload path; the separate "Resume current setup of a reference setup replaces the editor board without a backup" path recorded in M22-09 is not covered by D10 and still loses board edits. The reload reset the camera to ISO. Carried forward: editor board "QA Retest D10 after-reload edit" (36 × 36).


**Check 1 — PASSED:** Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored

Interaction 4: with the Summed roll-over reference battle live (editor draft = "Summed roll-over" 18 × 18, backup = "QA Retest D10 edited" 36 × 36), a page reload opened BOARD EDITOR showing "QA Retest D10 edited" (36 × 36, 14 structures, 6 elements, 5 markers) — key-for-key identical to the pre-battle board — and the backup key was cleared (screenshot M22-10-0004-after.png, header "QA Retest D10 edited"). At 7abdfb7 the reload left the 18 × 18 battle board in the editor with the real board only in the backup.


**Check 2 — PASSED:** After that, edit the board and do a battle round trip: the edit survives

Interaction 5: after that reload, renaming the board "QA Retest D10 after-reload edit", loading the reference battle and pressing "Back to board editor" returned exactly the after-reload edit (identical JSON), backup cleared. At 7abdfb7 the equivalent edit was silently replaced by a stale backup.


**Check 3 — PASSED:** Without a reload, entering and leaving a battle restores R exactly, and an edit survives a round trip

Interactions 2–3 (no reload): loading the reference battle and leaving restored R ("QA Retest D10 reference") key-for-key with the backup removed; then the rename "QA Retest D10 edited" survived a further battle round trip exactly.


### M22-10 interaction 1 — 2026-09-19T21:59:26.825Z

**Step:** Recorded setup: in the Board panel rename the editor board "QA Retest D10 reference" and record it as R

**Expected:** A distinctive editor board R, with no editor backup pending

**Observed:** Rename renamed. R = {"draft":{"name":"QA Retest D10 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 reference"}.


### M22-10 interaction 2 — 2026-09-19T21:59:32.090Z

**Step:** Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"

**Expected:** Leaving restores R exactly and removes the backup

**Observed:** Load pressed (LIVE BATTLE); during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA Retest D10 reference","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA Retest D10 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 reference"}; identical to R: true.


### M22-10 interaction 3 — 2026-09-19T21:59:43.840Z

**Step:** Check 3b: rename the board "QA Retest D10 edited"; load the reference battle; press "Back to board editor"

**Expected:** The edit survives the round trip

**Observed:** Rename renamed: {"draft":{"name":"QA Retest D10 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 edited"}. Round trip: leave pressed: {"draft":{"name":"QA Retest D10 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 edited"}; edit survived: true.


### M22-10 interaction 4 — 2026-09-19T21:59:59.646Z

**Step:** Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key

**Expected:** After the reload the editor shows the pre-battle board ("QA Retest D10 edited"), or a prompt explaining it can be restored

**Observed:** Load pressed; during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA Retest D10 edited","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. After reload: {"draft":{"name":"QA Retest D10 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 edited"}; identical to the pre-battle board: true; prompts []; status bar "No active battle.".


### M22-10 interaction 5 — 2026-09-19T22:00:12.498Z

**Step:** Check 2: after the reload, rename the board "QA Retest D10 after-reload edit"; load the reference battle; press "Back to board editor"

**Expected:** The after-reload edit survives the round trip (not replaced by a stale backup)

**Observed:** Rename renamed: {"draft":{"name":"QA Retest D10 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 after-reload edit"}. Load pressed; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA Retest D10 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA Retest D10 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":"QA Retest D10 after-reload edit"}; edit survived: true.


**Diagnostics:**

- 2026-09-19T22:00:08.258Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation seen throughout the campaign, not an application error. No page errors or network failures.
