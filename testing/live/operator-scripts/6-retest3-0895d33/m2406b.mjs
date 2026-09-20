if (!L.active || L.active.id !== 'M24-06') return { aborted: 'M24-06 not active' };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const sig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); const k = localStorage.getItem('nexus.battle.editor-backup.v1'); const kb = k ? JSON.parse(k) : null; return { draft: b ? `${b.name} ${b.width}x${b.depth}` : null, backup: kb ? `${kb.name} ${kb.width}x${kb.depth}` : null, brand: document.querySelector('header small')?.textContent ?? null }; });
const rename = async (name) => { await h.ensurePanel('Board panel'); await P.waitForTimeout(400); const f = P.locator('aside[id^="workspace-panel-"] [aria-label="Board name"]'); if ((await f.count()) !== 1 || !(await f.isVisible())) return 'field count ' + (await f.count()); await setValue(f, name); await P.waitForTimeout(500); await h.ensurePanelClosed('Board panel'); await P.waitForTimeout(250); return 'renamed'; };
await L.step('Press "Resume current setup" for the paused "QA D16 probe setup" (this is the path that calls protectEditorBoard), then read the draft and backup', 'Resuming backs up the current editor board', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); out.resumeVisible = !!r;
  if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.resumed = await sig();
});
L.observe(`Resume current setup (visible ${out.resumeVisible}): ${JSON.stringify(out.resumed)}.`);
await L.step('Press "Back to board editor" to leave that setup, and read the draft and backup', 'Leaving the setup should not leave a stale backup behind', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1200); }
  out.afterLeave = await sig();
});
L.observe(`After leaving the resumed setup: ${JSON.stringify(out.afterLeave)}.`);
await L.step('Rename the editor board "QA D16 probe B2" (newer editor work after the setup)', 'The editor board is B2', async () => { out.rename2 = await rename('QA D16 probe B2'); out.B2 = await sig(); });
L.observe(`B2: ${JSON.stringify(out.B2)} (rename ${out.rename2}).`);
await L.step('Load the Summed roll-over reference battle and press "Back to board editor"; read the draft', 'The newer board B2 survives the battle round trip', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  out.load = await loadRef('Summed roll-over');
  out.inBattle = await sig();
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.afterBattle = await sig();
});
L.observe(`Load ${out.load?.load}; during the battle ${JSON.stringify(out.inBattle)}; after leaving ${JSON.stringify(out.afterBattle)}.`);
out.errors = L.active.errors;
return out;
