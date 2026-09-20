const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest3/coords2.mjs?v=r3');
const out = {};
const statusBar = () => P.evaluate(() => { const n = document.querySelector('.status-notice'); return n ? { text: n.textContent, title: n.getAttribute('title') } : null; });
const boardSig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); return b ? { name: b.name, size: b.width + 'x' + b.depth, structures: b.structures.length } : null; });
const notices = () => P.evaluate(() => ({ alerts: [...document.querySelectorAll('[role="alert"]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 4), statuses: [...document.querySelectorAll('[role="status"]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 4) }));
L.startMission('M24-03');
await L.step('Open the production app at http://127.0.0.1:5231 in the fresh test profile and read the status bar', 'The editor loads with the sample board', async () => {
  await P.goto('http://127.0.0.1:5231/'); await P.waitForTimeout(2500);
  out.shell = await P.evaluate(() => ({ title: document.title, brand: document.querySelector('header small')?.textContent, keys: Object.keys(localStorage), ua: navigator.userAgent.match(/Chrome\/[\d.]+/)?.[0] }));
  out.status0 = await statusBar();
});
L.observe(`Loaded "${out.shell.title}" (${out.shell.ua}), brand "${out.shell.brand}"; localStorage keys ${JSON.stringify(out.shell.keys)}; status bar ${JSON.stringify(out.status0)}.`);
await L.step('Press "Save board" in the toolbar and read the status bar', 'The status bar shows the editor notice for the save', async () => {
  await L.click(P.locator('header button', { hasText: /Save board/ })); await P.waitForTimeout(900);
  out.saveStatus = await statusBar(); out.saveNotices = await notices();
  out.named = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null')?.name ?? null);
});
L.observe(`After Save board: status bar ${JSON.stringify(out.saveStatus)}; named save "${out.named}"; notices ${JSON.stringify(out.saveNotices)}.`);
await L.step('Open the Camera panel, choose "Top down", and close the panel', 'The CAMERA readout reads TOP so the board can be aimed at', async () => {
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
await L.step('Build mode: right-drag a footprint from board cell 22,12 to 24,14 over the "Operations" building (21–28 × 11–17) so the build is refused, then read the status bar', 'The refusal reason ("Structures cannot overlap…") is shown in the status bar', async () => {
  await L.click(P.locator('button[title="Build (B)"]')); await P.waitForTimeout(600);
  out.before = await boardSig();
  const a = scr(22, 12), b = scr(24, 14);
  await P.mouse.move(a.sx, a.sy, { steps: 10 }); await P.mouse.down({ button: 'right' }); await P.waitForTimeout(150);
  await P.mouse.move(b.sx, b.sy, { steps: 12 }); await P.waitForTimeout(150); await P.mouse.up({ button: 'right' }); await P.waitForTimeout(1200);
  out.after = await boardSig(); out.buildStatus = await statusBar(); out.buildNotices = await notices();
});
L.observe(`Refused build over "Operations": board ${JSON.stringify(out.before)} → ${JSON.stringify(out.after)}; status bar ${JSON.stringify(out.buildStatus)}; notices ${JSON.stringify(out.buildNotices)}.`);
await L.step('Control: right-drag a footprint in free space from board cell 30,4 to 32,6, read the status bar, then press Undo and return to Select mode', 'A legal build succeeds and shows its own notice; Undo removes it', async () => {
  const a = scr(30, 4), b = scr(32, 6);
  await P.mouse.move(a.sx, a.sy, { steps: 10 }); await P.mouse.down({ button: 'right' }); await P.waitForTimeout(150);
  await P.mouse.move(b.sx, b.sy, { steps: 12 }); await P.waitForTimeout(150); await P.mouse.up({ button: 'right' }); await P.waitForTimeout(1200);
  out.legal = await boardSig(); out.legalStatus = await statusBar();
  const u = P.locator('button[aria-label="Undo"]'); if ((await u.count()) === 1 && await u.isEnabled()) { await L.click(u); await P.waitForTimeout(900); }
  await L.click(P.locator('button[title="Select (V)"]')); await P.waitForTimeout(400);
  out.undone = await boardSig();
});
L.observe(`Legal build: board ${JSON.stringify(out.legal)}; status bar ${JSON.stringify(out.legalStatus)}. After Undo ${JSON.stringify(out.undone)}.`);
out.errors = L.active.errors;
return out;
