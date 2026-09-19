if (!L.active || L.active.id !== 'M19-02') return { aborted: 'M19-02 not active' };
const o = {};
const SB = () => P.locator('section[aria-label="Simulation batches"]');
const sbMsg = () => P.evaluate(() => document.querySelector('section[aria-label="Simulation batches"] > p[role="status"]')?.textContent?.trim() ?? null);
const fill = async (l, v) => { const f = P.locator(`[aria-label="${l}"]`); if ((await f.count()) === 1 && await f.isVisible()) { await L.click(f); await f.fill(String(v)); await P.keyboard.press('Tab'); await P.waitForTimeout(150); return true; } return false; };
const selectBatch = async (re) => { const s = P.locator('select[aria-label="Saved batch"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return null; const v = await s.evaluate((e, src) => [...e.options].find(x => new RegExp(src).test(x.textContent))?.value ?? null, re); if (v) { await s.selectOption(v); await P.waitForTimeout(900); } return v; };
const details = async () => { const sums = P.locator('section[aria-label="Simulation batches"] li.automation-decision > details > summary'); const n = await sums.count(); for (let i = 0; i < n; i++) { const s = sums.nth(i); if (await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(200); } } return P.evaluate(() => [...document.querySelectorAll('section[aria-label="Simulation batches"] li.automation-decision > details')].map(d => ({ summary: d.querySelector('summary')?.textContent, message: d.querySelector('p')?.textContent }))); };
const r = await L.step('Load the Summed roll-over reference battle with both teams automated; save batch "QA Batch 2b" (seeds 31, 32; 1 worker; 300 ms delay; 120 s); Start / resume batch; after about 3 seconds press "Cancel batch"; open the runs and read each run\'s message', 'The cancelled run records "Cancelled at the last committed action."', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  o.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  await openSummaryIn(P.locator('aside[id^="workspace-panel-"]'), 'Simulation batches'); await openSummaryIn(SB(), 'Create a batch');
  for (const [l, v] of [['Batch name', 'QA Batch 2b'], ['Batch seeds', '31, 32'], ['Batch workers', 1], ['Batch delay', 300], ['Batch time limit', 120]]) await fill(l, v);
  o.save = await press(SB().locator('button', { hasText: /^Save new batch$/ }));
  o.sel = await selectBatch('^QA Batch 2b ');
  o.start = await press(SB().locator('button', { hasText: /^Start \/ resume batch$/ })); await P.waitForTimeout(3000);
  o.cancel = await press(SB().locator('button', { hasText: /^Cancel batch$/ }));
  for (let i = 0; i < 20; i++) { await P.waitForTimeout(1000); if (/Stopped\./.test((await sbMsg()) || '')) break; }
  o.msg = await sbMsg(); await P.waitForTimeout(800); o.runs = await details();
});
L.observe(`Load ${o.load}; save ${o.save}; select ${o.sel}; start ${o.start}; cancel ${o.cancel}; runner "${o.msg}". Runs ${JSON.stringify(o.runs)}.`);
o.errors = L.active.errors;
return o;
