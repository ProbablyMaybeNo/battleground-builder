// M20-04 part A - Designer journey authoring: new blank 24 x 24 board, two buildings by drag, an Objective marker, then a new stat,
// two profiles, two teams and a mechanic, all through the UI. Names are new ("Designer ..."); no existing QA content is used.
// Guarded helpers only: every control is resolved (count === 1, visible) before it is used; option values come from rendered options.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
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
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M20-04');

// I1: leave the battle, new blank board, Top down camera.
const c1 = {};
await L.step('Back to board editor (leaving the reference battle); Board panel > "New board · dimensions": Width 24, Depth 24, "Create blank board"; Camera panel > Top down', 'A new blank 24 x 24 board in the editor, seen from the top', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  c1.left = await ui(); c1.boardBefore = await board();
  await h.ensurePanel('Board panel'); await P.waitForTimeout(500);
  c1.open = await openSum(panel(), 'New board · dimensions');
  c1.width = await gSet(panel().locator('input[aria-label="Width"]'), 24); c1.depth = await gSet(panel().locator('input[aria-label="Depth"]'), 24);
  c1.create = await gClick(panel().locator('button', { hasText: /Create blank board/ })); await P.waitForTimeout(800);
  c1.after = await ui(); c1.board = await board();
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  c1.top = await gClick(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(400);
  c1.readouts = (await ui()).readouts;
});
L.observe(`Left battle: ${JSON.stringify(c1.left)} (editor board then ${c1.boardBefore?.name} ${c1.boardBefore?.width}x${c1.boardBefore?.depth}, ${c1.boardBefore?.structures?.length} structures). New board section opened ${c1.open}; Width ${c1.width}, Depth ${c1.depth}; Create blank board ${c1.create}: ${JSON.stringify(c1.after)}; board ${JSON.stringify(c1.board)}. Top down ${c1.top}; readouts "${c1.readouts}".`);
if (c1.board?.width !== 24 || c1.board?.structures?.length !== 0) return { stop: 'no blank board', c1 };

// Calibration (mouse moves and readout reads only; no app state changes).
const res = await coords.calibrateVerified(P, [[4, 4], [12, 12], [20, 20]], 1);
out.cal = { ok: res.check?.ok, worst: res.check?.worstError, samples: res.check?.sampleCount, reason: res.check?.reason ?? null };
if (!res.cal || !res.check?.ok) return { stop: 'calibration failed', out, c1 };
ctx.vars.cal20 = res.cal;

// I2: two buildings by drag, an Objective marker by held press.
const c2 = {};
await L.step('Structures panel > Structure types: Building; drag on the board from 3,3 to 7,6 and from 15,15 to 19,18; Objects panel > Add: Objective; hold at cell 10,10; then Select mode', 'Two buildings and an objective are authored on the new board', async () => {
  await h.ensurePanel('Structures panel'); await P.waitForTimeout(400); await h.typesTab(); await P.waitForTimeout(300);
  const types = panel().locator('button[aria-pressed]');
  const texts = await types.evaluateAll(b => b.map(x => x.textContent.trim()));
  const idx = texts.findIndex(t => /^Building\b/.test(t)); c2.typeText = texts[idx] ?? null;
  c2.type = idx >= 0 ? await gClick(types.nth(idx)) : 'no Building type in ' + JSON.stringify(texts);
  c2.mode = (await ui()).badge;
  await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(400);
  c2.label1 = await drag([3.5, 3.5], [7.5, 6.5]); c2.after1 = (await board()).structures.length;
  c2.label2 = await drag([15.5, 15.5], [19.5, 18.5]); c2.after2 = (await board()).structures.length;
  await h.ensurePanel('Objects panel'); await P.waitForTimeout(400);
  const objPanel = P.locator('aside[id^="workspace-panel-"]').filter({ has: P.locator('nav[aria-label="Object views"]') });
  const add = objPanel.locator('nav[aria-label="Object views"] button').filter({ hasText: /^Add$/ });
  if ((await g(add)) && (await add.getAttribute('aria-pressed')) !== 'true') { await L.click(add); await P.waitForTimeout(300); }
  const picks = objPanel.locator('button.catalog-pick'); const ptexts = await picks.evaluateAll(b => b.map(x => x.textContent.trim()));
  const oi = ptexts.findIndex(t => /^Objective/.test(t)); c2.objPick = oi >= 0 ? await gClick(picks.nth(oi)) : 'no Objective pick in ' + JSON.stringify(ptexts);
  c2.objMode = (await ui()).badge;
  await h.ensurePanelClosed('Objects panel'); await P.waitForTimeout(400);
  c2.objLabel = await hold([10.5, 10.5]);
  c2.select = await gClick(P.locator('button[title="Select (V)"]'));
  c2.board = await board(); c2.ui = await ui();
});
L.observe(`Building type "${c2.typeText}" ${c2.type}; mode ${c2.mode}. Drag 1 preview "${c2.label1}" -> ${c2.after1} structures; drag 2 preview "${c2.label2}" -> ${c2.after2}. Objective pick ${c2.objPick} (mode ${c2.objMode}); hold preview "${c2.objLabel}". Select ${c2.select}. Board ${JSON.stringify(c2.board)}; ${JSON.stringify(c2.ui)}.`);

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

out.c1 = c1; out.c2 = c2; out.c3 = c3; out.c4 = c4;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
