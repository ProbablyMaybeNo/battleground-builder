# Round-2 retest interactions — D10 (run 2026-09-20T01-47-13-552Z, commit 0895d33)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M24-05 — D10 guard: mid-battle reload and editor board — **PASSED**

**Outcome:** D10 guard PASSED on 0895d33: the mid-battle reload still restores the pre-battle editor board and clears the backup, edits made after a reload still survive, and the normal enter/leave path is still exact. The combat.ts changes for D3 (runtime cleared on leave) and D16 (protectEditorBoard) did not regress D10. Carried forward: editor board "QA D10 guard after-reload edit", no backup pending.


**Check 1 — PASSED:** Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored

With the Summed roll-over reference battle live (draft = the 18 × 18 battle board, backup = "QA D10 guard edited"), a page reload opened the board editor showing "QA D10 guard edited" (36 × 36, 14 structures, 6 elements, 5 markers) — identical to the pre-battle board — with the backup cleared and the status bar reading "Board loaded" (interaction 5). No prompt was needed.


**Check 2 — PASSED:** After that, edit the board and do a battle round trip: the edit survives

After that reload, renaming the board "QA D10 guard after-reload edit", loading the reference battle and pressing "Back to board editor" returned exactly that edit (identical JSON), backup cleared (interaction 6).


**Check 3 — PASSED:** Without a reload, entering and leaving a battle restores R exactly

Normal path (no reload): loading the reference battle and leaving restored R = "QA D10 guard reference" key-for-key with the backup removed (interaction 3), and the later rename "QA D10 guard edited" survived a further battle round trip exactly (interaction 4).


### M24-05 interaction 1 — 2026-09-20T02:03:58.471Z

**Step:** Recorded setup: leave any active setup and reload the page so a pending backup is restored and cleared

**Expected:** A clean editor state

**Observed:** Clean state: {"draft":{"name":"QA D16 clean R","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.


### M24-05 interaction 2 — 2026-09-20T02:04:02.934Z

**Step:** Recorded setup: in the Board panel rename the editor board "QA D10 guard reference" and record it as R

**Expected:** A distinctive editor board R, with no editor backup pending

**Observed:** Rename renamed. R = {"draft":{"name":"QA D10 guard reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.


### M24-05 interaction 3 — 2026-09-20T02:04:08.223Z

**Step:** Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"

**Expected:** Leaving restores R exactly and removes the backup

**Observed:** Load pressed (LIVE BATTLE); during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 guard reference","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 guard reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to R: true.


### M24-05 interaction 4 — 2026-09-20T02:04:21.466Z

**Step:** Check 3b: rename the board "QA D10 guard edited"; load the reference battle; press "Back to board editor"

**Expected:** The edit survives the round trip

**Observed:** Rename renamed: {"draft":{"name":"QA D10 guard edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Round trip: leave pressed: {"draft":{"name":"QA D10 guard edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.


### M24-05 interaction 5 — 2026-09-20T02:04:38.802Z

**Step:** Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key

**Expected:** After the reload the editor shows the pre-battle board ("QA D10 guard edited"), or a prompt explaining it can be restored

**Observed:** Load pressed; during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 guard edited","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. After reload: {"draft":{"name":"QA D10 guard edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to the pre-battle board: true; prompts []; status bar "Board loaded".


### M24-05 interaction 6 — 2026-09-20T02:04:53.166Z

**Step:** Check 2: after the reload, rename the board "QA D10 guard after-reload edit"; load the reference battle; press "Back to board editor"

**Expected:** The after-reload edit survives the round trip (not replaced by a stale backup)

**Observed:** Rename renamed: {"draft":{"name":"QA D10 guard after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Load pressed; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 guard after-reload edit","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 guard after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.


**Diagnostics:**

- 2026-09-20T02:03:58.680Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.

- 2026-09-20T02:04:48.912Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** Two warnings, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the two page reloads — the known library deprecation, not application errors.
