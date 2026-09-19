// M19-01 - Creating a batch. Source: SimulationRunsPanel create() + simulationRuns.createSimulationBatch validations.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const SB = () => P.locator('section[aria-label="Simulation batches"]');
const sbMsg = () => P.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
const fill = async (l, v) => { const f = P.locator(`[aria-label="${l}"]`); if ((await f.count()) === 1 && await f.isVisible()) { await L.click(f); await f.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(150); return true; } return false; };
const openCreate = async () => { await openSummaryIn(P.locator('aside[id^="workspace-panel-"]'), 'Simulation batches'); await openSummaryIn(SB(), 'Create a batch'); };
const saveBatch = async () => { const st = await press(SB().locator('button', { hasText: /^Save new batch$/ })); await P.waitForTimeout(600); return { press: st, msg: await sbMsg(), batches: await P.evaluate(() => [...(document.querySelector('select[aria-label="Saved batch"]')?.options ?? [])].map(o => o.textContent)) }; };
const setForm = async (f) => { for (const [l, v] of Object.entries(f)) await fill(l, v); };
const VALID = { 'Batch name': 'QA Batch 1', 'Batch seeds': '1, 2, 3', 'Batch workers': 1, 'Batch delay': 0, 'Batch time limit': 60 };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'LIVE BATTLE') return { aborted: 'precondition', pre };

L.startMission('M19-01');

let r = await L.step('Recorded setup: load the Summed roll-over reference battle with "Configure both teams for automation" ticked (every team automated, checks bound); open "Simulation batches" > "Create a batch"', 'A live battle with every team automated and the batch form open', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  out.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  await openCreate();
  out.form = await P.evaluate(() => Object.fromEntries(['Batch name', 'Batch seeds', 'Batch workers', 'Batch delay', 'Batch time limit'].map(l => [l, document.querySelector(`[aria-label="${l}"]`)?.value ?? null])));
  out.batches = await P.evaluate(() => [...(document.querySelector('select[aria-label="Saved batch"]')?.options ?? [])].map(o => o.textContent));
});
L.observe(`Load ${out.load}. Form defaults ${JSON.stringify(out.form)}. Saved batches ${JSON.stringify(out.batches)}.`);

const c1 = {};
r = await L.step('Name "QA Batch 1", Seeds "1, 2, 3", Workers 1, Delay per action 0, Time limit per run 60; press "Save new batch"', 'The batch saves with "Batch saved. Start it when ready."', async () => { await setForm(VALID); c1.result = await saveBatch(); });
L.observe(`Save: ${JSON.stringify(c1.result)}.`);

const c2 = [];
r = await L.step('Starting each time from the valid form, try: empty Seeds; duplicate Seeds "4, 4"; 101 Seeds (0-100); Workers 5; Delay 6000; Time limit 0 — pressing "Save new batch" for each', 'Each invalid value is refused with its limits message and no batch is saved', async () => {
  const cases = [['empty seeds', { 'Batch seeds': '' }], ['duplicate seeds', { 'Batch seeds': '4, 4' }], ['101 seeds', { 'Batch seeds': Array.from({ length: 101 }, (_, i) => i).join(',') }], ['5 workers', { 'Batch workers': 5 }], ['6000 ms delay', { 'Batch delay': 6000 }], ['0 s limit', { 'Batch time limit': 0 }]];
  for (const [k, change] of cases) { await setForm({ ...VALID, 'Batch name': 'QA Batch invalid', 'Batch seeds': '7, 8' }); await setForm(change); c2.push({ case: k, ...(await saveBatch()) }); }
  await setForm(VALID);
});
L.observe(c2.map(x => `${x.case}: "${x.msg}" (${x.batches.length - 1} saved batches)`).join(' || '));

const c3 = {};
r = await L.step('Open "Automated players" and switch amber control to Human; press "Save new batch" (name "QA Batch human", seeds 9)', 'Batch creation is refused with "Configure an automated policy for every team ..."', async () => {
  await openSummaryIn(cc(), 'Automated players');
  const sel = P.locator('[aria-label="amber control"]'); if ((await sel.count()) === 1 && await sel.isVisible()) { await sel.selectOption('human'); await P.waitForTimeout(250); }
  c3.controls = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] select[aria-label$=" control"]')].map(e => e.getAttribute('aria-label') + '=' + e.selectedOptions[0]?.textContent));
  await openCreate(); await setForm({ ...VALID, 'Batch name': 'QA Batch human', 'Batch seeds': '9' });
  c3.result = await saveBatch();
});
L.observe(`Controls ${JSON.stringify(c3.controls)}. Save: ${JSON.stringify(c3.result)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
