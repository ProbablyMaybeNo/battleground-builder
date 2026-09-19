if (!L.active || L.active.id !== 'M23-01') return { aborted: 'M23-01 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const TOK = { dx: 6, dy: -4 };
const out = {};
const roster = () => bp().locator('.deployment-roster button');
const liveSel = () => P.evaluate(() => { const c = document.querySelector('section[aria-label="Combat controls"]'); return { brand: document.querySelector('header small')?.textContent, activeUnit: c?.querySelector('select[aria-label="Active unit"]')?.selectedOptions[0]?.textContent ?? null, header: c?.querySelector('.section-label')?.textContent ?? null }; });
const T = [[26, 19], [28, 19], [22, 21], [24, 21], [26, 21], [28, 21]];
await L.step('Deploy the remaining six units (x 26.5–28.5 × 19.5 and 22.5–28.5 × 21.5) so the battle can start', 'Deploy · 8/8, readiness Ready', async () => {
  for (let i = 2; i < 8; i++) { await press(roster().nth(i)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = scr(...T[i - 2]); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(450); }
  out.deployed = await P.evaluate(() => ({ nav: document.querySelector('nav[aria-label="Battle setup views"] button')?.textContent.trim(), readiness: document.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() }));
});
L.observe(`Deployed: ${JSON.stringify(out.deployed)}.`);
await L.step('Open "Rules & play" and press "Start battle"', 'LIVE BATTLE starts with a unit already selected in the combat controls', async () => {
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1600);
  out.started = await liveSel();
});
L.observe(`Start ${out.start}: ${JSON.stringify(out.started)}.`);
await L.step('In the live battle, click Bravo Scout\'s token (cell 28,21 drawn centre)', 'The active unit changes to Bravo Scout', async () => {
  const s = scr(28, 21); await P.mouse.move(s.sx + TOK.dx, s.sy + TOK.dy, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(1000);
  out.afterToken = await liveSel();
});
L.observe(`After the live token click: ${JSON.stringify(out.afterToken)}.`);
out.errors = L.active.errors;
return out;
