if (!L.active || L.active.id !== 'M24-03') return { aborted: 'M24-03 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest3/coords2.mjs?v=r3');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const statusBar = () => P.evaluate(() => document.querySelector('.status-notice')?.textContent ?? null);
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\d+ units') });
const roster = () => bp().locator('.deployment-roster button');
const T = [[22, 19], [24, 19], [26, 19], [28, 19], [22, 21], [24, 21], [26, 21], [28, 21]];
await L.step('Recorded setup: Library > Test content > "Add test content", then Battle panel > Begin setup "QA R1 guard" with Team Alpha + Team Bravo, and deploy all 8 units', 'An 8/8 setup ready to start', async () => {
  await h.ensurePanel('Library panel'); await P.waitForTimeout(700); await openSummaryIn(bp(), 'Test content');
  out.add = await press(bp().locator('button', { hasText: /^Add test content$/ })); await P.waitForTimeout(1600);
  await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(300);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA R1 guard');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1100);
  for (let i = 0; i < 8; i++) { await press(roster().nth(i)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = scr(...T[i]); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(280); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(420); }
  out.deployed = await P.evaluate(() => ({ nav: document.querySelector('nav[aria-label="Battle setup views"] button')?.textContent.trim(), readiness: document.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() }));
});
L.observe(`Add test content ${out.add}; Begin setup ${out.begin}; deployed ${JSON.stringify(out.deployed)}.`);
await L.step('Open "Rules & play", press "Start battle", then press "Back to board editor" to leave the live battle and read the status bar', 'Leaving the battle shows an editor cue', async () => {
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1600);
  out.live = (await bstate()).brand;
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.leftBattle = { brand: await P.evaluate(() => document.querySelector('header small')?.textContent), status: await statusBar() };
});
L.observe(`Start ${out.start} (${out.live}); after leaving the battle: ${JSON.stringify(out.leftBattle)}.`);
await L.step('Press "Save board" and read the status bar', 'The editor notice for the save is shown, not a stale battle line', async () => {
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(900);
  out.afterSave = await statusBar();
});
L.observe(`After Save board (following a battle): status bar ${JSON.stringify(out.afterSave)}.`);
out.errors = L.active.errors;
return out;
