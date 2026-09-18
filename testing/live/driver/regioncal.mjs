// Read-only regional calibration over a board rectangle. Measures the exact pixels
// where the floor() coordinate readout flips along two rows (x crossings) and two
// columns (y crossings), fits x = a*sx + b*sy + c and y = d*sx + e*sy + f by least
// squares on those crossings, and verifies every integer boundary inside the
// region at +/-0.2 inch. Stores the mapping in ctx.vars.region.
// Input: ctx.vars.regionSpec = { x0, x1, y0, y1 } (board inches).
const L = ctx.live, P = ctx.live.page;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const spec = ctx.vars.regionSpec;
if (!spec) return { aborted: 'set ctx.vars.regionSpec first' };
const cam = await P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
if (cam !== 'TOP') return { aborted: 'camera is ' + cam };
const mode = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());
if (mode !== 'SELECT') return { aborted: 'mode is ' + mode };
const out = { spec };
const readCell = async () => {
  const text = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const g = ctx.vars.m0903?.cal ?? (await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1)).cal;
if (!g) return { aborted: 'no global calibration' };
const global = (X, Y) => coords.screenFor(g, X - 0.5, Y - 0.5);
const valueAt = async (sx, sy, axis) => { await P.mouse.move(sx, sy); await P.waitForTimeout(25); const c = await readCell(); return c ? c[axis] : null; };

// Coarse 4 px walk, then bisect each bracket down to one pixel.
const crossings = async (from, to, fixed, axis) => {
  const pos = (px) => axis === 0 ? [px, fixed] : [fixed, px];
  const found = [];
  let prevPx = from, prev = await valueAt(...pos(from), axis);
  for (let px = from + 4; px <= to; px += 4) {
    const val = await valueAt(...pos(px), axis);
    if (prev !== null && val !== null && val > prev) {
      let lo = prevPx, hi = px, loVal = prev;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; const mv = await valueAt(...pos(mid), axis); if (mv === loVal) lo = mid; else hi = mid; }
      const hiVal = await valueAt(...pos(hi), axis);
      if (hiVal === loVal + 1) found.push(axis === 0 ? { sx: hi - 0.5, sy: fixed, value: hiVal } : { sx: fixed, sy: hi - 0.5, value: hiVal });
    }
    if (val !== null) { prev = val; prevPx = px; }
  }
  return found;
};
const solve3 = (pts) => {
  let n = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0, Syy = 0, Sv = 0, Sxv = 0, Syv = 0;
  for (const p of pts) { n++; Sx += p.sx; Sy += p.sy; Sxx += p.sx * p.sx; Sxy += p.sx * p.sy; Syy += p.sy * p.sy; Sv += p.value; Sxv += p.sx * p.value; Syv += p.sy * p.value; }
  const m = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, n]], r = [Sxv, Syv, Sv];
  const det = (q) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
  const D = det(m);
  const coef = [0, 1, 2].map(c => det(m.map((row, i) => row.map((v, j) => j === c ? r[i] : v))) / D);
  const residual = Math.max(...pts.map(p => Math.abs(coef[0] * p.sx + coef[1] * p.sy + coef[2] - p.value)));
  return { coef, residual };
};

const xPts = [], yPts = [];
for (const Y of [spec.y0 + 0.5, spec.y1 - 0.5]) {
  const a = global(spec.x0 - 0.5, Y), b = global(spec.x1 + 0.5, Y);
  xPts.push(...await crossings(Math.min(a.sx, b.sx), Math.max(a.sx, b.sx), Math.round((a.sy + b.sy) / 2), 0));
}
for (const X of [spec.x0 + 0.5, spec.x1 - 0.5]) {
  const a = global(X, spec.y0 - 0.5), b = global(X, spec.y1 + 0.5);
  yPts.push(...await crossings(Math.min(a.sy, b.sy), Math.max(a.sy, b.sy), Math.round((a.sx + b.sx) / 2), 1));
}
if (xPts.length < 4 || yPts.length < 4) return { aborted: 'too few crossings', xPts, yPts };
const fx = solve3(xPts), fy = solve3(yPts);
out.fit = { x: { coef: fx.coef, residual: +fx.residual.toFixed(3), n: xPts.length }, y: { coef: fy.coef, residual: +fy.residual.toFixed(3), n: yPts.length } };
const [a, b, c] = fx.coef, [d, e, f] = fy.coef, det = a * e - b * d;
const at = (X, Y) => ({ sx: Math.round(((X - c) * e - b * (Y - f)) / det), sy: Math.round((a * (Y - f) - (X - c) * d) / det) });

out.brackets = [];
const midY = (spec.y0 + spec.y1) / 2, midX = (spec.x0 + spec.x1) / 2;
for (let n = Math.ceil(spec.x0 + 0.5); n <= Math.floor(spec.x1 - 0.5); n++) for (const Y of [spec.y0 + 0.5, spec.y1 - 0.5]) for (const dd of [-0.2, 0.2]) {
  const pt = at(n + dd, Y); await P.mouse.move(pt.sx, pt.sy, { steps: 2 }); await P.waitForTimeout(90);
  const got = await readCell(); out.brackets.push({ X: n + dd, Y, got, ok: !!got && got[0] === Math.floor(n + dd) && got[1] === Math.floor(Y) });
}
for (let n = Math.ceil(spec.y0 + 0.5); n <= Math.floor(spec.y1 - 0.5); n++) for (const X of [spec.x0 + 0.5, spec.x1 - 0.5]) for (const dd of [-0.2, 0.2]) {
  const pt = at(X, n + dd); await P.mouse.move(pt.sx, pt.sy, { steps: 2 }); await P.waitForTimeout(90);
  const got = await readCell(); out.brackets.push({ X, Y: n + dd, got, ok: !!got && got[1] === Math.floor(n + dd) && got[0] === Math.floor(X) });
}
out.failed = out.brackets.filter(x => !x.ok);
out.ok = out.failed.length === 0;
out.probes = out.brackets.length;
if (out.ok) ctx.vars.region = { spec, x: fx.coef, y: fy.coef };
delete out.brackets;
return out;
