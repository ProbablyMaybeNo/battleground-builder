if (!L.active || L.active.id !== 'M23-02') return { aborted: 'M23-02 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const out = {};
const roster = () => bp().locator('.deployment-roster button');
const state = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); const rd = a?.querySelector('details[aria-label="Deployment readiness"]'); return { brand: document.querySelector('header small')?.textContent, nav: [...(a?.querySelectorAll('nav[aria-label="Battle setup views"] button') ?? [])].map(b => b.textContent.trim())[0] ?? null, readiness: rd?.querySelector('summary')?.textContent?.trim() ?? null, items: rd ? [...rd.querySelectorAll('li')].map(l => l.textContent.trim()) : null, roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent) : null }; });
const T = [[22, 19], [24, 19], [26, 19], [28, 19], [22, 21], [24, 21], [26, 21], [28, 21]];
await L.step('Deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5)', 'Deploy · 8/8 with readiness Ready', async () => {
  for (let i = 0; i < 8; i++) { await press(roster().nth(i)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = scr(...T[i]); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(450); }
  out.deployed = await state();
});
L.observe(`After deploying legally: ${JSON.stringify({ nav: out.deployed.nav, readiness: out.deployed.readiness, items: out.deployed.items })}; roster ${JSON.stringify(out.deployed.roster)}.`);
await L.step('Open "Rules & play" and press "Start battle"', 'The Ready setup starts (no refusal)', async () => {
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1500);
  out.after = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, msgs: [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent.trim()) }));
  const s = await bstate(); out.live = { header: s.header, live: s.liveStatus };
});
L.observe(`Start battle ${out.start}: ${JSON.stringify(out.after)} ${JSON.stringify(out.live)}.`);
out.errors = L.active.errors;
return out;
