if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const sig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); const k = localStorage.getItem('nexus.battle.editor-backup.v1'); const kb = k ? JSON.parse(k) : null; return { draft: b ? b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length : null, backup: kb ? kb.name + ' ' + kb.width + 'x' + kb.depth : null, brand: document.querySelector('header small')?.textContent ?? null }; });
const rename = async (name) => { await h.ensurePanel('Board panel'); await P.waitForTimeout(400); const f = P.locator('aside[id^="workspace-panel-"] [aria-label="Board name"]'); if ((await f.count()) !== 1 || !(await f.isVisible())) return 'field count ' + (await f.count()); await setValue(f, name); await P.waitForTimeout(600); return 'renamed'; };
L.startMission('M24-04A');
await L.step('Recorded setup: press "Back to board editor" so the editor rail is enabled again', 'The board editor is active', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.leftFirst = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, railEnabled: !document.querySelector('button[aria-label="Toggle Board panel"]')?.disabled }));
});
L.observe(`Left the active setup: ${JSON.stringify(out.leftFirst)}.`);
await L.step('Recorded setup: rename the editor board "QA D16 user board" and press "Save board" so it can be recovered', 'A distinctive user board, also stored as the named save', async () => {
  out.rename = await rename('QA D16 user board');
  await h.ensurePanelClosed('Board panel'); await P.waitForTimeout(300);
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(800);
  out.R = await sig(); out.named = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null')?.name ?? null);
});
L.observe(`Rename ${out.rename}; board ${JSON.stringify(out.R)}; named save "${out.named}".`);
if (!/QA D16 user board/.test(out.R.draft || '')) return { stop: 'R not set', out };
await L.step('Load the Summed roll-over reference battle, then press "Back to board editor"', 'The user board is restored when leaving the battle (the D10 path)', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
  out.load = await loadRef('Summed roll-over'); out.inBattle = await sig();
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1100); }
  out.afterLeave1 = await sig();
});
L.observe(`Load ${out.load?.load}; during battle ${JSON.stringify(out.inBattle)}; after leaving ${JSON.stringify(out.afterLeave1)}.`);
await L.step('Press "Resume current setup" (which resumes the reference battle\'s setup), read the editor draft and backup, then press "Back to board editor" and read them again', 'The editor still holds the user board, or a backup exists to restore it', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const r = await visibleButton(/^Resume current setup$/); out.resumeVisible = !!r;
  if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.inSetup = await sig();
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1100); }
  out.afterLeave2 = await sig();
});
L.observe(`Resume visible ${out.resumeVisible}; during the resumed setup ${JSON.stringify(out.inSetup)}; after "Back to board editor" ${JSON.stringify(out.afterLeave2)}.`);
await L.step('Recovery: Board panel > "Board files" > "Load browser save" to bring the user board back', 'The named save restores the user board', async () => {
  await h.ensurePanel('Board panel'); await P.waitForTimeout(500); await openSummaryIn(bp(), 'Board files');
  out.restore = await press(bp().locator('button', { hasText: /^Load browser save$/ })); await P.waitForTimeout(900);
  out.restored = await sig(); await h.ensurePanelClosed('Board panel');
});
L.observe(`Load browser save ${out.restore}: ${JSON.stringify(out.restored)}.`);
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
await L.step('Control: begin a setup from the editor board (Team Alpha + Team Bravo, name "QA D16 control"), leave with "Back to board editor", "Resume current setup", then leave again; read the editor board each time', 'A setup begun from the editor board leaves the editor board unchanged', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA D16 control');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1000);
  out.controlSetup = await sig();
  let back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1100); }
  out.controlLeft = await sig();
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1200); }
  out.controlResumed = await sig();
  back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1100); }
  out.controlAfter = await sig();
});
L.observe(`Control: in setup ${JSON.stringify(out.controlSetup)}; after leaving ${JSON.stringify(out.controlLeft)}; after resume ${JSON.stringify(out.controlResumed)}; after leaving again ${JSON.stringify(out.controlAfter)}.`);
out.errors = L.active.errors;
return out;
