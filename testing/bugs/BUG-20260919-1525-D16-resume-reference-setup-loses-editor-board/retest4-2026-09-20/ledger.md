# Round-4 retest interactions — D16 (run 2026-09-20T09-53-25-882Z, commit 5500cd2)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M25-02 — D16 guard: resuming a reference-battle setup and the editor board — **FAILED**

**Outcome:** D16 REGRESSED by the R2 fix. BattleExit now calls clearEditorBackup() when leaving a setup, which removes the stale-overwrite risk (R2 is fixed, M25-01) but also discards the protection: leaving a resumed reference setup leaves that battle's board in the editor AND deletes the backup, so the user board is unrecoverable unless it was saved by name — a reload no longer restores it. The fix that satisfies both: on leaving a setup, RESTORE the backup into the editor (as combat.leave() does for battles) and then clear it. Carried forward: editor board is the 18x18 "Summed roll-over"; the named save holds "QA D16 R4".


**Check 1 — FAILED:** After "Resume current setup" on a reference-battle setup and "Back to board editor", the editor still holds the user board, or a backup exists to restore it

🔴 D16 HAS REGRESSED on 5500cd2. User board R = "QA D16 R4" (36 × 36, 14 structures), no backup pending. Loading the Summed roll-over reference battle and leaving restored R correctly (the D10 path). "Resume current setup" then loaded "Summed roll-over 18x18" into the editor and backed R up ("QA D16 R4 36x36") — the protection is active while the setup runs, as the builder states. But "Back to board editor" CLEARED the backup without restoring the board: the draft stayed "Summed roll-over 18x18 s1" and the backup key is absent (interaction 3). A page reload no longer recovers it either — the draft was still the 18 × 18 board afterwards, with the status bar back to "Workspace ready…" (interaction 4). On 0895d33 the backup survived the exit and the next load restored R exactly. R is now only in the named save, because this mission saved it by name first; an unsaved board would be gone.


**Check 2 — PASSED:** Control: the same cycle on a setup begun from the editor board leaves the editor board unchanged

Control: a setup begun from the editor board left the draft untouched ("Summed roll-over 18x18 s1" throughout begin, leave, resume and leave). The backup written by the resume was cleared on exit, and since the setup carries the same board nothing is lost on this path.


### M25-02 interaction 1 — 2026-09-20T09:56:31.675Z

**Step:** Recorded setup: restore a 36 × 36 user board via Board files > "Load browser save", rename it "QA D16 R4" and press "Save board"

**Expected:** A distinctive user board R with no backup pending

**Observed:** Load browser save pressed; rename renamed; R = {"draft":"QA D16 R4 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Board saved in this browser. Export JSON for a portable copy."}.


### M25-02 interaction 2 — 2026-09-20T09:56:47.760Z

**Step:** Load the Summed roll-over reference battle, press "Back to board editor", then press "Resume current setup" and read the draft and backup

**Expected:** While the resumed setup is active the user board is protected by the backup

**Observed:** After the battle round trip {"draft":"QA D16 R4 36x36 s14","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Original editor board restored."}; during the resumed reference setup {"draft":"Summed roll-over 18x18 s1","backup":"QA D16 R4 36x36","brand":"BATTLE SETUP","notice":"Deployment resumed."}.


### M25-02 interaction 3 — 2026-09-20T09:57:05.786Z

**Step:** Press "Back to board editor" to leave the resumed setup, and read the draft, the backup and the status bar

**Expected:** The editor holds the user board again, or a backup of it exists to restore it

**Observed:** After leaving the resumed reference setup: {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


### M25-02 interaction 4 — 2026-09-20T09:57:09.392Z

**Step:** Reload the page and read the draft (the restore-on-load path that recovered the board on 0895d33)

**Expected:** Records whether the user board comes back on the next load

**Observed:** After a reload: {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Workspace ready. Open Board to start a blank sector."}.


### M25-02 interaction 5 — 2026-09-20T09:57:13.845Z

**Step:** Control: begin a setup from the editor board ("QA D16 R4 control"), leave, resume and leave again

**Expected:** A setup begun from the editor board leaves the editor board unchanged

**Observed:** Control: in setup {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BATTLE SETUP","notice":"Deployment ready. Select a unit to place."}; after leaving {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}; after resume {"draft":"Summed roll-over 18x18 s1","backup":"Summed roll-over 18x18","brand":"BATTLE SETUP","notice":"Deployment resumed."}; after leaving again {"draft":"Summed roll-over 18x18 s1","backup":null,"brand":"BOARD EDITOR","notice":"Battle paused. Resume to continue deployment."}.


**Diagnostics:**

- 2026-09-20T09:57:09.614Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.
