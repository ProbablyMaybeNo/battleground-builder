if (!L.active || L.active.id !== 'M23-04') return { aborted: 'M23-04 not active' };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const statusBar = () => P.evaluate(() => document.querySelector('.status-notice')?.textContent ?? null);
const paused = () => P.evaluate(() => /Battle paused/.test(document.body.innerText));
await L.step('Open "Rules & play" and press "Start battle", then read the status bar', 'A live battle starts', async () => {
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1600);
  const s = await bstate(); out.live = { brand: s.brand, header: s.header, status: await statusBar() };
});
L.observe(`Start battle ${out.start}: ${JSON.stringify(out.live)}.`);
await L.step('Press "Back to board editor" to leave the live battle, and read the status bar', 'Leaving the battle shows a cue and returns the editor board', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.leftBattle = { brand: await P.evaluate(() => document.querySelector('header small')?.textContent), status: await statusBar(), paused: await paused() };
});
L.observe(`After leaving the live battle: ${JSON.stringify(out.leftBattle)}.`);
await L.step('Press "Save board" in the toolbar and read the status bar', 'The editor notice for the save is shown, not the last battle line', async () => {
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(900);
  out.afterSave = await statusBar();
  out.named = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null')?.name ?? null);
});
L.observe(`After Save board (following a battle): status bar ${JSON.stringify(out.afterSave)}; named save "${out.named}".`);
out.errors = L.active.errors;
return out;
