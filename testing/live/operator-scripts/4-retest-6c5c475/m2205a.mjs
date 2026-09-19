if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
L.startMission('M22-05');
await L.step('Recorded setup: press "Back to board editor" to leave the reference battle', 'The board editor is shown', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1200); }
  out.after = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { brand: document.querySelector('header small')?.textContent, board: b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length, water: b.structures.filter(s => s.type === 'water').map(s => s.name + '@' + s.x + ',' + s.y) }; });
});
L.observe(`After leaving: ${JSON.stringify(out.after)}.`);
await L.step('Recorded setup: open the Structures panel', 'The Structures panel opens', async () => { await h.ensurePanel('Structures panel'); await P.waitForTimeout(700); });
out.panel = await P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return a ? { label: a.getAttribute('aria-label'), tabs: [...a.querySelectorAll('[role="tab"], nav button')].map(b => b.textContent.trim() + ':' + (b.getAttribute('aria-selected') ?? b.getAttribute('aria-pressed'))), rows: [...a.querySelectorAll('button')].map(b => b.textContent.trim()).filter(t => /Rivers|Water/i.test(t)).slice(0, 5) } : null; });
L.observe(`Structures panel: ${JSON.stringify(out.panel)}.`);
return out;
