s = open('m2004d.mjs', encoding='utf8').read()
i2 = s.index("// I2: two buildings by drag")
i3 = s.index("\nif (c2.skipped ||")
new_i2 = r"""// I2 (retry): Top down again (interaction 4's left drags orbited the camera), recalibrate on interior on-canvas samples, then
// build with right-button drags (BoardScene: build = button 2, button 0 = pick). The Objective from interaction 4 stays.
const c2 = {};
await L.step('Camera panel > Top down (the view had been orbited); recalibrate by hover; Structures panel > Structure types: Building; right-button drag on the board from 3,3 to 7,6 and from 17,17 to 20,20; then Select mode', 'Two buildings are authored on the new board beside the Objective', async () => {
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  c2.top = await gClick(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1500);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(800);
  const readCell = async () => { const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? ''); const m = t.match(/X\s*(\d+)\s*Y\s*(\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; };
  const fit = (samples, valueOf) => { let n = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0, Syy = 0, Sv = 0, Sxv = 0, Syv = 0; for (const q of samples) { const v = valueOf(q); n++; Sx += q.sx; Sy += q.sy; Sxx += q.sx * q.sx; Sxy += q.sx * q.sy; Syy += q.sy * q.sy; Sv += v; Sxv += q.sx * v; Syv += q.sy * v; } const m = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, n]], rhs = [Sxv, Syv, Sv]; const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]); const base = det(m); if (Math.abs(base) < 1e-9) return null; return [0, 1, 2].map(c => det(m.map((row, i) => row.map((v, j) => j === c ? rhs[i] : v))) / base); };
  const samples = [];
  for (let sy = 200; sy <= 760; sy += 35) for (let sx = 460; sx <= 1180; sx += 35) { const onCanvas = await P.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [sx, sy]); if (!onCanvas) continue; await P.mouse.move(sx, sy, { steps: 2 }); await P.waitForTimeout(50); const c = await readCell(); if (c && c[0] >= 1 && c[0] <= 22 && c[1] >= 1 && c[1] <= 22) samples.push({ sx, sy, bx: c[0], by: c[1] }); }
  c2.samples = samples.length;
  if (samples.length < 12) { c2.skipped = 'too few samples'; return; }
  ctx.vars.cal20 = { xCoef: fit(samples, q => q.bx + 0.5), yCoef: fit(samples, q => q.by + 0.5), sampleCount: samples.length };
  c2.verify = [];
  for (const [x, y] of [[3, 3], [7, 6], [17, 17], [20, 20], [13, 10], [8, 18]]) { const p = scr(x, y); await P.mouse.move(p.sx, p.sy, { steps: 4 }); await P.waitForTimeout(120); const got = await readCell(); c2.verify.push({ want: [x, y], got, ok: !!got && got[0] === x && got[1] === y }); }
  if (!c2.verify.every(v => v.ok)) { c2.skipped = 'mapping not verified'; return; }
  await h.ensurePanel('Structures panel'); await P.waitForTimeout(400); await h.typesTab(); await P.waitForTimeout(300);
  const types = panel().locator('button[aria-pressed]');
  const texts = await types.evaluateAll(b => b.map(x => x.textContent.trim()));
  const idx = texts.findIndex(t => t.startsWith('Building')); c2.typeText = texts[idx] ?? null;
  c2.type = idx >= 0 ? await gClick(types.nth(idx)) : 'no Building type';
  c2.mode = (await ui()).badge;
  await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(400);
  if (!String(c2.mode ?? '').startsWith('BUILD')) { c2.skipped = 'not in build mode'; return; }
  const rdrag = async (a, b) => { const st = scr(a[0], a[1]), en = scr(b[0], b[1]); await P.mouse.move(st.sx, st.sy, { steps: 10 }); await P.waitForTimeout(250); await P.mouse.down({ button: 'right' }); await P.mouse.move(en.sx, en.sy, { steps: 16 }); await P.waitForTimeout(450); const label = await P.evaluate(() => [...document.querySelectorAll('.dimension-label')].map(x => x.textContent.replace(/\s+/g, ' ').trim())[0] ?? null); await P.mouse.up({ button: 'right' }); await P.waitForTimeout(900); return label; };
  c2.label1 = await rdrag([3, 3], [7, 6]); c2.after1 = (await board()).structures.length;
  c2.label2 = await rdrag([17, 17], [20, 20]); c2.after2 = (await board()).structures.length;
  c2.select = await gClick(P.locator('button[title="Select (V)"]'));
  c2.board = await board(); c2.ui = await ui();
});
L.observe(`Top down ${c2.top}; ${c2.samples} interior samples; hover check ${JSON.stringify(c2.verify)}${c2.skipped ? ' SKIPPED: ' + c2.skipped : ''}. Building type "${c2.typeText}" ${c2.type}; mode ${c2.mode}. Right-drag 1 preview "${c2.label1}" -> ${c2.after1} structures; right-drag 2 preview "${c2.label2}" -> ${c2.after2}. Select ${c2.select}. Board ${JSON.stringify(c2.board)}; ${JSON.stringify(c2.ui)}.`);
"""
s = s[:i2] + new_i2 + s[i3:]
a = "L.active.interactions.length !== 3) return { aborted: 'M20-04 not at interaction 3'"
assert a in s
s = s.replace(a, "L.active.interactions.length !== 4) return { aborted: 'M20-04 not at interaction 4'")
open('m2004e.mjs', 'w', encoding='utf8').write(s)
print('ok')
