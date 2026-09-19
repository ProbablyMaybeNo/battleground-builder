const L = ctx.live, P = ctx.live.page, h = ctx.h;
const readout = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s+(\w+)/)?.[1] ?? null);
const probeBtn = async (name) => {
  const loc = P.getByRole('button', { name, exact: true });
  const n = await loc.count();
  return { name, count: n, visible: n === 1 ? await loc.isVisible() : false, pressed: n === 1 ? await loc.getAttribute('aria-pressed') : null };
};
const trace = [];
trace.push({ stage: 'start', camera: await readout() });

await h.ensurePanel('Camera panel');
await P.waitForTimeout(400);
trace.push({ stage: 'camera panel opened', camera: await readout(), topDown: await probeBtn('Top down'), reset: await probeBtn('Reset camera') });

const top = P.getByRole('button', { name: 'Top down', exact: true });
if (await top.count()) { await L.click(top); await P.waitForTimeout(600); }
trace.push({ stage: 'after Top down click', camera: await readout(), topDownPressed: (await probeBtn('Top down')).pressed });

const reset = P.getByRole('button', { name: 'Reset camera', exact: true });
if (await reset.count()) { await L.click(reset); await P.waitForTimeout(600); }
trace.push({ stage: 'after Reset camera click', camera: await readout(), topDownPressed: (await probeBtn('Top down')).pressed });

// Re-apply top down and leave it, then sample a grid of screen points to see how
// many land on the board in this view.
if (await top.count()) { await L.click(top); await P.waitForTimeout(600); }
await h.ensurePanelClosed('Camera panel');
await P.waitForTimeout(300);
trace.push({ stage: 'top down re-applied, panel closed', camera: await readout() });

const grid = [];
for (const sx of [560, 700, 840, 980]) {
  for (const sy of [260, 400, 540, 680]) {
    await P.mouse.move(sx, sy, { steps: 3 });
    await P.waitForTimeout(90);
    const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
    grid.push({ sx, sy, readout: t.replace(/\s+/g, ' ').trim(), onBoard: !/—/.test(t) });
  }
}
return { trace, onBoardCount: grid.filter(g => g.onBoard).length, grid };
