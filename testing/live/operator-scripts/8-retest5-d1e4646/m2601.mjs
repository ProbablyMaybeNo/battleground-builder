if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const sig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); const k = localStorage.getItem('nexus.battle.editor-backup.v1'); const kb = k ? JSON.parse(k) : null; return { draft: b ? `${b.name} ${b.width}x${b.depth} s${b.structures.length}` : null, backup: kb ? `${kb.name} ${kb.width}x${kb.depth}` : null, brand: document.querySelector('header small')?.textContent ?? null, notice: document.querySelector('.status-notice')?.textContent ?? null }; });
const rename = async (name) => { await h.ensurePanel('Board panel'); await P.waitForTimeout(400); const f = P.locator('aside[id^="workspace-panel-"] [aria-label="Board name"]'); if ((await f.count()) !== 1 || !(await f.isVisible())) return 'field count ' + (await f.count()); await setValue(f, name); await P.waitForTimeout(500); await h.ensurePanelClosed('Board panel'); await P.waitForTimeout(250); return 'renamed'; };
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
L.startMission('M26-01');
await L.step('Open the app in the fresh profile, add test content from the Library, rename the board "QA D16 R5" and press "Save board"', 'A distinctive user board with no backup pending', async () => {
  await P.goto('http://127.0.0.1:5231/'); await P.waitForTimeout(2500);
  await h.ensurePanel('Library panel'); await P.waitForTimeout(700); await openSummaryIn(bp(), 'Test content');
  out.add = await press(bp().locator('button', { hasText: /^Add test content$/ })); await P.waitForTimeout(1600);
  await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(300);
  out.rename = await rename('QA D16 R5');
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(800);
  out.R = await sig();
});
L.observe(`Add test content ${out.add}; rename ${out.rename}; R = ${JSON.stringify(out.R)}.`);
if (!/QA D16 R5 36x36/.test(out.R.draft || '') || out.R.backup) return { stop: 'precondition', out };
await L.step('Load the Summed roll-over reference battle and press "Back to board editor" (the D10 path)', 'The user board comes back and the backup is cleared', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  out.load = await loadRef('Summed roll-over'); out.inBattle = await sig();
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.afterBattle = await sig();
});
L.observe(`During the battle ${JSON.stringify(out.inBattle)}; after leaving ${JSON.stringify(out.afterBattle)}.`);
await L.step('Press "Resume current setup" (the reference battle\'s setup) and read the draft and backup', 'The setup board loads and the user board is protected', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); out.resumeVisible = !!r;
  if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.inSetup = await sig();
});
L.observe(`After Resume current setup: ${JSON.stringify(out.inSetup)}.`);
await L.step('Press "Back to board editor" and read the draft, the backup and the status bar', 'The editor holds the user board again', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1400); }
  out.afterSetup = await sig();
});
L.observe(`After leaving the resumed reference setup: ${JSON.stringify(out.afterSetup)}.`);
await L.step('Reload the page and read the draft again', 'The board is stable across a reload (no stale restore, no loss)', async () => {
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(3000);
  out.afterReload = await sig();
});
L.observe(`After a reload: ${JSON.stringify(out.afterReload)}.`);
await L.step('Control: begin a setup from the editor board ("QA D16 R5 control"), leave, resume and leave again', 'A setup begun from the editor board leaves the editor board unchanged', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA D16 R5 control');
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
