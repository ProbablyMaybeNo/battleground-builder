if (!L.active || L.active.id !== 'M22-05A') return { aborted: 'M22-05A not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const cal = ctx.vars.cal; const scr = (x, y) => coords.screenFor(cal, x, y);
const out = { moves: [] };
const roster = () => bp().locator('.deployment-roster button');
const state = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); const rd = a?.querySelector('details[aria-label="Deployment readiness"]'); return { brand: document.querySelector('header small')?.textContent, nav: [...(a?.querySelectorAll('nav[aria-label="Battle setup views"] button') ?? [])].map(b => b.textContent.trim())[0] ?? null, readiness: rd?.querySelector('summary')?.textContent?.trim() ?? null, items: rd ? [...rd.querySelectorAll('li')].map(l => l.textContent.trim()) : null, roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent) : null, ghost: document.querySelector('[data-testid="unit-placement-preview"]')?.textContent ?? null }; });
const deployTab = bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /^Deploy/ });
await L.step('Control: open the Deploy view', 'The roster is shown', async () => { out.tab = await press(deployTab); });
for (const [i, x, y, name] of [[0, 26, 19, 'Alpha Leader'], [3, 28, 19, 'Alpha Scout']]) {
  const r = { name };
  await L.step(`Control: select ${name}, press "Return to reserve", then "Arm placement" and click open ground at cell ${x},${y}`, `${name} is redeployed on open ground`, async () => {
    r.sel = await press(roster().nth(i));
    r.ret = await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Return to reserve/ }));
    r.sel2 = await press(roster().nth(i));
    r.arm = await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ }));
    const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(400); r.ghost = (await state()).ghost;
    await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(600);
    const st = await state(); r.entry = st.roster[i]; r.readiness = st.readiness;
  });
  L.observe(`${name}: select ${r.sel}, return ${r.ret}, reselect ${r.sel2}, arm ${r.arm}; ghost "${r.ghost}"; now "${r.entry}"; readiness "${r.readiness}".`);
  out.moves.push(r);
}
out.ready = await state();
await L.step('Control: open "Rules & play" and press "Start battle" with readiness now Ready', 'LIVE BATTLE starts', async () => {
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1200);
  out.after = await state();
});
L.observe(`Readiness before Start: "${out.ready.readiness}" ${JSON.stringify(out.ready.items)}. Start ${out.start}; after: brand "${out.after.brand}".`);
out.errors = L.active.errors;
return out;
