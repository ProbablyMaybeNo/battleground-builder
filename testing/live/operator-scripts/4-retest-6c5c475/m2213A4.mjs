if (!L.active || L.active.id !== 'M22-13A') return { aborted: 'M22-13A not active' };
const out = {};
const RES = () => P.locator('dialog[aria-label="Experiment results"]');
const repState = () => P.evaluate(() => { const d = document.querySelector('dialog[aria-label="Battle replay"]'); if (!d) return null; const inp = d.querySelector('input[aria-label="Replay action"]'); return { actionLabel: inp?.closest('label')?.textContent.trim() ?? null, value: inp?.value ?? null, max: inp?.getAttribute('max') ?? null, status: d.querySelector('p[role="status"]')?.textContent ?? null, h3: d.querySelector('.simulation-review h3')?.textContent ?? null }; });
const LABEL = 'Run 98338e9d-bf18-4591-a429-59919bf094a6:1 · action 75 · height 0';
await L.step(`Open heatmap cell "Cell 9:9: 3 events" and press the trace button "${LABEL}"`, 'The replay opens at action 75, not at action 0', async () => {
  out.opened = await openSummaryIn(RES(), 'Cell 9:9: 3 events');
  const btn = RES().locator('button', { hasText: /action 75 · height 0$/ }).first();
  out.probe = { count: await btn.count(), visible: (await btn.count()) ? await btn.isVisible() : false };
  out.press = await press(btn);
  for (let i = 0; i < 25 && !(await repState()); i++) await P.waitForTimeout(600);
  out.replay = await repState();
});
L.observe(`Cell opened ${out.opened}; button ${JSON.stringify(out.probe)}; press ${out.press}; replay dialog ${JSON.stringify(out.replay)} (the button lists action 75).`);
out.errors = L.active.errors;
return out;
