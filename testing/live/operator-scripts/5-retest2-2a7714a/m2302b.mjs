if (!L.active || L.active.id !== 'M23-02') return { aborted: 'M23-02 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const out = {};
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
const roster = () => bp().locator('.deployment-roster button');
const state = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); const rd = a?.querySelector('details[aria-label="Deployment readiness"]'); return { nav: [...(a?.querySelectorAll('nav[aria-label="Battle setup views"] button') ?? [])].map(b => b.textContent.trim())[0] ?? null, readiness: rd?.querySelector('summary')?.textContent?.trim() ?? null, items: rd ? [...rd.querySelectorAll('li')].map(l => l.textContent.trim()) : null, roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent) : null, ghost: document.querySelector('[data-testid="unit-placement-preview"]')?.textContent ?? null, status: document.querySelector('.status-notice')?.textContent ?? null }; });
const hover = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(450); };
const clickNow = async () => { await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(700); };
await L.step('Recorded setup: open the Battle panel and begin a new setup "QA D5 round2" with Team Alpha + Team Bravo', 'A fresh 8-unit setup on the board with the water at 31,23', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA D5 round2');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1100);
  out.begun = await state();
});
L.observe(`Begin setup ${out.begin}: ${JSON.stringify({ nav: out.begun.nav, readiness: out.begun.readiness })}.`);
const c1 = {};
await L.step('Select Alpha Leader, press "Arm placement", hover the water at board cell 31,23 and read the ghost, then click', 'The water position is refused at placement with a readable, unit-named reason, or it is accepted', async () => {
  await press(roster().nth(0)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ }));
  await hover(31, 23); c1.ghost = (await state()).ghost;
  await clickNow(); const s = await state(); c1.entry = s.roster[0]; c1.nav = s.nav; c1.status = s.status; c1.readiness = s.readiness;
});
L.observe(`Water (31.5, 23.5): ghost "${c1.ghost}"; after the click roster entry 1 is "${c1.entry}", ${c1.nav}, status "${c1.status}", readiness "${c1.readiness}".`);
const c2 = {};
await L.step('Select Alpha Scout (1.4 in base), press "Arm placement", hover board cell 28,17 — 0.707 in from the Operations building corner — read the ghost, then click', 'The wall-clearance position is refused at placement with a readable, unit-named reason, or it is accepted', async () => {
  await press(roster().nth(3)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ }));
  await hover(28, 17); c2.ghost = (await state()).ghost;
  await clickNow(); const s = await state(); c2.entry = s.roster[3]; c2.nav = s.nav; c2.status = s.status; c2.readiness = s.readiness;
});
L.observe(`Corner (28.5, 17.5): ghost "${c2.ghost}"; after the click roster entry 4 is "${c2.entry}", ${c2.nav}, status "${c2.status}", readiness "${c2.readiness}".`);
out.c1 = c1; out.c2 = c2;
out.errors = L.active.errors;
return out;
