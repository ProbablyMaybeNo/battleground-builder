// M21-03 - Dense board responsiveness. A 120 x 120 board with 110 buildings (4 x 3, grid step 11) is generated from the live draft's
// own schema (a template building copied, ids/names/positions changed) and imported through Board files > Import JSON. Long tasks are
// recorded with a PerformanceObserver('longtask'). The campaign board is exported first as a restore point and re-imported/saved at the end.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const out = {};
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'BOARD EDITOR') return { aborted: 'precondition', pre };
const draft = await P.evaluate(() => localStorage.getItem('nexus.board.draft.v1'));
const tmpl = JSON.parse(draft);
const bld = tmpl.structures.find(s => s.type === 'building' && s.parts.length === 1 && s.floors === 1);
if (!bld) return { aborted: 'no template building' };
const dense = { ...tmpl, name: 'QA Dense 120', width: 120, depth: 120, structures: [], elements: [], markers: [] };
let n = 0;
for (let j = 0; j < 11; j++) for (let i = 0; i < 10; i++) { n++; dense.structures.push({ ...bld, id: 'qa-dense-' + String(n).padStart(3, '0'), name: 'Dense ' + String(n).padStart(3, '0'), x: 2 + 11 * i, y: 2 + 11 * j, parts: [{ x: 0, y: 0, w: 4, d: 3 }], floors: 1, height: 3 }); }
const DENSE = path.join(L.directory, 'M21-03-dense-board.json');
fs.writeFileSync(DENSE, JSON.stringify(dense, null, 2));
out.generated = { structures: dense.structures.length, bytes: fs.statSync(DENSE).size, template: bld.name };
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(300); return 'pressed'; };
const toggle = async (label, want) => { const b = P.locator(`button[aria-label="${label}"]`); if ((await b.count()) !== 1 || !(await b.isVisible())) return 'toggle unavailable'; const open = (await b.getAttribute('aria-expanded')) === 'true'; if (open !== want) { await L.click(b); await P.waitForTimeout(450); } return (await b.getAttribute('aria-expanded')) === 'true' ? 'open' : 'closed'; };
const openSum = async (scope, text) => { const loc = scope.locator('summary'); const k = await loc.count(); for (let i = 0; i < k; i++) { const s = loc.nth(i); if (((await s.textContent()) ?? '').trim() === text && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } } return false; };
const panel = () => P.locator('aside[id^="workspace-panel-"]');
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const counts = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { draft: b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length + ' m' + b.markers.length, readouts: (document.querySelector('[aria-label="Board readouts"]')?.innerText ?? '').replace(/\s+/g, ' '), info: [...document.querySelectorAll('details.board-information dl > div')].map(x => x.textContent.replace(/\s+/g, ' ')), notice: document.querySelector('.status-notice')?.textContent ?? null }; });
const longtasks = () => P.evaluate(() => (window.__qaLong ?? []).slice());

L.startMission('M21-03');

const c1 = {};
await L.step('Recorded setup: Board panel > Board files > Export JSON (campaign board restore point); Import JSON with the generated 120 x 120 board of 110 buildings; read the readouts, Board info and Structures > On board', 'Counts in panels and readouts stay correct with 100+ structures', async () => {
  await toggle('Toggle Board panel', true);
  c1.files = await openSum(panel(), 'Board files');
  const before = new Set(downloads());
  c1.exportCampaign = await gBtn(panel().locator('button', { hasText: /^Export JSON$/ })); await P.waitForTimeout(1500);
  c1.campaignFile = downloads().find(f => !before.has(f)) ?? null;
  const inp = panel().locator('input[aria-label="Import board file"]');
  c1.inputs = await inp.count();
  const t0 = Date.now();
  if (c1.inputs === 1) { await inp.setInputFiles(DENSE); for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); const d = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).structures.length); if (d === 110) break; } }
  c1.importMs = Date.now() - t0;
  await toggle('Toggle Board panel', false);
  c1.counts = await counts();
  await toggle('Toggle Structures panel', true);
  const onBoard = panel().locator('button').filter({ hasText: /^On board/ });
  c1.onBoardTab = (await onBoard.count()) >= 1 ? await onBoard.first().textContent() : null;
  if ((await onBoard.count()) >= 1 && await onBoard.first().isVisible()) { await L.click(onBoard.first()); await P.waitForTimeout(500); }
  c1.rows = await panel().locator('.entity-list button').count();
  await toggle('Toggle Structures panel', false);
});
L.observe(`Generated ${JSON.stringify(out.generated)}. Board files ${c1.files}; campaign Export JSON ${c1.exportCampaign} -> ${c1.campaignFile}; import input ${c1.inputs}; imported in ${c1.importMs} ms. Counts ${JSON.stringify(c1.counts)}. Structures tab "${c1.onBoardTab}", ${c1.rows} rows.`);
if (!/s110/.test(c1.counts?.draft ?? '')) return { stop: 'dense board not loaded', c1, out };

const c2 = {};
await L.step('With a long-task observer running: select "Dense 055" from Structures > On board; change its Position X by +1; Shift+marquee-drag across the middle of the board (Shift keeps it a marquee even over a structure); zoom with the wheel and orbit with a right-drag; time each and read the long tasks', 'Selecting, moving, marquee and camera navigation respond without visible stalls (record long tasks if seen)', async () => {
  await P.evaluate(() => { window.__qaLong = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__qaLong.push([e.name, Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: false }); window.__qaObs = true; } catch (err) { window.__qaObs = String(err); } });
  c2.observer = await P.evaluate(() => window.__qaObs);
  await toggle('Toggle Structures panel', true);
  const rows = panel().locator('.entity-list button');
  const texts = await rows.evaluateAll(b => b.map(x => x.textContent.trim()));
  const i = texts.findIndex(t => t.startsWith('Dense 055'));
  let t0 = Date.now();
  if (i >= 0 && await rows.nth(i).isVisible()) { await L.click(rows.nth(i)); for (let k = 0; k < 40; k++) { if (await P.evaluate(() => !!document.querySelector('.inspector'))) break; await P.waitForTimeout(50); } }
  c2.selectMs = Date.now() - t0; c2.selected = await P.evaluate(() => document.querySelector('.inspector')?.querySelector('h2')?.textContent ?? null);
  await toggle('Toggle Structures panel', false);
  const px = P.locator('.inspector input[aria-label="Position X"]');
  c2.xBefore = (await gv(px)) ? await px.inputValue() : null;
  t0 = Date.now();
  if (c2.xBefore !== null) { await setValue(px, Number(c2.xBefore) + 1); for (let k = 0; k < 40; k++) { const x = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).structures.find(s => s.name === 'Dense 055')?.x); if (x === Number(c2.xBefore) + 1) break; await P.waitForTimeout(50); } }
  c2.moveMs = Date.now() - t0; c2.xAfter = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).structures.find(s => s.name === 'Dense 055')?.x);
  const cv = P.locator('.board-canvas canvas'); const box = (await cv.count()) >= 1 ? await cv.first().boundingBox() : null;
  if (box) {
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    t0 = Date.now(); await P.mouse.move(cx - 160, cy - 90, { steps: 3 }); await P.keyboard.down('Shift'); await P.mouse.down(); await P.mouse.move(cx + 160, cy + 90, { steps: 12 }); await P.mouse.up(); await P.keyboard.up('Shift'); await P.waitForTimeout(300);
    c2.marqueeMs = Date.now() - t0; c2.marquee = await P.evaluate(() => { const t = document.querySelector('.inspector')?.innerText ?? ''; return (t.match(/(\d+)\s+(selected|structures)/i) ?? [null])[0] ?? t.split('\n').slice(0, 3).join(' | '); });
    const fps = () => P.evaluate(() => new Promise(res => { const t = []; const f = (ts) => { t.push(ts); if (t.length < 61) requestAnimationFrame(f); else { const d = []; for (let i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]); res({ meanMs: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1), maxMs: +Math.max(...d).toFixed(1) }); } }; requestAnimationFrame(f); }));
    t0 = Date.now(); await P.mouse.move(cx, cy, { steps: 2 }); for (let k = 0; k < 4; k++) { await P.mouse.wheel(0, -300); await P.waitForTimeout(60); } c2.zoomFrames = await fps(); c2.zoomMs = Date.now() - t0;
    t0 = Date.now(); await P.mouse.down({ button: 'right' }); await P.mouse.move(cx + 220, cy + 30, { steps: 20 }); await P.mouse.up({ button: 'right' }); c2.orbitFrames = await fps(); c2.orbitMs = Date.now() - t0;
    c2.idleFrames = await fps();
  } else c2.skipped = 'no canvas';
  c2.longtasks = await longtasks();
});
L.observe(`Long-task observer ${c2.observer}. Select Dense 055 in ${c2.selectMs} ms (inspector "${c2.selected}"). Position X ${c2.xBefore} -> ${c2.xAfter} in ${c2.moveMs} ms. Marquee ${c2.marqueeMs} ms: "${c2.marquee}". Wheel zoom ${c2.zoomMs} ms, frames ${JSON.stringify(c2.zoomFrames)}; orbit ${c2.orbitMs} ms, frames ${JSON.stringify(c2.orbitFrames)}; idle frames ${JSON.stringify(c2.idleFrames)}. Long tasks [name, start, ms]: ${JSON.stringify(c2.longtasks)}${c2.skipped ? ' SKIPPED ' + c2.skipped : ''}.`);

const c3 = {};
await L.step('Press "Save board" in the top bar; reload the page and read the board; Board files > Export JSON and read the file; then (environment restore) Import JSON with the campaign board restore point and "Save board" again', 'Save, reload and export complete on the dense board', async () => {
  let t0 = Date.now();
  c3.save = await gBtn(P.locator('header button', { hasText: /^Save board$/ })); await P.waitForTimeout(500);
  c3.saveMs = Date.now() - t0; c3.saved = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null'); return b ? b.name + ' s' + b.structures.length : null; }); c3.saveNotice = (await counts()).notice;
  t0 = Date.now(); await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(1500); c3.reloadMs = Date.now() - t0;
  c3.afterReload = await counts();
  await toggle('Toggle Board panel', true); await openSum(panel(), 'Board files');
  const before = new Set(downloads());
  t0 = Date.now(); c3.export = await gBtn(panel().locator('button', { hasText: /^Export JSON$/ })); await P.waitForTimeout(1500); c3.exportMs = Date.now() - t0;
  const f = downloads().find(x => !before.has(x)); c3.exportFile = f ?? null;
  if (f) { const j = JSON.parse(fs.readFileSync(path.join(L.directory, f), 'utf8')); c3.exported = { name: j.name, size: j.width + 'x' + j.depth, structures: j.structures.length, movedX: j.structures.find(s => s.name === 'Dense 055')?.x }; }
  const inp = panel().locator('input[aria-label="Import board file"]');
  if (c1.campaignFile && (await inp.count()) === 1) { await inp.setInputFiles(path.join(L.directory, c1.campaignFile)); await P.waitForTimeout(1200); }
  await toggle('Toggle Board panel', false);
  c3.restore = await gBtn(P.locator('header button', { hasText: /^Save board$/ })); await P.waitForTimeout(500);
  c3.restored = await P.evaluate(() => { const d = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); const s = JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null'); return { draft: d.name + ' ' + d.width + 'x' + d.depth + ' s' + d.structures.length, saved: s ? s.name + ' ' + s.width + 'x' + s.depth + ' s' + s.structures.length : null }; });
  c3.longtasks = await longtasks();
});
L.observe(`Save board ${c3.save} in ${c3.saveMs} ms -> named save ${c3.saved}; notice "${c3.saveNotice}". Reload ${c3.reloadMs} ms -> ${JSON.stringify(c3.afterReload)}. Export JSON ${c3.export} in ${c3.exportMs} ms -> ${c3.exportFile} ${JSON.stringify(c3.exported)}. Environment restore: campaign board re-imported and saved ${c3.restore}: ${JSON.stringify(c3.restored)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
