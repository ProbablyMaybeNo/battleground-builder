const P = ctx.live.page;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs?v=2');
const readCell = async () => {
  const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = t.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? { bx: Number(m[1]), by: Number(m[2]) } : null;
};
const cal = await coords.calibrate(P);
if (!cal) return { calibrated: false };
// How far off is the mapping across the board, and is the error a constant offset?
const errors = [];
for (const [bx, by] of [[5, 5], [10, 20], [18, 18], [25, 8], [30, 30], [12, 28]]) {
  const pt = coords.screenFor(cal, bx, by);
  await P.mouse.move(pt.sx, pt.sy, { steps: 4 });
  await P.waitForTimeout(140);
  const got = await readCell();
  errors.push({ requested: { bx, by }, got, point: pt, dx: got ? got.bx - bx : null, dy: got ? got.by - by : null });
}
// Measure pixels-per-inch directly, as a cross-check on the solved coefficients.
const scale = [];
for (const [sx, sy] of [[600, 400], [608, 400], [600, 408]]) {
  await P.mouse.move(sx, sy, { steps: 3 });
  await P.waitForTimeout(120);
  scale.push({ sx, sy, cell: await readCell() });
}
return {
  calibrated: true,
  xCoef: cal.xCoef,
  yCoef: cal.yCoef,
  samplesUsed: cal.samples.map(s => ({ sx: s.sx, sy: s.sy, bx: s.bx, by: s.by })),
  sampleCount: cal.sampleCount,
  errors,
  meanDx: errors.filter(e => e.dx !== null).reduce((a, e) => a + e.dx, 0) / errors.length,
  meanDy: errors.filter(e => e.dy !== null).reduce((a, e) => a + e.dy, 0) / errors.length,
  scale,
};
