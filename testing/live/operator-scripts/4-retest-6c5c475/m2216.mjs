if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const statusBar = () => P.evaluate(() => { const n = document.querySelector('.status-notice'); return n ? { text: n.textContent, title: n.getAttribute('title') } : null; });
const boardSig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { name: b.name, size: b.width + 'x' + b.depth, structures: b.structures.length }; });
const anyNotice = () => P.evaluate(() => ({ alerts: [...document.querySelectorAll('[role="alert"]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 5), statuses: [...document.querySelectorAll('[role="status"]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 5), toast: [...document.querySelectorAll('.toast, .notice, .status-notice')].map(e => e.textContent.trim()).slice(0, 5) }));
L.startMission('M22-16');
await L.step('Recorded setup: leave the live battle with "Back to board editor" and read the status bar', 'The board editor is shown', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1200); }
  out.brand = await P.evaluate(() => document.querySelector('header small')?.textContent); out.status0 = await statusBar(); out.board = await boardSig();
});
L.observe(`Brand "${out.brand}"; status bar ${JSON.stringify(out.status0)}; board ${JSON.stringify(out.board)}.`);
if (out.brand !== 'BOARD EDITOR') return { stop: 'not in editor', out };
await L.step('Press "Save board" in the toolbar and read the status bar', 'The status bar shows the save notice ("Board saved in this browser…")', async () => {
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(900);
  out.saveStatus = await statusBar(); out.saveNotices = await anyNotice();
  out.named = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null'); return b ? b.name : null; });
});
L.observe(`After Save board: status bar ${JSON.stringify(out.saveStatus)}; named save now "${out.named}" (so the save ran); other notices ${JSON.stringify(out.saveNotices)}.`);
await L.step('Set the camera to Top down so the board can be aimed at, then close the Camera panel', 'The CAMERA readout reads TOP', async () => {
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  await L.click(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(300);
  out.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
});
L.observe(`Readouts ${JSON.stringify(out.readouts)}.`);
if (!/CAMERA\s*TOP/.test(out.readouts || '')) return { stop: 'camera', out };
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
if (res.cal) ctx.vars.cal = res.cal;
out.cal = { ok: res.check?.ok, worst: res.check?.worstError };
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
await L.step('Build mode: right-drag a footprint from board cell 22,10 to 24,12 over the "Operations" building (21–28 × 11–17) so the build is refused, then read the status bar', 'The refusal reason ("Structures cannot overlap…") is shown in the status bar', async () => {
  await L.click(P.locator('button[title="Build (B)"]')); await P.waitForTimeout(600);
  out.before = await boardSig();
  const a = scr(22, 10), b = scr(24, 12);
  await P.mouse.move(a.sx, a.sy, { steps: 10 }); await P.mouse.down({ button: 'right' }); await P.waitForTimeout(150);
  await P.mouse.move(b.sx, b.sy, { steps: 12 }); await P.waitForTimeout(150); await P.mouse.up({ button: 'right' }); await P.waitForTimeout(1200);
  out.after = await boardSig(); out.buildStatus = await statusBar(); out.buildNotices = await anyNotice();
});
L.observe(`Build attempt over "Operations": board ${JSON.stringify(out.before)} → ${JSON.stringify(out.after)}; status bar ${JSON.stringify(out.buildStatus)}; other notices ${JSON.stringify(out.buildNotices)}.`);
await L.step('Return to Select mode', 'The editor is back in Select mode', async () => { await L.click(P.locator('button[title="Select (V)"]')); await P.waitForTimeout(500); out.mode = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim()); });
L.observe(`Mode badge "${out.mode}"; status bar ${JSON.stringify(await statusBar())}.`);
out.errors = L.active.errors;
return out;
