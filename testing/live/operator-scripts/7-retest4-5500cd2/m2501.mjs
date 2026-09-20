if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const sig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); const k = localStorage.getItem('nexus.battle.editor-backup.v1'); const kb = k ? JSON.parse(k) : null; return { draft: b ? `${b.name} ${b.width}x${b.depth} s${b.structures.length}` : null, backup: kb ? `${kb.name} ${kb.width}x${kb.depth}` : null, brand: document.querySelector('header small')?.textContent ?? null, notice: document.querySelector('.status-notice')?.textContent ?? null }; });
const rename = async (name) => { await h.ensurePanel('Board panel'); await P.waitForTimeout(400); const f = P.locator('aside[id^="workspace-panel-"] [aria-label="Board name"]'); if ((await f.count()) !== 1 || !(await f.isVisible())) return 'field count ' + (await f.count()); await setValue(f, name); await P.waitForTimeout(500); await h.ensurePanelClosed('Board panel'); await P.waitForTimeout(250); return 'renamed'; };
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
L.startMission('M25-01');
await L.step('Open the app in the fresh profile, then add test content from the Library (teams for the control)', 'The app loads and the library has the example teams', async () => {
  await P.goto('http://127.0.0.1:5231/'); await P.waitForTimeout(2500);
  await h.ensurePanel('Library panel'); await P.waitForTimeout(700); await openSummaryIn(bp(), 'Test content');
  out.add = await press(bp().locator('button', { hasText: /^Add test content$/ })); await P.waitForTimeout(1600);
  await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(300);
  out.start = await sig();
});
L.observe(`Loaded; Add test content ${out.add}; state ${JSON.stringify(out.start)}.`);
await L.step('R2 step 1: rename the editor board "QA R2 B1" and press "Save board"; confirm no backup is pending', 'B1 is the editor board, backup key absent', async () => {
  out.rename1 = await rename('QA R2 B1');
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(800);
  out.B1 = await sig();
});
L.observe(`B1: ${JSON.stringify(out.B1)}.`);
if (out.B1.backup) return { stop: 'backup pending at start', out };
await L.step('R2 step 2: load the Summed roll-over reference battle and press "Back to board editor"', 'The board comes back and the backup is cleared (the D10 path)', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  out.load1 = await loadRef('Summed roll-over'); out.inBattle1 = await sig();
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.afterBattle1 = await sig();
});
L.observe(`During the battle ${JSON.stringify(out.inBattle1)}; after leaving ${JSON.stringify(out.afterBattle1)}.`);
await L.step('R2 step 3: press "Resume current setup" (the reference battle\'s setup) and read the draft and backup', 'The user board is backed up while the setup is active (D16 protection)', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); out.resumeVisible = !!r;
  if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.inSetup = await sig();
});
L.observe(`After Resume current setup: ${JSON.stringify(out.inSetup)}.`);
await L.step('R2 step 4: press "Back to board editor" to leave that setup, and read the draft and backup', 'Leaving the setup leaves no backup that could overwrite later work', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.afterSetup = await sig();
});
L.observe(`After leaving the resumed setup: ${JSON.stringify(out.afterSetup)}.`);
await L.step('R2 step 5: rename the board on screen "QA R2 B2" (newer editor work)', 'The draft is B2', async () => { out.rename2 = await rename('QA R2 B2'); out.B2 = await sig(); });
L.observe(`B2: ${JSON.stringify(out.B2)}.`);
await L.step('R2 step 6: load the Summed roll-over reference battle again and press "Back to board editor"; read the draft', 'The newer board B2 survives the battle round trip', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  out.load2 = await loadRef('Summed roll-over'); out.inBattle2 = await sig();
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.afterBattle2 = await sig();
});
L.observe(`During the second battle ${JSON.stringify(out.inBattle2)}; after leaving ${JSON.stringify(out.afterBattle2)}.`);
await L.step('Control: begin a setup from the editor board ("QA R2 control"), leave, resume, and leave again, reading the draft and backup each time', 'A setup begun from the editor board leaves the editor board untouched', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA R2 control');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1100);
  out.cSetup = await sig();
  let back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1200); }
  out.cLeft = await sig();
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1200); }
  out.cResumed = await sig();
  back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1200); }
  out.cAfter = await sig();
});
L.observe(`Control: in setup ${JSON.stringify(out.cSetup)}; after leaving ${JSON.stringify(out.cLeft)}; after resume ${JSON.stringify(out.cResumed)}; after leaving again ${JSON.stringify(out.cAfter)}.`);
out.errors = L.active.errors;
return out;
