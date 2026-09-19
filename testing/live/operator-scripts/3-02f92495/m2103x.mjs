// M21-03 supplementary interaction: the move in interaction 2 was not exercised ("Position X" sits in the inspector's collapsed
// "Dimensions & appearance" section). Re-import the dense board, select Dense 055, open that section, move it by +1 with a long-task
// observer running, then restore the campaign board (re-import the restore point and Save board).
if (!L.active || L.active.id !== 'M21-03' || L.active.interactions.length !== 3) return { aborted: 'M21-03 not at interaction 3' };
const fs = await import('node:fs'); const path = await import('node:path');
const DENSE = path.join(L.directory, 'M21-03-dense-board.json');
const CAMPAIGN = path.join(L.directory, '1789784382249-untitled-sector.nexus.json');
if (!fs.existsSync(DENSE) || !fs.existsSync(CAMPAIGN)) return { aborted: 'files missing' };
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(300); return 'pressed'; };
const toggle = async (label, want) => { const b = P.locator(`button[aria-label="${label}"]`); if ((await b.count()) !== 1 || !(await b.isVisible())) return 'toggle unavailable'; const open = (await b.getAttribute('aria-expanded')) === 'true'; if (open !== want) { await L.click(b); await P.waitForTimeout(450); } return (await b.getAttribute('aria-expanded')) === 'true' ? 'open' : 'closed'; };
const openSum = async (scope, text) => { const loc = scope.locator('summary'); const k = await loc.count(); for (let i = 0; i < k; i++) { const s = loc.nth(i); if (((await s.textContent()) ?? '').trim() === text && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } } return false; };
const panel = () => P.locator('aside[id^="workspace-panel-"]');
const x55 = () => P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).structures.find(s => s.name === 'Dense 055')?.x ?? null);
const x = {};
await L.step('Re-import the dense board (Board files > Import JSON); select Dense 055 from Structures > On board; open the inspector\'s "Dimensions & appearance" and set Position X +1; time it with the long-task observer; then restore the campaign board (Import JSON with the restore point, Save board)', 'Moving a structure on the dense board responds without visible stalls', async () => {
  await toggle('Toggle Board panel', true); await openSum(panel(), 'Board files');
  const inp = panel().locator('input[aria-label="Import board file"]');
  if ((await inp.count()) === 1) { await inp.setInputFiles(DENSE); for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); if ((await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).structures.length)) === 110) break; } }
  await toggle('Toggle Board panel', false);
  x.loaded = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' s' + b.structures.length; });
  await P.evaluate(() => { window.__qaLong = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__qaLong.push([e.name, Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: false }); });
  await toggle('Toggle Structures panel', true);
  const onBoard = panel().locator('button').filter({ hasText: /^On board/ });
  if ((await onBoard.count()) >= 1 && await onBoard.first().isVisible() && (await onBoard.first().getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard.first()); await P.waitForTimeout(400); }
  const rows = panel().locator('.entity-list button'); const texts = await rows.evaluateAll(b => b.map(q => q.textContent.trim()));
  const i = texts.findIndex(t => t.startsWith('Dense 055'));
  x.select = i >= 0 && await rows.nth(i).isVisible() ? (await L.click(rows.nth(i)), 'pressed') : 'no row';
  await toggle('Toggle Structures panel', false);
  x.section = await openSum(P.locator('.inspector'), 'Dimensions & appearance');
  const px = P.locator('.inspector input[aria-label="Position X"]');
  x.before = await x55();
  const t0 = Date.now();
  if (await gv(px)) { await setValue(px, Number(x.before) + 1); for (let k = 0; k < 60; k++) { if ((await x55()) === Number(x.before) + 1) break; await P.waitForTimeout(25); } x.moveMs = Date.now() - t0; } else x.move = 'Position X unavailable';
  x.after = await x55();
  x.notice = await P.evaluate(() => document.querySelector('.status-notice')?.textContent ?? null);
  x.longtasks = await P.evaluate(() => window.__qaLong.slice());
  await toggle('Toggle Board panel', true); await openSum(panel(), 'Board files');
  const inp2 = panel().locator('input[aria-label="Import board file"]');
  if ((await inp2.count()) === 1) { await inp2.setInputFiles(CAMPAIGN); await P.waitForTimeout(1200); }
  await toggle('Toggle Board panel', false);
  x.restore = await gBtn(P.locator('header button', { hasText: /^Save board$/ })); await P.waitForTimeout(500);
  x.restored = await P.evaluate(() => { const d = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); const s = JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null'); return { draft: d.name + ' ' + d.width + 'x' + d.depth + ' s' + d.structures.length, saved: s ? s.name + ' ' + s.width + 'x' + s.depth + ' s' + s.structures.length : null }; });
});
L.observe(`Dense board re-imported: ${x.loaded}. Select Dense 055 ${x.select}; "Dimensions & appearance" opened ${x.section}. Position X ${x.before} -> ${x.after}${x.moveMs !== undefined ? ` (committed ${x.moveMs} ms after the field edit, including the harness Tab/blur)` : ' ' + x.move}; notice "${x.notice}". Long tasks during select and move: ${JSON.stringify(x.longtasks)}. Environment restore ${x.restore}: ${JSON.stringify(x.restored)}.`);
x.interactions = L.active.interactions.map(i => ({ n: i.number, error: i.error ?? null }));
return x;
