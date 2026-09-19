// M09-03 local calibration. Read-only: pointer moves only, no clicks on the canvas,
// no mission. The global least-squares mapping read ~0.5 inch low in x near the
// wall, so this measures the exact pixel where the floor() readout flips across
// each inch boundary around Building 01's interior wall, and fits a local linear
// mapping from those flips (1 px = 1/17.5 inch). It then re-runs a tight bracket
// test and the non-committal Window preview.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
if ((await readCamera()) !== 'TOP') return { aborted: 'camera is not TOP' };
// The pre-flight aborted before storing its state, so rebuild it here.
if (!ctx.vars.m0903) {
  const geo = await P.evaluate(() => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const s = b.structures.find(x => x.name === 'Building 01');
    const wall = b.elements.find(e => e.parentId === s.id && e.type === 'wall' && e.placement === 'interior' && e.floor === 1);
    return { hx: s.x, hy: s.y, wall };
  });
  if (!geo.wall || geo.wall.side !== 'north' || geo.wall.width !== 3) return { aborted: 'wall precondition differs', geo };
  const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
  if (!cal) return { aborted: 'global calibration not verified', check };
  const wx = geo.hx + geo.wall.x, wy = geo.hy + geo.wall.y;
  ctx.vars.m0903 = { cal, wx, wy, targets: { eastSlot: [wx + 1.2, wy + 0.1], westSlot: [wx - 1.2, wy + 0.1], wide: [wx + 0.9, wy + 0.1], centre: [wx, wy + 0.1] } };
}
const v = ctx.vars.m0903;
const readCell = async () => {
  const text = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const global = (X, Y) => coords.screenFor(v.cal, X - 0.5, Y - 0.5);
const { wx, wy } = v;

// Least-squares line value = a*px + c through boundary crossings.
const line = (pts) => {
  const n = pts.length, sp = pts.reduce((s, p) => s + p.px, 0), sv = pts.reduce((s, p) => s + p.value, 0);
  const spp = pts.reduce((s, p) => s + p.px * p.px, 0), spv = pts.reduce((s, p) => s + p.px * p.value, 0);
  const a = (n * spv - sp * sv) / (n * spp - sp * sp);
  return { a, c: (sv - a * sp) / n, n, residual: Math.max(...pts.map(p => Math.abs(a * p.px + (sv - a * sp) / n - p.value))) };
};
// Sweep one pixel at a time and record where the chosen readout axis changes.
const crossings = async (from, to, fixed, axis) => {
  const found = [];
  let prev = null;
  for (let px = from; px <= to; px++) {
    const [sx, sy] = axis === 0 ? [px, fixed] : [fixed, px];
    await P.mouse.move(sx, sy);
    await P.waitForTimeout(30);
    const cell = await readCell();
    const value = cell ? cell[axis] : null;
    if (prev !== null && value !== null && value === prev + 1) found.push({ px: px - 0.5, value });
    if (value !== null) prev = value;
  }
  return found;
};

// y: two columns, one over each outer slot, so a cross-term along x shows up.
const columns = [];
for (const X of [wx - 1.2, wx + 1.2]) {
  const top = global(X, wy - 1.4), bottom = global(X, wy + 1.4);
  const sx = Math.round((top.sx + bottom.sx) / 2);
  const pts = await crossings(Math.min(top.sy, bottom.sy), Math.max(top.sy, bottom.sy), sx, 1);
  if (pts.length < 2) return { aborted: 'too few y crossings at column ' + sx, pts };
  columns.push({ X, sx, ...line(pts), pts });
}
// Screen row for board Y at board X, interpolating between the two columns.
const syFor = (X, Y) => {
  const [A, B] = columns;
  const ya = (Y - A.c) / A.a, yb = (Y - B.c) / B.a;
  return Math.round(ya + (yb - ya) * (X - A.X) / (B.X - A.X));
};
const rowY = wy + 0.1;
const rowSy = syFor(wx, rowY);
const left = global(wx - 2.2, rowY), right = global(wx + 2.2, rowY);
const xpts = await crossings(left.sx, right.sx, rowSy, 0);
if (xpts.length < 2) return { aborted: 'too few x crossings', xpts };
const xline = { ...line(xpts), pts: xpts, row: rowSy };
const sxFor = (X) => Math.round((X - xline.c) / xline.a);
const at = (X, Y) => ({ sx: sxFor(X), sy: syFor(X, Y) });
out.columns = columns.map(c => ({ X: c.X, sx: c.sx, pxPerInch: +(1 / c.a).toFixed(3), residual: +c.residual.toFixed(3), crossings: c.pts.map(p => p.value + '@' + p.px) }));
out.xline = { row: rowSy, pxPerInch: +(1 / xline.a).toFixed(3), residual: +xline.residual.toFixed(3), crossings: xpts.map(p => p.value + '@' + p.px) };
out.globalVsLocal = Object.fromEntries(Object.entries(v.targets).map(([k, [X, Y]]) => [k, { global: global(X, Y), local: at(X, Y) }]));

// Tight bracket test on the target row: +/-0.15 inch either side of each boundary.
out.brackets = [];
for (const n of [7, 8, 9, 10]) for (const d of [-0.15, 0.15]) {
  const pt = at(n + d, rowY);
  await P.mouse.move(pt.sx, pt.sy, { steps: 3 }); await P.waitForTimeout(120);
  const got = await readCell();
  out.brackets.push({ X: n + d, want: Math.floor(n + d), got: got && got[0], ok: !!got && got[0] === Math.floor(n + d) && got[1] === Math.floor(rowY) });
}
for (const X of [wx - 1.2, wx + 1.2]) for (const d of [-0.15, 0.15]) {
  const pt = at(X, wy + d);
  await P.mouse.move(pt.sx, pt.sy, { steps: 3 }); await P.waitForTimeout(120);
  const got = await readCell();
  out.brackets.push({ X, Y: wy + d, want: Math.floor(wy + d), got: got && got[1], ok: !!got && got[1] === Math.floor(wy + d) });
}
out.bracketsOk = out.brackets.every(b => b.ok);
if (!out.bracketsOk) return { aborted: 'local bracket test failed', out };
v.local = { xline: { a: xline.a, c: xline.c }, columns: columns.map(c => ({ X: c.X, a: c.a, c: c.c })) };

// Non-committal preview at the east slot with the local mapping.
const HOST = 'Building 01';
const count = () => P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).elements.length);
const before = await count();
await h.ensurePanel('Structures panel'); await P.waitForTimeout(250);
await L.click(P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: HOST }).first()); await P.waitForTimeout(450);
out.interiorPressed = await P.locator('.inspector button').filter({ hasText: 'Inside building' }).getAttribute('aria-pressed');
out.floor1Pressed = await P.locator('.inspector').getByRole('button', { name: 'Select floor 1', exact: true }).getAttribute('aria-pressed');
await L.click(P.locator('.inspector button').filter({ hasText: /^\+?\s*Window$/ }).first()); await P.waitForTimeout(450);
out.previews = {};
for (const key of ['eastSlot', 'westSlot', 'centre']) {
  const pt = at(...v.targets[key]);
  await P.mouse.move(pt.sx, pt.sy, { steps: 8 }); await P.waitForTimeout(450);
  out.previews[key] = await P.evaluate(() => [...document.querySelectorAll('.scene-label')].map(el => (el.textContent || '').replace(/\s+/g, ' ').trim()).find(t => /CLICK TO PLACE|OUTSIDE BUILDING/.test(t)) ?? null);
}
await P.keyboard.press('Escape'); await P.waitForTimeout(500);
out.badgeAfterEscape = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());
out.elementsUnchanged = (await count()) === before;
out.ready = out.bracketsOk && Object.values(out.previews).every(t => /SNAPPED TO WALL/.test(t || '')) && out.badgeAfterEscape === 'SELECT' && out.elementsUnchanged && out.interiorPressed === 'true' && out.floor1Pressed === 'true';
return out;
