// M20-04 part A3 (continuation after interaction 2, whose type lookup missed "Building3″ per floor" and was skipped by the guard): build, library, mechanic.
// screenFor already adds half an inch, so cells are passed as integers. The 24 x 24 board's mapping is
// ctx.vars.cal20 (interior on-canvas samples; the empty-board prompt hides stale readouts in Select mode). Build mode hides the
// prompt, so the target cells are re-verified by hover after the Building type is armed, and nothing is dragged unless all match.
if (!L.active || L.active.id !== 'M20-04' || L.active.interactions.length !== 4) return { aborted: 'M20-04 not at interaction 4', active: L.active?.id, n: L.active?.interactions?.length };
if (!ctx.vars.cal20) return { aborted: 'no cal20' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const out = {};
const panel = () => P.locator('aside[id^="workspace-panel-"]');
const g = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gClick = async (loc) => { if (!(await g(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(400); return 'pressed'; };
const gSet = async (loc, v) => { if (!(await g(loc))) return 'unavailable'; await setValue(loc, v); return 'set'; };
const gPick = async (loc, text) => { if (!(await g(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => x.t === text); if (!o) return 'no option ' + text; await loc.selectOption(o.v); await P.waitForTimeout(300); return 'chosen ' + text; };
const openSum = async (scope, text) => { const loc = scope.locator('summary'); const n = await loc.count(); for (let i = 0; i < n; i++) { const s = loc.nth(i); if (((await s.textContent()) ?? '').trim() === text && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } } return false; };
const board = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { name: b.name, width: b.width, depth: b.depth, structures: b.structures.map(s => ({ id: s.id.slice(0, 8), name: s.name, type: s.type, x: s.x, y: s.y, parts: s.parts.map(p => `${p.x},${p.y} ${p.w}x${p.d}`).join(' '), floors: s.floors })), markers: b.markers.map(m => ({ id: m.id.slice(0, 8), name: m.name, type: m.type, x: m.x, y: m.y, w: m.w, d: m.d })) }; });
const ui = () => P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, badge: document.querySelector('.mode-badge')?.textContent?.trim(), notice: document.querySelector('.status-notice')?.textContent ?? null, readouts: document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null }));
const scr = (x, y) => coords.screenFor(ctx.vars.cal20, x, y);
const drag = async (a, b) => { const s = scr(a[0], a[1]), e = scr(b[0], b[1]); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(250); await P.mouse.down(); await P.mouse.move(e.sx, e.sy, { steps: 16 }); await P.waitForTimeout(400); const label = await P.evaluate(() => [...document.querySelectorAll('.dimension-label')].map(x => x.textContent.replace(/\s+/g, ' ').trim())[0] ?? null); await P.mouse.up(); await P.waitForTimeout(800); return label; };
const hold = async (c) => { const s = scr(c[0], c[1]); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(250); await P.mouse.down(); await P.mouse.move(s.sx + 1, s.sy, { steps: 2 }); await P.waitForTimeout(450); const label = await P.evaluate(() => [...document.querySelectorAll('.dimension-label')].map(x => x.textContent.replace(/\s+/g, ' ').trim())[0] ?? null); await P.mouse.up(); await P.waitForTimeout(800); return label; };
// I2 (retry): Top down again (interaction 4's left drags orbited the camera), recalibrate on interior on-canvas samples, then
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

if (c2.skipped || (c2.board?.structures?.length ?? 0) < 2 || (c2.board?.markers?.length ?? 0) < 1) return { stop: 'board authoring incomplete', c2 };
// I3: stat, two profiles, two teams in the Library.
const c3 = {};
const D = () => P.locator('dialog.authoring-dialog[open]');
const dSave = async () => { const r = await gClick(dialogButton('Save')); await P.waitForTimeout(700); const alert = await P.evaluate(() => document.querySelector('dialog.authoring-dialog[open] [role="alert"]')?.textContent ?? null); if (!alert && (await D().count()) === 1) await gClick(dialogButton('Close')); await P.waitForTimeout(500); return r + (alert ? ' ALERT ' + alert : ''); };
await L.step('Library panel: Stats > New Stat "Designer Vigour" (1–10), Save; Units > New Unit "Designer Striker" (Designer Vigour 4) and "Designer Warden" (Designer Vigour 5), Save each; Teams > New Team "Designer Red" (Designer Striker x1) and "Designer Blue" (Designer Warden x1), Save each', 'A new stat, two profiles and two teams are authored in the library', async () => {
  await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
  c3.stats = await gClick(cat('Stats'));
  c3.newStat = await gClick(P.locator('button[aria-label="New Stat"]')); await P.waitForTimeout(400);
  c3.statFields = [await gSet(D().locator('textarea[aria-label="Stat name"]'), 'Designer Vigour'), await gSet(D().locator('input[aria-label="Minimum"]'), 1), await gSet(D().locator('input[aria-label="Maximum"]'), 10)];
  c3.statSave = await dSave();
  c3.units = await gClick(cat('Units'));
  c3.profiles = [];
  for (const [name, v] of [['Designer Striker', 4], ['Designer Warden', 5]]) {
    const o = { name, open: await gClick(P.locator('button[aria-label="New Unit"]')) }; await P.waitForTimeout(400);
    o.fields = [await gSet(D().locator('textarea[aria-label="Profile name"]'), name), await gSet(D().locator('input[aria-label="Designer Vigour"]'), v)];
    o.save = await dSave(); c3.profiles.push(o);
  }
  c3.teams = await gClick(cat('Teams'));
  c3.teamRows = [];
  for (const [name, prof] of [['Designer Red', 'Designer Striker'], ['Designer Blue', 'Designer Warden']]) {
    const o = { name, open: await gClick(P.locator('button[aria-label="New Team"]')) }; await P.waitForTimeout(500);
    o.fields = [await gSet(D().locator('textarea[aria-label="Team name"]'), name), await gClick(D().locator('button', { hasText: /^Add unit profile$/ }))];
    const sel = D().locator('select[aria-label^="Team profile"]'); o.profile = await gPick(sel, prof);
    o.quantity = await P.evaluate(() => document.querySelector('dialog.authoring-dialog[open] input[aria-label^="Quantity"]')?.value ?? null);
    o.save = await dSave(); c3.teamRows.push(o);
  }
  const doc = await lib();
  const stat = doc.stats.find(s => s.name === 'Designer Vigour');
  c3.stored = { stat: stat ? { id: stat.id, min: stat.min, max: stat.max } : null, profiles: doc.profiles.filter(p => /^Designer /.test(p.name)).map(p => ({ id: p.id, name: p.name, vigour: stat ? p.stats[stat.id] : null })), teams: doc.teams.filter(t => /^Designer /.test(t.name)).map(t => ({ id: t.id, name: t.name, roster: (t.roster ?? t.units ?? []).map(r => (doc.profiles.find(p => p.id === r.profileId)?.name ?? r.profileId) + ' x' + (r.quantity ?? r.count)) })) };
});
L.observe(`Stat: ${c3.stats}/${c3.newStat} ${JSON.stringify(c3.statFields)} save ${c3.statSave}. Profiles: ${JSON.stringify(c3.profiles)}. Teams: ${JSON.stringify(c3.teamRows)}. Stored in the library: ${JSON.stringify(c3.stored)}.`);

// I4: a mechanic in the Mechanics lab.
const c4 = {};
await L.step('Mechanics panel > "+ New mechanic": name "Designer check", Die sides 6, Dice count 2, Combine dice sum, Goal at least (>=), Target number 7; Save mechanic', 'A new mechanic is authored and saved', async () => {
  await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);
  const lib2 = P.locator('section[aria-label="Mechanics library"]');
  const nb = lib2.locator('button', { hasText: /New mechanic/ }); c4.open = await gClick(nb); await P.waitForTimeout(600);
  c4.fields = [await gSet(D().locator('textarea[aria-label="Mechanic name"]'), 'Designer check'), await gSet(D().locator('input[aria-label="Die sides"]'), 6), await gSet(D().locator('input[aria-label="Dice count"]'), 2)];
  const comb = D().locator('select[aria-label="Combine dice"]'); c4.combine = (await g(comb)) ? await comb.evaluate(e => [...e.options].map(o => o.value + '=' + o.textContent)) : 'unavailable';
  if (await g(comb)) { await comb.selectOption('sum'); await P.waitForTimeout(300); }
  const goal = D().locator('select[aria-label="Goal"]'); c4.goals = (await g(goal)) ? await goal.evaluate(e => [...e.options].map(o => o.value + '=' + o.textContent)) : 'unavailable';
  if (await g(goal)) { await goal.selectOption('>='); await P.waitForTimeout(300); }
  c4.target = await gSet(D().locator('input[aria-label="Target number"]'), 7);
  c4.save = await gClick(D().locator('button', { hasText: /^\s*Save mechanic\s*$/ })); await P.waitForTimeout(1200);
  c4.dialog = await P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); return d ? { title: d.getAttribute('aria-label'), status: [...d.querySelectorAll('[role="status"]')].map(p => p.textContent.trim()), alert: d.querySelector('[role="alert"]')?.textContent ?? null } : null; });
  if (c4.dialog) { const x = D().locator('header button.icon-button'); c4.close = await gClick(x); await P.waitForTimeout(500); }
  c4.stored = await P.evaluate(() => new Promise((resolve) => { const r = indexedDB.open('nexus.simulation.v1'); r.onsuccess = () => { const db = r.result; const q = db.transaction('mechanics').objectStore('mechanics').getAll(); q.onsuccess = () => { db.close(); const m = q.result.map(x => x.value ?? x).find(x => x.name === 'Designer check'); resolve(m ? { id: m.id, sides: m.sides, count: m.count, mode: m.mode, goal: m.goal, target: m.target } : null); }; }; }));
});
L.observe(`New mechanic ${c4.open}; fields ${JSON.stringify(c4.fields)}; Combine dice options ${JSON.stringify(c4.combine)}; Goal options ${JSON.stringify(c4.goals)}; target ${c4.target}; Save mechanic ${c4.save}; dialog after save ${JSON.stringify(c4.dialog)}${c4.close ? '; closed ' + c4.close : ''}. Stored ${JSON.stringify(c4.stored)}.`);

out.c2 = c2; out.c3 = c3; out.c4 = c4;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
