// M19-07 supplementary interaction: PHASE3-QUICKSTART line 39 says to import the reproducible experiment in Simulation batches on
// another local browser. The export is pretty-printed (68.2 MB) while importSimulationArchive refuses raw text over 50,000,000 bytes.
if (!L.active || L.active.id !== 'M19-07') return { aborted: 'M19-07 not active' };
const path = await import('node:path');
const FILE = path.join(L.directory, '1789781271840-experiment-archive.json');
const store = (pg) => pg.evaluate(() => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onupgradeneeded = () => {}; req.onsuccess = () => { const db = req.result; if (![...db.objectStoreNames].includes('batches')) { resolve({ batches: 0, experiments: 0 }); db.close(); return; } const tx = db.transaction(['batches', 'experiments'], 'readonly'); const b = tx.objectStore('batches').count(); const e = tx.objectStore('experiments').count(); tx.oncomplete = () => { resolve({ batches: b.result, experiments: e.result }); db.close(); }; }; req.onerror = () => resolve({ error: String(req.error) }); }));
const x = {};
await L.step('Open a tab on http://localhost:5231 (a separate local origin), open Battle panel > Simulation batches and import the downloaded reproducible experiment (1789781271840-experiment-archive.json, 68.2 MB) with "Import simulation archive"; read the message and the stored batches and experiments', 'The exported reproducible experiment can be imported elsewhere, as PHASE3-QUICKSTART describes', async () => {
  const p2 = await P.context().newPage(); await p2.goto('http://localhost:5231/', { waitUntil: 'load' }); await p2.waitForTimeout(2500);
  const rail = p2.locator('button[aria-label="Toggle Battle panel"]'); if ((await rail.count()) === 1) { await rail.click(); await p2.waitForTimeout(1000); }
  const s = p2.locator('aside[id^="workspace-panel-"] summary').filter({ hasText: /^Simulation batches$/ });
  if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await s.click(); await p2.waitForTimeout(400); }
  x.before = await store(p2);
  const inp = p2.locator('input[aria-label="Import simulation archive"]');
  x.input = await inp.count();
  if (x.input === 1) { await inp.setInputFiles(FILE); for (let i = 0; i < 60; i++) { await p2.waitForTimeout(1000); const m = await p2.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? ''); if (m && !/^(Importing|Checking|Reading)/.test(m)) break; } }
  x.msg = await p2.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
  x.after = await store(p2);
  x.options = await p2.evaluate(() => [...(document.querySelector('select[aria-label="Saved experiment"]')?.options ?? [])].map(o => o.textContent));
  await p2.close();
});
L.observe(`Second origin: import input found ${x.input}; message "${x.msg}"; stored before ${JSON.stringify(x.before)}, after ${JSON.stringify(x.after)}; Saved experiment options ${JSON.stringify(x.options)}.`);
x.interactions = L.active.interactions.map(i => ({ n: i.number, error: i.error ?? null }));
return x;
