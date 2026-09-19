// M19-02 - Running and cancelling a batch. Source: SimulationRunsPanel (Saved batch select, Start / resume batch,
// Cancel batch, run list "Seed N · status · A actions"), runScheduler messages, runWorker cancel message "Cancelled at the
// last committed action.". Frozen runs are read (read-only) from IndexedDB nexus.simulation-runs.v1 / runs.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const SB = () => P.locator('section[aria-label="Simulation batches"]');
const sbMsg = () => P.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
const runList = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Simulation batches"]'); if (!s) return null; return { summary: [...s.querySelectorAll(':scope > p')].map(p => p.textContent).find(t => /runs · /.test(t)) ?? null, wins: [...s.querySelectorAll('p.hint')].map(p => p.textContent).find(t => /^Only finished battles count/.test(t)) ?? null, runs: [...s.querySelectorAll('li.automation-decision > details > summary')].map(x => x.textContent) }; });
const fill = async (l, v) => { const f = P.locator(`[aria-label="${l}"]`); if ((await f.count()) === 1 && await f.isVisible()) { await L.click(f); await f.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(150); return true; } return false; };
const selectBatch = async (re) => { const s = P.locator('select[aria-label="Saved batch"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return null; const v = await s.evaluate((e, src) => [...e.options].find(o => new RegExp(src).test(o.textContent))?.value ?? null, re); if (v) { await s.selectOption(v); await P.waitForTimeout(800); } return v; };
const poll = async (maxMs, doneRe) => { const trail = []; let m = null; for (let t = 0; t < maxMs; t += 1500) { await P.waitForTimeout(1500); m = await sbMsg(); if (!trail.length || trail.at(-1) !== m) trail.push(m); if (doneRe.test(m || '')) break; } return { trail: trail.slice(0, 6), final: m }; };
const frozen = (batchName) => P.evaluate((name) => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const tx = db.transaction(['batches', 'runs'], 'readonly'); const b = tx.objectStore('batches').getAll(); const r = tx.objectStore('runs').getAll(); tx.oncomplete = () => { const batch = b.result.find(x => x.name === name); const runs = batch ? r.result.filter(x => x.batchId === batch.id) : []; resolve({ batch: batch ? { id: batch.id, seeds: batch.seeds } : null, runs: runs.map(x => ({ seed: x.initial?.seed, status: x.status, message: x.message, board: x.initial?.setup?.board?.name, boardStructures: x.initial?.setup?.board?.structures?.length, checkpointBoard: x.checkpoint?.setup?.board?.name, steps: x.checkpoint?.automation?.steps })) }); db.close(); }; }; req.onerror = () => resolve({ error: String(req.error) }); }), batchName);
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'LIVE BATTLE') return { aborted: 'precondition', pre };

L.startMission('M19-02');

const c1 = {};
let r = await L.step('Choose saved batch "QA Batch 1" (3 runs, 1 worker, 0 ms, 60 s) and press "Start / resume batch"; read the runner messages and per-run statuses until the queue finishes (up to 3 minutes)', 'Each seed runs with runner progress messages and per-run statuses', async () => {
  await openSummaryIn(P.locator('aside[id^="workspace-panel-"]'), 'Simulation batches');
  c1.selected = await selectBatch('^QA Batch 1 ');
  c1.before = await runList();
  c1.start = await press(SB().locator('button', { hasText: /^Start \/ resume batch$/ }));
  c1.poll = await poll(180000, /Queue finished|Stopped\./);
  c1.after = await runList(); c1.frozen = await frozen('QA Batch 1');
});
L.observe(`Selected ${c1.selected}; before ${JSON.stringify(c1.before)}. Start ${c1.start}; runner ${JSON.stringify(c1.poll)}. After ${JSON.stringify(c1.after)}. Stored runs ${JSON.stringify(c1.frozen)}.`);

const c2 = {};
r = await L.step('Reload the Summed roll-over reference battle with "Configure both teams for automation" ticked; save batch "QA Batch 2" (seeds 11, 12, 13; 1 worker; 150 ms delay; 120 s); Start / resume batch; after about 4 seconds press "Cancel batch" and read the messages and run statuses; then press "Start / resume batch" again', 'Cancel stops at the last committed action, and Start / resume continues the unfinished runs', async () => {
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  c2.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  await openSummaryIn(P.locator('aside[id^="workspace-panel-"]'), 'Simulation batches'); await openSummaryIn(SB(), 'Create a batch');
  for (const [l, v] of [['Batch name', 'QA Batch 2'], ['Batch seeds', '11, 12, 13'], ['Batch workers', 1], ['Batch delay', 150], ['Batch time limit', 120]]) await fill(l, v);
  c2.save = await press(SB().locator('button', { hasText: /^Save new batch$/ })); c2.saveMsg = await sbMsg();
  c2.selected = await selectBatch('^QA Batch 2 ');
  c2.start = await press(SB().locator('button', { hasText: /^Start \/ resume batch$/ }));
  await P.waitForTimeout(4000); c2.running = { msg: await sbMsg(), runs: (await runList())?.runs };
  c2.cancel = await press(SB().locator('button', { hasText: /^Cancel batch$/ })); c2.cancelMsg = await sbMsg();
  c2.stopPoll = await poll(30000, /Stopped\.|Queue finished/);
  c2.afterCancel = { list: await runList(), stored: await frozen('QA Batch 2') };
  c2.resume = await press(SB().locator('button', { hasText: /^Start \/ resume batch$/ })); await P.waitForTimeout(1500); c2.resumeMsg = await sbMsg();
});
L.observe(`Load ${c2.load}. Save ${c2.save} "${c2.saveMsg}"; selected ${c2.selected}. Start ${c2.start}; after 4 s ${JSON.stringify(c2.running)}. Cancel ${c2.cancel} "${c2.cancelMsg}"; ${JSON.stringify(c2.stopPoll)}; after cancel ${JSON.stringify(c2.afterCancel)}. Resume ${c2.resume}: "${c2.resumeMsg}".`);

const c3 = {};
r = await L.step('While the resumed batch runs: "Back to board editor", rename the editor board to "QA M19-02 edit during batch" in the Board panel; reopen the Battle panel and wait for the batch to finish; compare the stored run scenarios with the edited board', 'Editing the board during execution does not change the frozen run scenarios', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ }); for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Board panel'); await P.waitForTimeout(400);
  const f = P.locator('aside[id^="workspace-panel-"] [aria-label="Board name"]'); if ((await f.count()) === 1 && await f.isVisible()) await setValue(f, 'QA M19-02 edit during batch');
  c3.editor = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length; });
  c3.midMsg = await P.evaluate(() => null);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  await openSummaryIn(P.locator('aside[id^="workspace-panel-"]'), 'Simulation batches');
  c3.sel = await selectBatch('^QA Batch 2 ');
  c3.poll = await poll(240000, /Queue finished|Stopped\./);
  c3.list = await runList(); c3.stored = await frozen('QA Batch 2');
});
L.observe(`Editor board after rename: ${c3.editor}. Batch 2 ${c3.sel}; runner ${JSON.stringify(c3.poll)}; list ${JSON.stringify(c3.list)}; stored runs ${JSON.stringify(c3.stored)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
