# Round-2 retest interactions — D4 (run 2026-09-20T01-47-13-552Z, commit 0895d33)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M24-02 — D4 retest: pause cue when leaving setup — **PASSED**

**Outcome:** D4 FIXED again on 0895d33, this time without reintroducing R1: leaving a battle setup shows "Battle paused. Resume to continue deployment." in the status bar, and Resume current setup restores the setup exactly. M24-03 confirms editor notices still work in the same build. Carried forward: setup "QA D3 A" active at 8/8.


**Check 1 — PASSED:** After "Back to board editor" from a setup, a visible cue says the setup is paused and can be resumed

With the setup deployed 8/8, pressing "Back to board editor" showed "Battle paused. Resume to continue deployment." in the status bar (and in its title attribute), and the phrase appears in the page text (interaction 1). Reopening the Battle panel still showed that cue alongside the "Resume current setup" button (interaction 2). On 2a7714a this cue was absent — the status bar kept a stale editor notice. Fix: BattleExit now calls useEditor.notify(...) with the pause text when leaving an active setup, so the message travels through the editor notice channel that R1 restored.


**Check 2 — PASSED:** "Resume current setup" restores the setup exactly

"Resume current setup" returned "BATTLE SETUP", "Deploy · 8/8", status "Deployment resumed.", and a roster identical entry-for-entry to the one before leaving (all 8 units at 22.5–28.5 × 19.5 / 21.5).


### M24-02 interaction 1 — 2026-09-20T01:55:26.441Z

**Step:** Press "Back to board editor" while the setup is in progress (8/8 deployed) and read the status bar and the page text

**Expected:** A visible cue says the setup is paused and can be resumed

**Observed:** Before leaving: {"nav":["Deploy · 8/8","Rules & play"],"roster":["Alpha Leader · Placed · 22.5, 19.5″","Alpha Trooper · Placed · 24.5, 19.5″"]}. After "Back to board editor": brand "BOARD EDITOR", status bar "Battle paused. Resume to continue deployment." (title "Battle paused. Resume to continue deployment."), "Battle paused" anywhere in the page true.


### M24-02 interaction 2 — 2026-09-20T01:55:30.048Z

**Step:** Open the Battle panel and press "Resume current setup"

**Expected:** The setup returns exactly as it was left

**Observed:** Reopened panel: Resume current setup present true; status "Battle paused. Resume to continue deployment.". After Resume: brand "BATTLE SETUP", nav ["Deploy · 8/8","Rules & play"], status "Deployment resumed."; roster identical to before leaving: true.
