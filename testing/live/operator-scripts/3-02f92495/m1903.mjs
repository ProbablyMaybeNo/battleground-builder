// M19-03 - Batch persistence and recovery. Source: SimulationRunsPanel hint "Closing the app stops work; reopen and resume
// explicitly."; runScheduler lock (navigator.locks 'nexus.simulation-runner', ifAvailable) -> "A simulation batch is running
// in another tab."; start() queues only ready/running/cancelled/failed runs, so finished runs are never re-run.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const APP = 'http://127.0.0.1:5231/';
const SB = (pg = P) => pg.locator('section[aria-label="Simulation batches"]');
const sbMsg = (pg = P) => pg.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
const runList = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Simulation batches"]'); if (!s) return null; return { summary: [...s.querySelectorAll(':scope > p')].map(p => p.textContent).find(t => /runs · /.test(t)) ?? null, runs: [...s.querySelectorAll('li.automation-decision > details > summary')].map(x => x.textContent) }; });
const fill = async (l, v) => { const f = P.locator(`[aria-label="${l}"]`); if ((await f.count()) === 1 && await f.isVisible()) { await L.click(f); await f.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(150); return true; } return false; };
const selectBatch = async (re, pg = P) => { const s = pg.locator('select[aria-label="Saved batch"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return null; const v = await s.evaluate((e, src) => [...e.options].find(o => new RegExp(src).test(o.textContent))?.value ?? null, re); if (v) { await s.selectOption(v); await pg.waitForTimeout(800); } return v; };
const stored = (name) => P.evaluate((nm) => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const tx = db.transaction(['batches', 'runs'], 'readonly'); const b = tx.objectStore('batches').getAll(); const r = tx.objectStore('runs').getAll(); tx.oncomplete = () => { const batch = b.result.map(x => x.value).find(x => x.name === nm); const runs = batch ? r.result.map(x => x.value).filter(x => x.batchId === batch.id).sort((a, c) => a.index - c.index) : []; resolve(runs.map(x => ({ seed: x.initial?.seed, status: x.status, revision: x.revision, steps: x.checkpoint?.automation?.steps, events: x.checkpoint?.events?.length }))); db.close(); }; }; req.onerror = () => resolve({ error: String(req.error) }); }), name);
const openBatches = async (pg = P) => { const s = pg.locator('aside[id^="workspace-panel-"] summary').filter({ hasText: /^Simulation batches$/ }); if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await s.click(); await pg.waitForTimeout(300); } };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M19-03');

const c1 = {};
let r = await L.step('Recorded setup: load the Summed roll-over reference battle with both teams automated; save batch "QA Batch 3" (seeds 21, 22, 23; 1 worker; 250 ms delay; 120 s); Start / resume batch; once at least one run has completed (finished, stalled or failed), reload the page mid-batch; reopen Simulation batches, choose QA Batch 3 and read the runs', 'After the reload the batch and its completed runs remain, and unfinished runs wait for an explicit resume', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  c1.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  await openSummaryIn(P.locator('aside[id^="workspace-panel-"]'), 'Simulation batches'); await openSummaryIn(SB(), 'Create a batch');
  for (const [l, v] of [['Batch name', 'QA Batch 3'], ['Batch seeds', '21, 22, 23'], ['Batch workers', 1], ['Batch delay', 250], ['Batch time limit', 120]]) await fill(l, v);
  c1.save = await press(SB().locator('button', { hasText: /^Save new batch$/ }));
  c1.sel = await selectBatch('^QA Batch 3 ');
  c1.start = await press(SB().locator('button', { hasText: /^Start \/ resume batch$/ }));
  for (let i = 0; i < 80; i++) { await P.waitForTimeout(1500); const s = await stored('QA Batch 3'); if (Array.isArray(s) && s.some(x => ['finished', 'stalled', 'capped', 'unsupported', 'failed'].includes(x.status))) break; }
  c1.beforeReload = { msg: await sbMsg(), stored: await stored('QA Batch 3') };
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800); await openBatches();
  c1.sel2 = await selectBatch('^QA Batch 3 ');
  await P.waitForTimeout(2000);
  c1.afterReload = { msg: await sbMsg(), list: await runList(), stored: await stored('QA Batch 3'), startEnabled: await SB().locator('button', { hasText: /^Start \/ resume batch$/ }).isEnabled().catch(() => null) };
});
L.observe(`Load ${c1.load}; save ${c1.save}; select ${c1.sel}; start ${c1.start}. Before reload ${JSON.stringify(c1.beforeReload)}. After reload (select ${c1.sel2}): ${JSON.stringify(c1.afterReload)}.`);

const c2 = {};
let page2 = null;
r = await L.step('Open a second browser tab on the app; in it open the Battle panel > Simulation batches, choose QA Batch 3 and press Start / resume batch; then in the first tab press Start / resume batch', 'The first tab reports "A simulation batch is running in another tab."', async () => {
  page2 = await P.context().newPage(); await page2.goto(APP, { waitUntil: 'load' }); await page2.waitForTimeout(2500);
  const rail = page2.locator('button[aria-label="Toggle Battle panel"]'); if ((await rail.count()) === 1) { await rail.click(); await page2.waitForTimeout(1000); }
  await openBatches(page2);
  c2.tab2sel = await selectBatch('^QA Batch 3 ', page2);
  const st = page2.locator('section[aria-label="Simulation batches"] button', { hasText: /^Start \/ resume batch$/ });
  c2.tab2start = (await st.count()) === 1 && await st.isEnabled() ? (await st.click(), 'pressed') : 'unavailable';
  await page2.waitForTimeout(2500); c2.tab2msg = await sbMsg(page2);
  c2.tab1start = await press(SB().locator('button', { hasText: /^Start \/ resume batch$/ })); await P.waitForTimeout(1500);
  c2.tab1msg = await sbMsg();
});
L.observe(`Second tab: select ${c2.tab2sel}; start ${c2.tab2start}; message "${c2.tab2msg}". First tab: start ${c2.tab1start}; message "${c2.tab1msg}".`);

const c3 = {};
r = await L.step('Let the second tab finish the batch (up to 3 minutes), close the second tab, and compare the stored runs with the pre-reload records', 'Completed runs were never re-run or lost during recovery', async () => {
  for (let i = 0; i < 120; i++) { await P.waitForTimeout(1500); const s = await stored('QA Batch 3'); if (Array.isArray(s) && s.every(x => !['ready', 'running'].includes(x.status))) break; }
  c3.tab2msg = page2 ? await sbMsg(page2).catch(() => null) : null;
  if (page2) { await page2.close(); page2 = null; }
  c3.stored = await stored('QA Batch 3');
  await openBatches(); await selectBatch('^QA Batch 3 '); await P.waitForTimeout(1500); c3.list = await runList();
});
const beforeFinished = (c1.beforeReload?.stored || []).filter(x => ['finished', 'stalled', 'capped', 'unsupported', 'failed'].includes(x.status));
c3.unchanged = beforeFinished.map(b => { const a = (c3.stored || []).find(x => x.seed === b.seed); return { seed: b.seed, before: [b.revision, b.steps, b.events], after: a ? [a.revision, a.steps, a.events] : null, same: !!a && a.revision === b.revision && a.steps === b.steps && a.events === b.events }; });
L.observe(`Second tab final "${c3.tab2msg}". Stored ${JSON.stringify(c3.stored)}. First-tab list ${JSON.stringify(c3.list)}. Runs finished before the reload, compared (revision, steps, events): ${JSON.stringify(c3.unchanged)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
