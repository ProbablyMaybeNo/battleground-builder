if (!L.active || L.active.id !== 'M23-04') return { aborted: 'M23-04 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const statusBar = () => P.evaluate(() => { const n = document.querySelector('.status-notice'); return n ? n.textContent : null; });
const snap = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return { brand: document.querySelector('header small')?.textContent, status: document.querySelector('.status-notice')?.textContent ?? null, nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()) : null, roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent) : null, resume: a ? [...a.querySelectorAll('button')].some(b => b.textContent.trim() === 'Resume current setup') : null, pausedText: /Battle paused/.test(document.body.innerText) }; });
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
const roster = () => bp().locator('.deployment-roster button');
await L.step('Recorded setup: open the Library panel, open "Test content" and press "Add test content"', 'The library gains the example teams', async () => {
  await h.ensurePanel('Library panel'); await P.waitForTimeout(700);
  await openSummaryIn(bp(), 'Test content');
  out.add = await press(bp().locator('button', { hasText: /^Add test content$/ })); await P.waitForTimeout(1800);
  out.addStatus = await statusBar();
  await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(300);
});
L.observe(`Add test content ${out.add}; status bar "${out.addStatus}".`);
await L.step('Recorded setup: open the Battle panel, keep Team Alpha + Team Bravo selected, name the battle "QA R1 setup" and press Begin setup', 'An 8-unit setup opens', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA R1 setup');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1100);
  out.begun = await snap();
});
L.observe(`Begin setup ${out.begin}: ${JSON.stringify(out.begun)}.`);
const T = [[22, 19], [24, 19], [26, 19], [28, 19], [22, 21], [24, 21], [26, 21], [28, 21]];
await L.step('Recorded setup: deploy all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5)', 'Deploy · 8/8, readiness Ready', async () => {
  for (let i = 0; i < 8; i++) { await press(roster().nth(i)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = scr(...T[i]); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); }
  out.deployed = await P.evaluate(() => ({ nav: document.querySelector('nav[aria-label="Battle setup views"] button')?.textContent.trim(), readiness: document.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() }));
  out.beforeLeave = await snap();
});
L.observe(`Deployed: ${JSON.stringify(out.deployed)}; state ${JSON.stringify(out.beforeLeave)}.`);
await L.step('Press "Back to board editor" while the setup is in progress, and read the status bar', 'A visible cue says the setup is paused and can be resumed (D4 check 1)', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1200); }
  out.left = await snap();
});
L.observe(`After Back to board editor: brand "${out.left.brand}", status bar ${JSON.stringify(out.left.status)}, "Battle paused" anywhere in the page ${out.left.pausedText}.`);
await L.step('Open the Battle panel and press "Resume current setup"', 'The setup returns exactly as it was left (D4 check 2)', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.resumed = await snap();
});
out.sameRoster = JSON.stringify(out.resumed.roster) === JSON.stringify(out.beforeLeave.roster);
L.observe(`After Resume: brand "${out.resumed.brand}", nav ${JSON.stringify(out.resumed.nav)}, status ${JSON.stringify(out.resumed.status)}; roster identical to before leaving: ${out.sameRoster}.`);
out.errors = L.active.errors;
return out;
