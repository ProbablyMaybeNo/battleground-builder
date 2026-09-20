# Round-4 retest interactions — D10 (run 2026-09-20T09-53-25-882Z, commit 5500cd2)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M25-03 — D10 guard: mid-battle reload and editor board — **PASSED**

**Outcome:** D10 guard PASSED on 5500cd2: combat.leave() still restores the pre-battle board and clears the backup, the mid-battle reload path still restores, and after-reload edits still survive. The new clearEditorBackup() call sits on the setup branch of BattleExit and does not affect the battle path.


**Check 1 — PASSED:** Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored

With the Summed roll-over reference battle live (draft = the 18 × 18 board, backup = "QA D10 g4 edited"), a page reload opened the editor showing "QA D10 g4 edited" (36 × 36, 14 structures, 6 elements, 5 markers) — identical to the pre-battle board — backup cleared, status "Board loaded" (interaction 5).


**Check 2 — PASSED:** After that, edit the board and do a battle round trip: the edit survives

After that reload, renaming the board "QA D10 g4 after-reload edit", loading the reference battle and leaving returned exactly that edit (interaction 6).


**Check 3 — PASSED:** Without a reload, entering and leaving a battle restores R exactly

Normal path: loading the reference battle and leaving restored R = "QA D10 g4 reference" key-for-key (interaction 3), and the later rename "QA D10 g4 edited" survived a further round trip (interaction 4). Disclosed: interaction 1 first recovered a 36 × 36 board with Board files > "Load browser save", because the D16 regression recorded in M25-02 had left the 18 × 18 reference board in the editor.


### M25-03 interaction 1 — 2026-09-20T09:58:48.741Z

**Step:** Recorded setup: leave any active setup and reload the page so a pending backup is restored and cleared

**Expected:** A clean editor state

**Observed:** Clean state: {"draft":{"name":"QA D16 R4","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.


### M25-03 interaction 2 — 2026-09-20T09:58:53.190Z

**Step:** Recorded setup: in the Board panel rename the editor board "QA D10 g4 reference" and record it as R

**Expected:** A distinctive editor board R, with no editor backup pending

**Observed:** Rename renamed. R = {"draft":{"name":"QA D10 g4 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.


### M25-03 interaction 3 — 2026-09-20T09:58:58.448Z

**Step:** Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"

**Expected:** Leaving restores R exactly and removes the backup

**Observed:** Load pressed (LIVE BATTLE); during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g4 reference","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 g4 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to R: true.


### M25-03 interaction 4 — 2026-09-20T09:59:11.605Z

**Step:** Check 3b: rename the board "QA D10 g4 edited"; load the reference battle; press "Back to board editor"

**Expected:** The edit survives the round trip

**Observed:** Rename renamed: {"draft":{"name":"QA D10 g4 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Round trip: leave pressed: {"draft":{"name":"QA D10 g4 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.


### M25-03 interaction 5 — 2026-09-20T09:59:28.885Z

**Step:** Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key

**Expected:** After the reload the editor shows the pre-battle board ("QA D10 g4 edited"), or a prompt explaining it can be restored

**Observed:** Load pressed; during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g4 edited","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. After reload: {"draft":{"name":"QA D10 g4 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to the pre-battle board: true; prompts []; status bar "Board loaded".


### M25-03 interaction 6 — 2026-09-20T09:59:43.199Z

**Step:** Check 2: after the reload, rename the board "QA D10 g4 after-reload edit"; load the reference battle; press "Back to board editor"

**Expected:** The after-reload edit survives the round trip (not replaced by a stale backup)

**Observed:** Rename renamed: {"draft":{"name":"QA D10 g4 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Load pressed; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g4 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 g4 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.


**Diagnostics:**

- 2026-09-20T09:58:48.946Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.

- 2026-09-20T09:59:38.948Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** Warnings from three.js at the page reloads ("THREE.Clock: This module has been deprecated") — the known library deprecation, not application errors.
