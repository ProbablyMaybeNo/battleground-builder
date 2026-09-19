if (!L.active || L.active.id !== 'M22-13A') return { aborted: 'M22-13A not active' };
const out = {};
const EP = () => P.locator('details.simulation-runs').filter({ has: P.locator('summary', { hasText: /^Controlled experiments$/ }) });
const RES = () => P.locator('dialog[aria-label="Experiment results"]');
const REP = () => P.locator('dialog[aria-label="Battle replay"]');
const resState = () => P.evaluate(() => { const d = document.querySelector('dialog[aria-label="Experiment results"]'); if (!d) return null; const b = d.querySelector('.simulation-review'); return { counts: b?.querySelector(':scope > p')?.textContent ?? null, summaries: [...(b?.querySelectorAll('details > summary') ?? [])].map(s => s.textContent).slice(0, 8), selects: [...d.querySelectorAll('select')].map(s => s.getAttribute('aria-label') + '=' + s.selectedOptions[0]?.textContent) }; });
const traces = () => P.evaluate(() => { const d = document.querySelector('dialog[aria-label="Experiment results"]'); if (!d) return null; const t = [...d.querySelectorAll('details')].find(x => /^Trace activity to recorded runs$/.test(x.querySelector(':scope > summary')?.textContent ?? '')); if (!t) return { trace: null, summaries: [...d.querySelectorAll('details > summary')].map(s => s.textContent) }; return { open: t.open, cells: [...t.querySelectorAll(':scope > details')].map(c => ({ summary: c.querySelector('summary')?.textContent, open: c.open, buttons: [...c.querySelectorAll('button')].map(b => b.textContent.trim()) })) }; });
const repState = () => P.evaluate(() => { const d = document.querySelector('dialog[aria-label="Battle replay"]'); if (!d) return null; const inp = d.querySelector('input[aria-label="Replay action"]'); return { actionLabel: inp?.closest('label')?.textContent.trim() ?? null, value: inp?.value ?? null, max: inp?.getAttribute('max') ?? null, status: d.querySelector('p[role="status"]')?.textContent ?? null, h3: d.querySelector('.simulation-review > h3')?.textContent ?? null }; });
out.res = await resState();
if (!out.res) { await L.step('Press "Compare saved results" again and wait for the results dialog', 'The dialog shows completed and excluded pairs and the heatmap controls', async () => {
  const d = P.locator('dialog[aria-label="Experiment results"]');
  if (!(await d.count())) { out.compare = await press(EP().locator('button', { hasText: /^Compare saved results$/ })); }
  for (let i = 0; i < 20 && !(await resState()); i++) await P.waitForTimeout(1000);
  out.res = await resState();
}); L.observe(`Compare ${out.compare ?? '(dialog already open from the previous interaction)'}: ${JSON.stringify(out.res)}.`); }
if (!out.res) return { stop: 'no results dialog', out };
await L.step('In the results dialog open "Trace activity to recorded runs" and expand the first cell', 'The cell lists trace buttons labelled "Run … · action N · height Z"', async () => {
  await openSummaryIn(RES(), 'Trace activity to recorded runs');
  const cell = RES().locator('details').filter({ has: P.locator('summary', { hasText: /^Cell / }) }).first();
  if ((await cell.count()) >= 1 && !(await cell.evaluate(e => e.open))) { await L.click(cell.locator('summary').first()); await P.waitForTimeout(400); }
  out.traces = await traces();
});
L.observe(`Trace section: ${JSON.stringify(out.traces).slice(0, 900)}.`);
const buttons = (out.traces?.cells ?? []).flatMap(c => c.buttons.map(b => ({ cell: c.summary, label: b, step: Number(/action (\d+)/.exec(b)?.[1] ?? -1) })));
out.candidates = buttons.filter(b => b.step > 0);
out.allButtons = buttons.slice(0, 10);
if (!out.candidates.length) return { stop: 'no trace button with action > 0', out };
const target = out.candidates[0];
await L.step(`Press the trace button "${target.label}" (listed action ${target.step})`, `The replay opens at action ${target.step}, not at 0`, async () => {
  out.press = await press(RES().locator('button', { hasText: new RegExp(target.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first());
  await P.waitForTimeout(1500);
  out.replay = await repState();
});
L.observe(`Pressed ${out.press}; replay dialog: ${JSON.stringify(out.replay)} (expected action ${target.step}).`);
out.target = target;
out.errors = L.active.errors;
return out;
