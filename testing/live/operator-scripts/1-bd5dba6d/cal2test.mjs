const P = ctx.live.page;
const coords2 = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const readCell = async () => {
  const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = t.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? { bx: Number(m[1]), by: Number(m[2]) } : null;
};
const started = Date.now();
const { cal, check } = await coords2.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
const elapsedMs = Date.now() - started;
if (!cal) return { ok: false, check, elapsedMs };
// Independent spot-check across the board, including the cells the old fit missed.
const spot = [];
for (const [bx, by] of [[5, 5], [10, 20], [18, 18], [25, 8], [30, 30], [12, 28], [3, 33], [33, 3]]) {
  const pt = coords2.screenFor(cal, bx, by);
  await P.mouse.move(pt.sx, pt.sy, { steps: 4 });
  await P.waitForTimeout(130);
  const got = await readCell();
  spot.push({ requested: { bx, by }, got, dx: got ? got.bx - bx : null, dy: got ? got.by - by : null });
}
const worst = spot.reduce((w, s) => {
  const e = s.got ? Math.max(Math.abs(s.dx), Math.abs(s.dy)) : Infinity;
  return e > w ? e : w;
}, 0);
return {
  ok: true,
  elapsedMs,
  sampleCount: check.sampleCount,
  verification: check,
  xCoef: cal.xCoef,
  yCoef: cal.yCoef,
  spot,
  worstSpotError: worst,
  exactCells: spot.filter(s => s.dx === 0 && s.dy === 0).length,
};
