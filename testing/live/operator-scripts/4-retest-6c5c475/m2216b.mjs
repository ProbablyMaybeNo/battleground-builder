if (!L.active || L.active.id !== 'M22-16') return { aborted: 'M22-16 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const out = {};
const statusBar = () => P.evaluate(() => { const n = document.querySelector('.status-notice'); return n ? n.textContent : null; });
const boardSig = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { structures: b.structures.length, last: b.structures.at(-1)?.name + '@' + b.structures.at(-1)?.x + ',' + b.structures.at(-1)?.y }; });
await L.step('Control: Build mode, right-drag a footprint in free space from board cell 30,4 to 32,6, then read the board and the status bar', 'A legal build succeeds, which proves the drag works; its notice should appear in the status bar', async () => {
  await L.click(P.locator('button[title="Build (B)"]')); await P.waitForTimeout(600);
  out.before = await boardSig();
  const a = scr(30, 4), b = scr(32, 6);
  await P.mouse.move(a.sx, a.sy, { steps: 10 }); await P.mouse.down({ button: 'right' }); await P.waitForTimeout(150);
  await P.mouse.move(b.sx, b.sy, { steps: 12 }); await P.waitForTimeout(150); await P.mouse.up({ button: 'right' }); await P.waitForTimeout(1200);
  out.after = await boardSig(); out.status = await statusBar();
});
L.observe(`Legal build: board ${JSON.stringify(out.before)} → ${JSON.stringify(out.after)}; status bar ${JSON.stringify(out.status)}.`);
await L.step('Press Undo to remove the control structure, then return to Select mode', 'The board returns to 14 structures', async () => {
  const u = P.locator('button[aria-label="Undo"]'); if ((await u.count()) === 1 && await u.isEnabled()) { await L.click(u); await P.waitForTimeout(900); }
  await L.click(P.locator('button[title="Select (V)"]')); await P.waitForTimeout(400);
  out.undone = await boardSig(); out.statusAfterUndo = await statusBar();
});
L.observe(`After Undo: board ${JSON.stringify(out.undone)}; status bar ${JSON.stringify(out.statusAfterUndo)}.`);
out.errors = L.active.errors;
return out;
