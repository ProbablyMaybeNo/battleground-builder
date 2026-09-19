// Shared library helpers for B12 missions. Evaluated as a prefix of each operator script.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const lib = () => P.evaluate(async () => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); resolve(g.result.document); }; }; }));
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const cat = (name) => P.locator('nav[aria-label="Library categories"] button').filter({ hasText: new RegExp('^' + name + '\\b') });
const openEdit = async (name) => { await L.click(P.locator(`button[aria-label="Edit ${name}"]`)); await P.waitForTimeout(900); };
const openDetails = async (re) => { const d = dlg().locator('details').filter({ has: P.locator('summary', { hasText: re }) }).first(); if (!(await d.evaluate(el => el.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); } };
const setValue = async (loc, value) => { await L.click(loc); await loc.fill(String(value)); await P.keyboard.press('Tab'); await P.waitForTimeout(250); };
const save = async () => { await L.click(dialogButton('Save')); await P.waitForTimeout(1000); };
const close = async () => { await L.click(dialogButton('Close')); await P.waitForTimeout(700); };
const panelState = () => P.evaluate(() => ({
  dialog: (() => { const d = document.querySelector('dialog.authoring-dialog[open]'); return d ? { title: d.getAttribute('aria-label'), alert: d.querySelector('[role="alert"]')?.textContent ?? null, focused: document.activeElement === d.querySelector('[role="alert"]') } : null; })(),
  status: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"], aside[id^="workspace-panel-"] [role="status"]')].map(p => (p.textContent || '').trim()).filter(t => t && !/yet\. Use|No matches/.test(t)),
  panelAlert: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hazard-note[role="alert"]')].map(p => (p.textContent || '').trim()),
  rows: [...document.querySelectorAll('section.library-section:not([hidden]) .compact-library-row')].map(r => (r.querySelector('.compact-library-name')?.textContent ?? '') + ' | ' + (r.querySelector('.compact-library-summary')?.textContent ?? '')),
  preview: (() => { const s = document.querySelector('section.library-section:not([hidden]) section.library-preview'); return s ? [s.querySelector('h4')?.textContent ?? '', ...[...s.querySelectorAll('.property-line')].map(l => (l.querySelector('span')?.textContent ?? '').trim() + ': ' + (l.querySelector('b')?.textContent ?? '').trim())] : null; })(),
}));
// Live-battle helpers for B15+. Prefix after lib.mjs.
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const cc = () => bp().locator('section[aria-label="Combat controls"]');
const cs = () => bp().locator('section[aria-label="Battle start"]');
const bstate = () => P.evaluate(() => {
  const a = document.querySelector('aside[id^="workspace-panel-"]'); const c = a?.querySelector('section[aria-label="Combat controls"]');
  const sel = (l) => { const e = c?.querySelector(`select[aria-label="${l}"]`); return e ? { value: e.value, label: e.selectedOptions[0]?.textContent, options: [...e.options].map(o => o.textContent) } : null; };
  const latest = c ? [...c.querySelectorAll('details')].find(d => /^Latest event/.test(d.querySelector('summary')?.textContent ?? '')) : null;
  return {
    brand: document.querySelector('header small')?.textContent ?? null, badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
    panel: a?.getAttribute('aria-label') ?? null,
    header: c?.querySelector('.section-label')?.textContent ?? null,
    liveStatus: c ? [...c.querySelectorAll('.live-status span')].map(s => s.textContent) : null,
    outcome: c?.querySelector('.battle-outcome')?.textContent ?? null,
    unitHint: c?.querySelector('select[aria-label="Active unit"]')?.closest('label')?.nextElementSibling?.textContent ?? null,
    active: sel('Active unit'), target: sel('Target'), weapon: sel('Weapon'),
    latest: latest ? { summary: latest.querySelector('summary').textContent, details: [...latest.querySelectorAll('p')].map(p => p.textContent) } : null,
    messages: c ? [...c.querySelectorAll(':scope > p[role="status"], :scope > p[role="alert"]')].map(p => p.textContent.trim()) : null,
    scores: c ? [...c.querySelectorAll('.live-status-details .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent) : null,
    buttons: c ? Object.fromEntries([...c.querySelectorAll('button')].map(b => [b.textContent.replace(/\s+\d+(\.\d+)? AP$/, '').trim(), b.disabled ? 'disabled' : 'enabled'])) : null,
    resumeSection: (() => { const r = a?.querySelector('section[aria-label="Resume battle"]'); return r ? { label: r.querySelector('.section-label')?.textContent, hint: r.querySelector('p.hint')?.textContent, messages: [...r.querySelectorAll('[role="status"],[role="alert"]')].map(p => p.textContent.trim()) } : null; })(),
    status: document.querySelector('.status-notice')?.textContent ?? null,
    floating: !!document.querySelector('button.board-exit-floating'),
  };
});
const selectActive = async (re) => { const v = await cc().locator('select[aria-label="Active unit"] option').evaluateAll((o, src) => o.find(x => new RegExp(src).test(x.textContent))?.value ?? null, re); await cc().locator('select[aria-label="Active unit"]').selectOption(v); await P.waitForTimeout(300); return v; };
const selectTarget = async (re) => { const v = await cc().locator('select[aria-label="Target"] option').evaluateAll((o, src) => o.find(x => new RegExp(src).test(x.textContent))?.value ?? null, re); if (v) { await cc().locator('select[aria-label="Target"]').selectOption(v); await P.waitForTimeout(300); } return v; };
const cbtn = (t) => cc().locator('button', { hasText: new RegExp('^\\s*' + t + '(\\s+\\d+(\\.\\d+)? AP)?\\s*$') });
const actWait = async () => { for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); const m = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Combat controls"] > p[role="status"]')].map(p => p.textContent).join(' ')); if (!/Resolving action/.test(m)) break; } await P.waitForTimeout(300); };
const boardHash = () => P.evaluate(() => { const d = localStorage.getItem('nexus.board.draft.v1') || ''; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) | 0; return h + ':' + d.length; });
const savedRuntime = () => P.evaluate(() => { const k = Object.keys(localStorage).find(x => /^nexus\.battle\.runtime/.test(x) || /^nexus\.combat/.test(x)); return k; });
// Shared B16 helpers (after lib.mjs + battle.mjs). Every click on a battle control goes through a helper that
// opens its collapsed section first and checks visibility and enabled state.
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const openSummaryIn = async (scope, text) => {
  const loc = scope.locator('summary').filter({ hasText: new RegExp('^' + text + '$') });
  for (let i = 0; i < await loc.count(); i++) { const s = loc.nth(i); if (await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } }
  return false;
};
// Click a button only when visible and enabled; returns its state.
const press = async (loc) => {
  const n = await loc.count(); if (n !== 1) return 'count ' + n;
  if (!(await loc.isVisible())) return 'hidden';
  if (!(await loc.isEnabled())) return 'disabled' + ((await loc.getAttribute('title')) ? ' [' + (await loc.getAttribute('title')) + ']' : '');
  await L.click(loc); await actWait(); await P.waitForTimeout(400); return 'pressed';
};
const openRefs = async () => {
  const live = (await bstate()).brand === 'LIVE BATTLE';
  const path = live ? ['Battle files and examples', 'Portable saves and recovery', 'Reference battles'] : ['Demos and saved battles', 'Portable saves and recovery', 'Reference battles'];
  for (const t of path) await openSummaryIn(bp(), t);
};
const loadRef = async (name) => {
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && await box.isChecked()) { await L.click(box); await P.waitForTimeout(200); }
  const st = await press(bp().locator('button', { hasText: new RegExp('^Load ' + name + '$') }));
  await P.waitForTimeout(1500);
  const s = await bstate(); return { load: st, brand: s.brand, header: s.header, live: s.liveStatus, mode: s.scores?.[1], msgs: await msgs() };
};
const objSnap = () => P.evaluate(() => { const sc = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); if (!sc) return null; return { objectives: [...sc.querySelectorAll('section[aria-label^="Objective "]')].map(o => ({ label: o.getAttribute('aria-label'), lines: [...o.querySelectorAll('.property-line, p.hint')].map(p => p.textContent.replace(/\s+/g, ' ').trim()), buttons: [...o.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled') + (b.title ? ' [' + b.title + ']' : '')) })), log: [...sc.querySelectorAll('summary')].map(s => s.textContent).find(t => /Phase 2 event log/.test(t)) ?? null, victory: (sc.textContent.match(/Victory conditions reached\.[^.]*\./) ?? [null])[0] }; });
const objBtn = (op) => P.locator('section[aria-label="Scenario, terrain and objectives"] section[aria-label^="Objective "] button', { hasText: new RegExp('^' + op + ' objective$') });
const moveHint = () => cc().evaluate(c => { const det = [...c.querySelectorAll('details')].find(d => d.querySelector('summary')?.textContent === 'Movement'); return det?.nextElementSibling?.textContent ?? null; });
const moveTo = async (x, y) => {
  await openSummaryIn(cc(), 'Movement');
  for (const [l, v] of [['Destination X', x], ['Destination Y', y], ['Destination Z', 0]]) { const inp = cc().locator(`input[aria-label="${l}"]`); if ((await inp.count()) === 1 && await inp.isVisible()) await setValue(inp, v); }
  const pv = await press(cbtn('Preview move')); const hint = await moveHint();
  const cm = await press(cbtn('Commit move'));
  const s = await bstate(); return { preview: pv, hint, commit: cm, unit: s.unitHint, latest: s.latest?.summary, details: s.latest?.details };
};
const endTurnBtn = () => cc().locator('button', { hasText: /^(End turn|End activation)$/ });
const queue = () => P.evaluate(() => { const q = document.querySelector('section[aria-label="Initiative queue"]'); return q ? [...q.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent.trim()).join(' | ')) : null; });
const activateRow = async (re) => {
  const rows = bp().locator('section[aria-label="Initiative queue"] tbody tr');
  const texts = await rows.evaluateAll(tr => tr.map(x => x.textContent));
  const i = texts.findIndex(t => new RegExp(re).test(t)); if (i < 0) return 'no row';
  const sel = await press(rows.nth(i).locator('button'));
  const act = await press(cc().locator('button', { hasText: /^Activate unit$/ }));
  return sel + '/' + act;
};
const scoresLine = async () => (await bstate()).scores?.[0] ?? null;
// M19-04 - Batch results, drill-down and archives. Source: SimulationRunsPanel (summary "N runs · W workers · counts", wins
// line, run details "Seed · status · actions" + "Round R · Checks C", "Open run on board" -> importBattle(checkpoint),
// "Export batch records" -> simulation-<id>.json, "Import simulation archive" -> importSimulationArchive / "Archive imported.
// Choose the saved batch or reopen experiments."). A second origin (localhost:5231, empty IndexedDB) receives the fresh import.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const SP = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad';
const out = {};
const SB = (pg = P) => pg.locator('section[aria-label="Simulation batches"]');
const sbMsg = (pg = P) => pg.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const selectBatch = async (re, pg = P) => { const s = pg.locator('select[aria-label="Saved batch"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return null; const v = await s.evaluate((e, src) => [...e.options].find(x => new RegExp(src).test(x.textContent))?.value ?? null, re); if (v) { await s.selectOption(v); await pg.waitForTimeout(900); } return v; };
const openBatches = async (pg = P) => { const s = pg.locator('aside[id^="workspace-panel-"] summary').filter({ hasText: /^Simulation batches$/ }); if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { if (pg === P) await L.click(s); else await s.click(); await pg.waitForTimeout(300); } };
const details = async () => { const sums = SB().locator('li.automation-decision > details > summary'); const n = await sums.count(); for (let i = 0; i < n; i++) { const s = sums.nth(i); if (await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(200); } } return P.evaluate(() => { const s = document.querySelector('section[aria-label="Simulation batches"]'); return { summary: [...s.querySelectorAll(':scope > p')].map(p => p.textContent).find(t => /runs · /.test(t)) ?? null, wins: [...s.querySelectorAll('p.hint')].map(p => p.textContent).find(t => /^Only finished/.test(t)) ?? null, runs: [...s.querySelectorAll('li.automation-decision > details')].map(d => ({ summary: d.querySelector('summary')?.textContent, message: d.querySelector('p')?.textContent, round: [...d.querySelectorAll('p')].map(p => p.textContent).find(t => /^Round /.test(t)) ?? null })) }; }); };
const stored = (name, pg = P) => pg.evaluate((nm) => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onupgradeneeded = () => {}; req.onsuccess = () => { const db = req.result; if (![...db.objectStoreNames].includes('batches')) { resolve({ batches: 0 }); db.close(); return; } const tx = db.transaction(['batches', 'runs'], 'readonly'); const b = tx.objectStore('batches').getAll(); const r = tx.objectStore('runs').getAll(); tx.oncomplete = () => { const all = b.result.map(x => x.value); const batch = all.find(x => x.name === nm); const runs = batch ? r.result.map(x => x.value).filter(x => x.batchId === batch.id).sort((a, c) => a.index - c.index) : []; resolve({ batches: all.length, runsTotal: r.result.length, runs: runs.map(x => ({ seed: x.initial?.seed, status: x.status, steps: x.checkpoint?.automation?.steps, round: x.checkpoint?.round, checks: x.checkpoint?.checkIndex, winner: x.checkpoint?.winner ?? null })) }); db.close(); }; }; req.onerror = () => resolve({ error: String(req.error) }); }), name);
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M19-04');

const c1 = {};
let r = await L.step('Battle panel > Simulation batches: choose QA Batch 1 (finished runs) and open every run; read the summary, wins line and per-run details and compare them with the stored run records', 'The wins summary and per-run details (seed, status, actions, rounds, checks) are consistent', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600); await openBatches();
  c1.sel = await selectBatch('^QA Batch 1 '); c1.ui = await details(); c1.stored = await stored('QA Batch 1');
});
L.observe(`Selected ${c1.sel}. UI ${JSON.stringify(c1.ui)}. Stored ${JSON.stringify(c1.stored)}.`);

const c2 = {};
r = await L.step('In QA Batch 1, press "Open run on board" for Seed 2 (finished); read the battle; then press "Back to board editor" and read the editor board', 'The run\'s checkpoint loads as a live battle, and returning to the editor is safe', async () => {
  c2.editorBefore = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length; });
  const li = SB().locator('li.automation-decision').filter({ hasText: /^Seed 2 · / });
  c2.open = await press(li.locator('button', { hasText: /^Open run on board$/ })); await P.waitForTimeout(1500);
  const s = await bstate(); c2.battle = { brand: s.brand, header: s.header, live: s.liveStatus, outcome: s.outcome, scores: s.scores?.[0], sector: await P.evaluate(() => document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null), msgs: await msgs() };
  const back = P.locator('button', { hasText: /^Back to board editor$/ }); for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  c2.after = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { brand: document.querySelector('header small')?.textContent, board: b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length, backup: !!localStorage.getItem('nexus.battle.editor-backup.v1') }; });
});
L.observe(`Editor before "${c2.editorBefore}". Open run on board ${c2.open}: ${JSON.stringify(c2.battle)}. After Back to board editor: ${JSON.stringify(c2.after)}.`);

const c3 = {};
r = await L.step('QA Batch 1: "Export batch records"; open a tab on http://localhost:5231 (a separate origin with no saved simulations) and import the file with "Import simulation archive"; back in the first tab import the same file again (duplicate) and a malformed file; compare the saved batches and runs before and after', 'The export downloads; a fresh import is accepted; duplicate and malformed archives are refused without data loss', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600); await openBatches(); await selectBatch('^QA Batch 1 ');
  const before = new Set(downloads());
  c3.export = await press(SB().locator('button', { hasText: /^Export batch records$/ })); await P.waitForTimeout(2000);
  c3.files = downloads().filter(f => !before.has(f));
  const file = c3.files.find(f => /simulation-.*\.json$/.test(f));
  c3.fileInfo = file ? (() => { const j = JSON.parse(fs.readFileSync(path.join(L.directory, file), 'utf8')); return { file, schema: j.schema, version: j.version, runs: j.runs?.length, keys: Object.keys(j) }; })() : null;
  if (file) {
    const p2 = await P.context().newPage(); await p2.goto('http://localhost:5231/', { waitUntil: 'load' }); await p2.waitForTimeout(2500);
    const rail = p2.locator('button[aria-label="Toggle Battle panel"]'); if ((await rail.count()) === 1) { await rail.click(); await p2.waitForTimeout(1000); }
    await openBatches(p2);
    c3.fresh = { before: await stored('QA Batch 1', p2) };
    const inp2 = p2.locator('input[aria-label="Import simulation archive"]'); if ((await inp2.count()) === 1) { await inp2.setInputFiles(path.join(L.directory, file)); await p2.waitForTimeout(2000); }
    c3.fresh.msg = await sbMsg(p2); c3.fresh.after = await stored('QA Batch 1', p2); c3.fresh.options = await p2.evaluate(() => [...(document.querySelector('select[aria-label="Saved batch"]')?.options ?? [])].map(o => o.textContent));
    await p2.close();
    const bad = SP + '/m1904-malformed.json'; fs.writeFileSync(bad, '{ "schema": "nexus.simulation_archive", "version": 2, "runs": [ ');
    c3.dupBefore = await stored('QA Batch 1');
    const inp = SB().locator('input[aria-label="Import simulation archive"]');
    if ((await inp.count()) === 1) { await inp.setInputFiles(path.join(L.directory, file)); await P.waitForTimeout(2000); }
    c3.dupMsg = await sbMsg(); c3.dupAfter = await stored('QA Batch 1');
    if ((await inp.count()) === 1) { await inp.setInputFiles(bad); await P.waitForTimeout(1500); }
    c3.badMsg = await sbMsg(); c3.badAfter = await stored('QA Batch 1');
    c3.options = await P.evaluate(() => [...(document.querySelector('select[aria-label="Saved batch"]')?.options ?? [])].map(o => o.textContent));
  }
});
L.observe(`Export ${c3.export}: ${JSON.stringify(c3.files)} ${JSON.stringify(c3.fileInfo)}. Fresh origin: ${JSON.stringify(c3.fresh)}. Duplicate import in the original origin: "${c3.dupMsg}"; before ${JSON.stringify({ b: c3.dupBefore?.batches, r: c3.dupBefore?.runsTotal })}, after ${JSON.stringify({ b: c3.dupAfter?.batches, r: c3.dupAfter?.runsTotal, runs: c3.dupAfter?.runs })}. Malformed import: "${c3.badMsg}"; after ${JSON.stringify({ b: c3.badAfter?.batches, r: c3.badAfter?.runsTotal })}. Saved batch options ${JSON.stringify(c3.options)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
