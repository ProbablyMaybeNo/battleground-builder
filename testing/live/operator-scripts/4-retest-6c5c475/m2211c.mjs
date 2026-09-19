if (!L.active || L.active.id !== 'M22-11') return { aborted: 'M22-11 not active' };
const out = {};
const SB = () => P.locator('section[aria-label="Simulation batches"]');
const sbMsg = () => P.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
const runList = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Simulation batches"]'); if (!s) return null; return { summary: [...s.querySelectorAll(':scope > p')].map(p => p.textContent).find(t => /runs · /.test(t)) ?? null, runs: [...s.querySelectorAll('li.automation-decision > details > summary')].map(x => x.textContent) }; });
const fill = async (l, v) => { const f = P.locator(`[aria-label="${l}"]`); if ((await f.count()) === 1 && await f.isVisible()) { await L.click(f); await f.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(150); return true; } return false; };
const selectBatch = async (re) => { const s = P.locator('select[aria-label="Saved batch"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return null; const v = await s.evaluate((e, src) => [...e.options].find(o => new RegExp(src).test(o.textContent))?.value ?? null, re); if (v) { await s.selectOption(v); await P.waitForTimeout(800); } return v; };
const poll = async (maxMs, doneRe) => { const trail = []; let m = null; for (let t = 0; t < maxMs; t += 2000) { await P.waitForTimeout(2000); m = await sbMsg(); if (!trail.length || trail.at(-1) !== m) trail.push(m); if (doneRe.test(m || '')) break; } return { trail: trail.slice(-8), final: m }; };
const stored = (name) => P.evaluate((nm) => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const tx = db.transaction(['batches', 'runs'], 'readonly'); const b = tx.objectStore('batches').getAll(); const r = tx.objectStore('runs').getAll(); tx.oncomplete = () => { const un = (x) => x?.value ?? x; const batch = b.result.map(un).find(x => x.name === nm); const runs = batch ? r.result.map(un).filter(x => x.batchId === batch.id) : []; db.close(); resolve({ batch: batch ? { id: batch.id, seeds: batch.seeds } : null, runs: runs.map(x => ({ seed: x.initial?.seed ?? x.seed, status: x.status, message: x.message, steps: x.checkpoint?.events?.length ?? null })) }); }; }; }), name);
await L.step('Reload the Summed roll-over reference battle with "Configure both teams for automation" ticked', 'An automated reference battle is live', async () => {
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  out.box = (await box.count()) === 1 ? await box.isChecked() : null;
  out.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  const s = await bstate(); out.live = { brand: s.brand, header: s.header, live: s.liveStatus };
});
L.observe(`Automation box ${out.box}; load ${out.load}; ${JSON.stringify(out.live)}.`);
await L.step('Simulation batches > Create a batch: name "QA Retest D11", seeds "11, 12, 13, 14", workers 1, delay 0, time limit 120; "Save new batch"', 'The batch is saved with 4 ready runs', async () => {
  await openSummaryIn(P.locator('aside[id^="workspace-panel-"]'), 'Simulation batches'); await openSummaryIn(SB(), 'Create a batch');
  out.fills = [];
  for (const [l, v] of [['Batch name', 'QA Retest D11'], ['Batch seeds', '11, 12, 13, 14'], ['Batch workers', 1], ['Batch delay', 0], ['Batch time limit', 120]]) out.fills.push(l + ':' + await fill(l, v));
  out.save = await press(SB().locator('button', { hasText: /^Save new batch$/ })); out.saveMsg = await sbMsg();
  out.selected = await selectBatch('^QA Retest D11 ');
  out.before = await runList();
});
L.observe(`Fields ${JSON.stringify(out.fills)}; save ${out.save}: ${JSON.stringify(out.saveMsg)}; selected ${out.selected}; ${JSON.stringify(out.before)}.`);
await L.step('Press "Start / resume batch" and wait (up to 7 minutes) until the queue finishes; read every run\'s status and message', 'No run fails with "The model base overlaps blocked geometry" (the D11 failure of seed 13 at 7abdfb7)', async () => {
  out.start = await press(SB().locator('button', { hasText: /^Start \/ resume batch$/ }));
  out.poll = await poll(420000, /Queue finished|Stopped\./);
  out.after = await runList(); out.stored = await stored('QA Retest D11');
});
L.observe(`Start ${out.start}; runner ${JSON.stringify(out.poll)}. Run list ${JSON.stringify(out.after)}. Stored runs ${JSON.stringify(out.stored)}.`);
out.errors = L.active.errors;
return out;
