if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest5/coords2.mjs?v=r5');
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const statusBar = () => P.evaluate(() => document.querySelector('.status-notice')?.textContent ?? null);
const boardSig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.structures.length; });
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\d+ units') });
L.startMission('M26-04');
await L.step('Press "Save board" and read the status bar', 'The save notice is shown', async () => {
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(900);
  out.save = await statusBar();
});
L.observe(`Save board: status bar ${JSON.stringify(out.save)}.`);
await L.step('Set the camera to Top down and close the Camera panel', 'The CAMERA readout reads TOP', async () => {
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  await L.click(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(300);
  out.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
});
L.observe(`Readouts ${JSON.stringify(out.readouts)}.`);
if (!/CAMERA\s*TOP/.test(out.readouts || '')) return { stop: 'camera', out };
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
if (res.cal) ctx.vars.cal = res.cal;
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
await L.step('Build mode: right-drag from cell 22,12 to 24,14 over the "Operations" building so the build is refused, then read the status bar', 'The refusal reason is shown', async () => {
  await L.click(P.locator('button[title="Build (B)"]')); await P.waitForTimeout(600);
  out.before = await boardSig();
  const a = scr(22, 12), b = scr(24, 14);
  await P.mouse.move(a.sx, a.sy, { steps: 10 }); await P.mouse.down({ button: 'right' }); await P.waitForTimeout(150);
  await P.mouse.move(b.sx, b.sy, { steps: 12 }); await P.waitForTimeout(150); await P.mouse.up({ button: 'right' }); await P.waitForTimeout(1200);
  out.after = await boardSig(); out.buildStatus = await statusBar();
  await L.click(P.locator('button[title="Select (V)"]')); await P.waitForTimeout(400);
});
L.observe(`Refused build: structures ${out.before} → ${out.after}; status bar ${JSON.stringify(out.buildStatus)}.`);
await L.step('Begin a setup, leave it with "Back to board editor", then start a battle from the resumed setup and leave that too, reading the status bar after each exit', 'The setup exit shows the pause cue and the battle exit shows its own editor notice', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA R1 guard 5');
  await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1100);
  let back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1200); }
  out.setupExit = await statusBar();
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  out.load = await loadRef('Summed roll-over');
  back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.battleExit = await statusBar();
});
L.observe(`After leaving the setup: status bar ${JSON.stringify(out.setupExit)}. After loading a battle (${out.load?.load}) and leaving it: ${JSON.stringify(out.battleExit)}.`);
out.errors = L.active.errors;
return out;
