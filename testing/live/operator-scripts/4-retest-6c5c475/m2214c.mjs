if (!L.active || L.active.id !== 'M22-14') return { aborted: 'M22-14 not active' };
const path = await import('node:path');
const fs = await import('node:fs');
const out = {};
const BATCH = path.join(L.directory, '1789856308157-simulation-4766454d-fb3f-4460-ab03-f27efb26ee19.json');
const headText = fs.readFileSync(BATCH, 'utf8').slice(0, 600);
out.fileHead = { schema: /"schema":"([^"]+)"/.exec(headText)?.[1] ?? null, version: /"version":(\d+)/.exec(headText)?.[1] ?? null, name: /"name":"([^"]+)"/.exec(headText)?.[1] ?? null, id: /"id":"([0-9a-f-]{36})"/.exec(headText)?.[1] ?? null };
const listBatches = (pg) => pg.evaluate(() => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const tx = db.transaction(['batches', 'runs'], 'readonly'); const b = tx.objectStore('batches').getAll(); const r = tx.objectStore('runs').count(); tx.oncomplete = () => { db.close(); resolve({ batches: b.result.map(x => { const v = x.value ?? x; return { id: v.id, name: v.name, seeds: v.seeds }; }), runs: r.result }); }; }; req.onerror = () => resolve('idb error'); }));
const msg = (pg) => pg.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
await L.step('Re-open the second-origin tab and re-import the batch records file, reading the stored batches before and after', 'Records whether the batch archive really lands on the second origin', async () => {
  const p2 = await P.context().newPage(); ctx.vars.p2 = p2;
  await p2.goto('http://localhost:5231/', { waitUntil: 'load' }); await p2.waitForTimeout(2500);
  const rail = p2.locator('button[aria-label="Toggle Battle panel"]'); if ((await rail.count()) === 1) { await rail.click(); await p2.waitForTimeout(1200); }
  const s = p2.locator('aside[id^="workspace-panel-"] summary').filter({ hasText: /^Simulation batches$/ });
  if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await s.click(); await p2.waitForTimeout(500); }
  out.before = await listBatches(p2);
  const inp = p2.locator('input[aria-label="Import simulation archive"]');
  await inp.setInputFiles(BATCH);
  for (let i = 0; i < 90; i++) { await p2.waitForTimeout(1000); const m = await msg(p2); if (m && !/^(Importing|Checking|Reading)/.test(m)) break; }
  out.msg = await msg(p2);
  out.after = await listBatches(p2);
  out.options = await p2.evaluate(() => [...(document.querySelector('select[aria-label="Saved batch"]')?.options ?? [])].map(o => o.textContent));
  await p2.reload({ waitUntil: 'load' }); await p2.waitForTimeout(2500);
  const rail2 = p2.locator('button[aria-label="Toggle Battle panel"]'); if ((await rail2.count()) === 1) { await rail2.click(); await p2.waitForTimeout(1200); }
  const s2 = p2.locator('aside[id^="workspace-panel-"] summary').filter({ hasText: /^Simulation batches$/ });
  if ((await s2.count()) === 1 && await s2.isVisible() && !(await s2.evaluate(e => e.parentElement.open))) { await s2.click(); await p2.waitForTimeout(500); }
  out.afterReload = await listBatches(p2);
  out.optionsAfterReload = await p2.evaluate(() => [...(document.querySelector('select[aria-label="Saved batch"]')?.options ?? [])].map(o => o.textContent));
  out.expOptions = await p2.evaluate(() => [...(document.querySelector('select[aria-label="Saved experiment"]')?.options ?? [])].map(o => o.textContent));
  await p2.close(); ctx.vars.p2 = null;
});
L.observe(`Batch file header ${JSON.stringify(out.fileHead)}. Second origin before: ${JSON.stringify(out.before)}. Import message "${out.msg}"; after: ${JSON.stringify(out.after)}; Saved batch options ${JSON.stringify(out.options)}. After a reload: ${JSON.stringify(out.afterReload)}; batch options ${JSON.stringify(out.optionsAfterReload)}; experiment options ${JSON.stringify(out.expOptions)}.`);
out.errors = L.active.errors;
return out;
