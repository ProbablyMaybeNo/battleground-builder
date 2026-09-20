if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const sig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); const k = localStorage.getItem('nexus.battle.editor-backup.v1'); const kb = k ? JSON.parse(k) : null; return { draft: b ? `${b.name} ${b.width}x${b.depth} s${b.structures.length}` : null, backup: kb ? `${kb.name} ${kb.width}x${kb.depth}` : null, brand: document.querySelector('header small')?.textContent ?? null, named: JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null')?.name ?? null }; });
const rename = async (name) => { await h.ensurePanel('Board panel'); await P.waitForTimeout(400); const f = P.locator('aside[id^="workspace-panel-"] [aria-label="Board name"]'); if ((await f.count()) !== 1 || !(await f.isVisible())) return 'field count ' + (await f.count()); await setValue(f, name); await P.waitForTimeout(500); await h.ensurePanelClosed('Board panel'); await P.waitForTimeout(250); return 'renamed'; };
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
L.startMission('M24-06');
await L.step('Recorded setup: reload the page so any pending backup is restored and cleared, then read the draft and backup keys', 'A clean state with no editor backup pending', async () => {
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(3000);
  out.clean = await sig();
});
L.observe(`After the reload: ${JSON.stringify(out.clean)}.`);
if (out.clean.backup) return { stop: 'backup still pending after reload', out };
await L.step('Rename the editor board "QA D16 probe B0" and press "Save board"', 'B0 is the editor board and the named save', async () => {
  out.rename0 = await rename('QA D16 probe B0');
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(800);
  out.B0 = await sig();
});
L.observe(`B0: ${JSON.stringify(out.B0)} (rename ${out.rename0}).`);
await L.step('Open the Battle panel and press "Begin setup" with Team Alpha + Team Bravo (no deployment needed), then read the backup key', 'Starting a setup writes an editor backup', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA D16 probe setup');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1100);
  out.inSetup = await sig();
});
L.observe(`Begin setup ${out.begin}: ${JSON.stringify(out.inSetup)}.`);
await L.step('Press "Back to board editor" to leave the setup, and read the draft and backup keys', 'Leaving the setup should not leave a backup that can overwrite later work', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1200); }
  out.afterSetupLeave = await sig();
});
L.observe(`After leaving the setup: ${JSON.stringify(out.afterSetupLeave)}.`);
await L.step('Rename the editor board "QA D16 probe B1" (newer editor work)', 'The editor board is B1 while the backup still holds B0', async () => {
  out.rename1 = await rename('QA D16 probe B1');
  out.B1 = await sig();
});
L.observe(`B1: ${JSON.stringify(out.B1)} (rename ${out.rename1}).`);
await L.step('Load the Summed roll-over reference battle, then press "Back to board editor", and read the draft', 'The newer board B1 survives the battle round trip', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  out.load = await loadRef('Summed roll-over');
  out.inBattle = await sig();
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.afterBattle = await sig();
});
L.observe(`Load ${out.load?.load}; during the battle ${JSON.stringify(out.inBattle)}; after "Back to board editor" ${JSON.stringify(out.afterBattle)}.`);
out.errors = L.active.errors;
return out;
