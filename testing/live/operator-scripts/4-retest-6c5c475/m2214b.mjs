if (!L.active || L.active.id !== 'M22-14') return { aborted: 'M22-14 not active' };
const path = await import('node:path');
const out = {};
const EXP = path.join(L.directory, '1789856302765-experiment-archive.json');
const BATCH = path.join(L.directory, '1789856308157-simulation-4766454d-fb3f-4460-ab03-f27efb26ee19.json');
const store = (pg) => pg.evaluate(() => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onupgradeneeded = () => {}; req.onsuccess = () => { const db = req.result; if (![...db.objectStoreNames].includes('batches')) { db.close(); return resolve({ batches: 0, experiments: 0 }); } const tx = db.transaction(['batches', 'experiments'], 'readonly'); const b = tx.objectStore('batches').count(); const e = tx.objectStore('experiments').count(); tx.oncomplete = () => { db.close(); resolve({ batches: b.result, experiments: e.result }); }; }; req.onerror = () => resolve({ error: String(req.error) }); }));
const msg = (pg) => pg.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
const importFile = async (pg, file) => { const inp = pg.locator('input[aria-label="Import simulation archive"]'); if ((await inp.count()) !== 1) return { input: await inp.count() }; await inp.setInputFiles(file); for (let i = 0; i < 90; i++) { await pg.waitForTimeout(1000); const m = await msg(pg); if (m && !/^(Importing|Checking|Reading)/.test(m)) break; } return { input: 1, msg: await msg(pg) }; };
await L.step('Open a tab on http://localhost:5231 (a separate local origin), open Battle panel > Simulation batches, and import the exported reproducible experiment (26.29 MB) with "Import simulation archive"', 'The archive imports successfully on the second origin', async () => {
  const p2 = await P.context().newPage(); ctx.vars.p2 = p2;
  await p2.goto('http://localhost:5231/', { waitUntil: 'load' }); await p2.waitForTimeout(2500);
  const rail = p2.locator('button[aria-label="Toggle Battle panel"]'); if ((await rail.count()) === 1) { await rail.click(); await p2.waitForTimeout(1200); }
  const s = p2.locator('aside[id^="workspace-panel-"] summary').filter({ hasText: /^Simulation batches$/ });
  if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await s.click(); await p2.waitForTimeout(500); }
  out.before = await store(p2);
  out.exp = await importFile(p2, EXP);
  out.afterExp = await store(p2);
  out.options = await p2.evaluate(() => [...(document.querySelector('select[aria-label="Saved experiment"]')?.options ?? [])].map(o => o.textContent));
});
L.observe(`Second origin before import ${JSON.stringify(out.before)}; experiment import ${JSON.stringify(out.exp)}; after ${JSON.stringify(out.afterExp)}; Saved experiment options ${JSON.stringify(out.options)}.`);
await L.step('On the same second-origin tab, import the exported batch records file (5.59 MB)', 'The batch archive also imports successfully', async () => {
  const p2 = ctx.vars.p2;
  out.batch = await importFile(p2, BATCH);
  out.afterBatch = await store(p2);
  out.batchOptions = await p2.evaluate(() => [...(document.querySelector('select[aria-label="Saved batch"]')?.options ?? [])].map(o => o.textContent));
});
L.observe(`Batch import ${JSON.stringify(out.batch)}; stored after ${JSON.stringify(out.afterBatch)}; Saved batch options ${JSON.stringify(out.batchOptions)}.`);
await L.step('Close the second-origin tab', 'Only the main test tab remains', async () => { const p2 = ctx.vars.p2; await p2.close(); ctx.vars.p2 = null; out.pages = P.context().pages().length; });
L.observe(`Second-origin tab closed; open pages ${out.pages}.`);
out.errors = L.active.errors;
return out;
