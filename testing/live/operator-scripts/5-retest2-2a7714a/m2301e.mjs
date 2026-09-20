if (!L.active || L.active.id !== 'M23-01') return { aborted: 'M23-01 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const out = {};
const liveSel = () => P.evaluate(() => { const c = document.querySelector('section[aria-label="Combat controls"]'); return { activeUnit: c?.querySelector('select[aria-label="Active unit"]')?.selectedOptions[0]?.textContent ?? null }; });
out.before = await liveSel();
await L.step('In the live battle, click Alpha Leader\'s token (cell 22,19 drawn centre) — a different unit from the active one', 'The active unit changes to Alpha Leader', async () => {
  const s = scr(22, 19); await P.mouse.move(s.sx + 6, s.sy - 4, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(1000);
  out.after = await liveSel();
});
L.observe(`Active unit before ${JSON.stringify(out.before.activeUnit)} → after clicking Alpha Leader's token ${JSON.stringify(out.after.activeUnit)}.`);
out.errors = L.active.errors;
return out;
