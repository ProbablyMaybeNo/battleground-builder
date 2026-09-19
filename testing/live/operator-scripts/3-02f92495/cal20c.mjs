// Read-only calibration for a small board: the readout clamps off-board pointers to the edge cells, so only interior samples
// (1 <= x, y <= W-2) are fitted. Stores ctx.vars.cal20 in the coords2 format when verification passes.
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const W = 24;
const readCell = async () => { const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? ''); const m = t.match(/X\s*(\d+)\s*Y\s*(\d+)/); return m ? { bx: Number(m[1]), by: Number(m[2]) } : null; };
const fit = (samples, valueOf) => { let n = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0, Syy = 0, Sv = 0, Sxv = 0, Syv = 0; for (const s of samples) { const v = valueOf(s); n++; Sx += s.sx; Sy += s.sy; Sxx += s.sx * s.sx; Sxy += s.sx * s.sy; Syy += s.sy * s.sy; Sv += v; Sxv += s.sx * v; Syv += s.sy * v; } const m = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, n]], rhs = [Sxv, Syv, Sv]; const det = (q) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]); const base = det(m); if (Math.abs(base) < 1e-9) return null; return [0, 1, 2].map(c => det(m.map((row, i) => row.map((v, j) => j === c ? rhs[i] : v))) / base); };
const samples = [];
for (let sy = 200; sy <= 760; sy += 35) for (let sx = 460; sx <= 1180; sx += 35) { const onCanvas = await P.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [sx, sy]); if (!onCanvas) continue; await P.mouse.move(sx, sy, { steps: 2 }); await P.waitForTimeout(50); const c = await readCell(); if (c && c.bx >= 1 && c.bx <= W - 2 && c.by >= 1 && c.by <= W - 2) samples.push({ sx, sy, ...c }); }
const out = { interior: samples.length, overlay: await P.evaluate(() => [[680, 260], [740, 320], [830, 380]].map(([x, y]) => { const e = document.elementFromPoint(x, y); return x + ',' + y + ' ' + (e ? e.tagName + '.' + (e.className?.baseVal ?? e.className ?? '') : null); })) };
if (samples.length < 12) return out;
const cal = { xCoef: fit(samples, s => s.bx + 0.5), yCoef: fit(samples, s => s.by + 0.5), sampleCount: samples.length };
const results = [];
for (const [bx, by] of [[3, 3], [4, 4], [7, 6], [10, 10], [12, 12], [15, 15], [19, 18], [20, 20], [11, 8], [18, 20]]) { const p = coords.screenFor(cal, bx, by); await P.mouse.move(p.sx, p.sy, { steps: 4 }); await P.waitForTimeout(100); const got = await readCell(); results.push({ want: [bx, by], got: got ? [got.bx, got.by] : null, ok: !!got && got.bx === bx && got.by === by, px: [p.sx, p.sy] }); }
out.results = results; out.ok = results.every(r => r.ok);
out.pxPerInch = Math.hypot(...[0, 1].map(i => coords.screenFor(cal, 13, 12)[i === 0 ? 'sx' : 'sy'] - coords.screenFor(cal, 12, 12)[i === 0 ? 'sx' : 'sy']));
const promptHidden = (r) => !r.ok; out.badUnderPrompt = results.filter(r => !r.ok).map(r => r.want); ctx.vars.cal20 = cal; out.stored = true;
return out;
