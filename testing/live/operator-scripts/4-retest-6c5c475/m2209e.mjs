const bchk = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.width + 'x' + b.depth; }); if (bchk !== '36x36') return { aborted: 'board is ' + bchk };
if (!L.active || L.active.id !== 'M22-09') return { aborted: 'M22-09 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const cal = ctx.vars.cal; const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
const roster = () => bp().locator('.deployment-roster button');
await L.step('Setup B (redo on the restored 36 × 36 board): open the Battle panel, select Team Alpha + Team Bravo, name "QA Retest D9 B", Begin setup', 'A new library-team setup (stats example.stat.*) opens', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1000); }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  out.teams = await bp().locator('.entity-list button[aria-pressed]').evaluateAll(bs => bs.map(b => b.textContent.trim().slice(0, 30) + '=' + b.getAttribute('aria-pressed')));
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA Retest D9 B');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(900);
  out.begun = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, nav: [...document.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()) }));
});
L.observe(`Teams ${JSON.stringify(out.teams)}; Begin ${out.begin}; ${JSON.stringify(out.begun)}.`);
if (!/0\/8/.test((out.begun.nav || []).join(' '))) return { stop: 'setup B not 0/8', out };
const T = [[22, 19], [24, 19], [26, 19], [28, 19], [22, 21], [24, 21], [26, 21], [28, 21]];
await L.step('Setup B: deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5), one Arm placement and click each', 'Deploy · 8/8, readiness Ready', async () => {
  for (let i = 0; i < 8; i++) { await press(roster().nth(i)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = scr(...T[i]); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); }
  out.deployed = await P.evaluate(() => ({ nav: document.querySelector('nav[aria-label="Battle setup views"] button')?.textContent.trim(), readiness: document.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() }));
});
L.observe(`Setup B deployed: ${JSON.stringify(out.deployed)}.`);
await L.step('Setup B: open "Rules & play" and "Author actions, effects and advanced rules"; read the Package name; press Cancel', 'Setup B uses the default package, not "QA Retest system A"', async () => {
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.stats = await cs().locator('select[aria-label="Health stat"] option').evaluateAll(o => o.map(x => x.value));
  await press(cs().locator('button', { hasText: /Author actions, effects and advanced rules/ }));
  out.pkg = await dlg().locator('input[aria-label="Package name"], textarea[aria-label="Package name"]').inputValue().catch(() => null);
  out.cancel = await press(dlg().locator('button', { hasText: /^Cancel$/ }));
});
L.observe(`Setup B Health stat options ${JSON.stringify(out.stats)}; authoring Package name "${out.pkg}"; Cancel ${out.cancel}.`);
await L.step('Setup B: press "Start battle"', 'The battle starts (no "references a missing stat" refusal)', async () => {
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1200);
  out.after = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, msgs: [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent.trim()) }));
  const s = await bstate(); out.live = { header: s.header, live: s.liveStatus };
});
L.observe(`Start battle ${out.start}: ${JSON.stringify(out.after)} ${JSON.stringify(out.live)}.`);
out.errors = L.active.errors;
return out;
