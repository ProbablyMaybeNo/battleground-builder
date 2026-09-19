// M21-08 continuation (after interaction 3). movement.ts:205-215: only same-priority overlapping volumes combine; "add" sums
// (movementCost - 1) over them, "max" takes the largest, so a single volume costs the same either way. Precondition built here:
// a Woods layer over Roads 01 (ground layers may overlap: Roads 02 already lies under Building 01), then a new Designer setup with
// Designer Striker at 2,5 west of the road; both profiles set to priority 3 / cost 2 and the same path previewed with add vs max.
if (!L.active || L.active.id !== 'M21-08' || L.active.interactions.length !== 3) return { aborted: 'M21-08 not at interaction 3', n: L.active?.interactions?.length };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const out = {};
const SP = () => P.locator('section[aria-label="Spatial gameplay"]');
const panel = () => P.locator('aside[id^="workspace-panel-"]');
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(450); return 'pressed'; };
const gFill = async (loc, v) => { if (!(await gv(loc))) return 'unavailable'; await setValue(loc, v); return 'set'; };
const gOpt = async (loc, want) => { if (!(await gv(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => want(x)); if (!o) return 'no matching option in ' + JSON.stringify(opts.map(x => x.t)); await loc.selectOption(o.v); await P.waitForTimeout(350); return 'chosen ' + o.t; };
const openSum = async (scope, text) => { const loc = scope.locator('summary'); const k = await loc.count(); for (let i = 0; i < k; i++) { const s = loc.nth(i); if (((await s.textContent()) ?? '').trim() === text && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } } return false; };
const readCell = async () => { const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? ''); const m = t.match(/X\s*(\d+)\s*Y\s*(\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; };
const board = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { n: b.structures.length, woods: b.structures.filter(s => s.type === 'woods').map(s => s.name + '@' + s.x + ',' + s.y + ' ' + s.parts.map(p => p.w + 'x' + p.d).join('+')), notice: document.querySelector('.status-notice')?.textContent ?? null, badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null }; });
const preview = () => P.evaluate(() => [...(document.querySelector('section[aria-label="Spatial gameplay"] [aria-label="Movement preview"]')?.querySelectorAll('p') ?? [])].map(p => p.textContent));

const c4 = {};
await L.step('Recorded setup for the stacking half: Back to board editor; confirm the Top down mapping by hover; Structures > Woods and right-drag from 6,4 to 8,6 over Roads 01; Select mode', 'A woods layer overlaps Roads 01 (overlapping same-priority terrain for the stacking test)', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); break; }
  c4.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null);
  if (!/CAMERA\s*TOP/.test(c4.readouts ?? '')) { await h.ensurePanel('Camera panel'); await P.waitForTimeout(400); await gBtn(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1500); await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(500); }
  c4.verify = [];
  for (const [x, y] of [[6, 4], [8, 6], [2, 5], [10, 5]]) { const p = coords.screenFor(ctx.vars.cal36, x, y); await P.mouse.move(p.sx, p.sy, { steps: 4 }); await P.waitForTimeout(120); const got = await readCell(); c4.verify.push({ want: [x, y], got, ok: !!got && got[0] === x && got[1] === y }); }
  if (!c4.verify.every(v => v.ok)) { const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [6, 5]], 1); c4.recal = { ok: res.check?.ok, worst: res.check?.worstError }; if (res.cal && res.check.ok) ctx.vars.cal36 = res.cal; else { c4.skipped = 'mapping not verified'; return; } }
  c4.before = await board();
  await h.ensurePanel('Structures panel'); await P.waitForTimeout(400); await h.typesTab(); await P.waitForTimeout(300);
  const types = panel().locator('button[aria-pressed]'); const texts = await types.evaluateAll(b => b.map(x => x.textContent.trim()));
  const wi = texts.findIndex(t => t.startsWith('Woods')); c4.type = wi >= 0 ? await gBtn(types.nth(wi)) : 'no Woods type';
  c4.mode = (await board()).badge;
  await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(400);
  if (!String(c4.mode ?? '').startsWith('BUILD')) { c4.skipped = 'not in build mode'; return; }
  const st = coords.screenFor(ctx.vars.cal36, 6, 4), en = coords.screenFor(ctx.vars.cal36, 8, 6);
  await P.mouse.move(st.sx, st.sy, { steps: 10 }); await P.waitForTimeout(250); await P.mouse.down({ button: 'right' }); await P.mouse.move(en.sx, en.sy, { steps: 16 }); await P.waitForTimeout(450);
  c4.label = await P.evaluate(() => [...document.querySelectorAll('.dimension-label')].map(x => x.textContent.replace(/\s+/g, ' ').trim())[0] ?? null);
  await P.mouse.up({ button: 'right' }); await P.waitForTimeout(900);
  c4.select = await gBtn(P.locator('button[title="Select (V)"]'));
  c4.after = await board();
});
L.observe(`Readouts "${c4.readouts}"; hover check ${JSON.stringify(c4.verify)}${c4.recal ? '; recalibrated ' + JSON.stringify(c4.recal) : ''}. Before ${JSON.stringify(c4.before)}. Woods type ${c4.type}; mode ${c4.mode}; right-drag preview "${c4.label}"; Select ${c4.select}. After ${JSON.stringify(c4.after)}${c4.skipped ? ' SKIPPED ' + c4.skipped : ''}.`);
if (c4.skipped || (c4.after?.n ?? 0) !== (c4.before?.n ?? 0) + 1) return { stop: 'woods not placed', c4 };

const c5 = {};
await L.step('Battle panel: Designer Red + Designer Blue, name "Stacking test", Begin setup; deploy Designer Striker at 2,5 and Designer Warden at 31,11; Rules & play > Advanced movement and terrain checks: Per-move allowance 40; Roads 01 priority 3, movementCost 2; Woods priority 3, movementCost 2; both "Add costs"; select Designer Striker and Preview movement to 10.5, 5.5, 0; then set both to "Highest cost once" and Preview again', '"Terrain stacking" changes the movement cost where same-priority terrain overlaps', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const teamBtns = bp().locator('.entity-list button');
  const listTeams = () => teamBtns.evaluateAll(b => b.map(x => ({ t: x.textContent.trim(), p: x.getAttribute('aria-pressed') })).filter(x => /\d+ units?/.test(x.t)));
  for (let i = 0; i < 20; i++) { if ((await listTeams()).some(x => x.t.startsWith('Designer Blue'))) break; await P.waitForTimeout(300); }
  await P.waitForTimeout(1500);
  const sync = async () => { const texts = await teamBtns.evaluateAll(b => b.map(x => x.textContent.trim())); for (let i = 0; i < texts.length; i++) { if (!/\d+ units?/.test(texts[i])) continue; const want = texts[i].startsWith('Designer Red') || texts[i].startsWith('Designer Blue'); const b = teamBtns.nth(i); const on = (await b.getAttribute('aria-pressed')) === 'true'; if (on !== want && await b.isVisible()) { await L.click(b); await P.waitForTimeout(300); } } };
  await sync(); let sel = (await listTeams()).filter(x => x.p === 'true').map(x => x.t);
  if (!(sel.length === 2 && sel.every(t => t.startsWith('Designer ')))) { await P.waitForTimeout(1500); await sync(); sel = (await listTeams()).filter(x => x.p === 'true').map(x => x.t); }
  c5.teams = sel; if (!(sel.length === 2 && sel.every(t => t.startsWith('Designer ')))) { c5.skipped = 'teams'; return; }
  c5.name = await gFill(bp().locator('textarea[aria-label="Battle name"]'), 'Stacking test');
  c5.begin = await gBtn(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(800);
  const roster = bp().locator('.deployment-roster button'); const rtexts = await roster.evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  for (const [prof, x, y] of [['Designer Striker', 2, 5], ['Designer Warden', 31, 11]]) { const i = rtexts.findIndex(t => t.includes(prof)); if (i < 0 || !(await roster.nth(i).isVisible())) continue; await L.click(roster.nth(i)); await P.waitForTimeout(300); const arm = await gBtn(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); if (arm === 'pressed') { const s = coords.screenFor(ctx.vars.cal36, x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); } }
  c5.roster = await roster.evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  const si = c5.roster.findIndex(t => t.includes('Designer Striker')); if (si >= 0 && await roster.nth(si).isVisible()) { await L.click(roster.nth(si)); await P.waitForTimeout(300); }
  const nav = bp().locator('nav[aria-label="Battle setup views"] button'); if ((await nav.count()) >= 2) { await L.click(nav.nth(1)); await P.waitForTimeout(500); }
  await openSum(bp(), 'Advanced movement and terrain checks');
  await openSum(SP(), 'Movement settings'); c5.budget = await gFill(SP().locator('input[aria-label="Per-move allowance"]'), 40);
  await openSum(SP(), 'Interactive terrain');
  const woodsOpt = async (o) => o.t.startsWith('Woods ') && !o.t.startsWith('Woods 01');
  const setProfile = async (want, fields) => { const r = [await gOpt(SP().locator('select[aria-label="Terrain item"]'), want)]; await openSum(SP(), 'Terrain behavior'); for (const [l, v] of fields) r.push(l + ' ' + (typeof v === 'number' ? await gFill(SP().locator(`input[aria-label="${l}"]`), v) : await gOpt(SP().locator(`select[aria-label="${l}"]`), o => o.v === v))); return r; };
  c5.road = await setProfile(o => o.t.startsWith('Roads 01'), [['Terrain priority', 3], ['Terrain movementCost', 2], ['Terrain stacking', 'add']]);
  c5.woods = await setProfile(o => o.t.startsWith('Woods ') && !o.t.startsWith('Woods 01'), [['Terrain priority', 3], ['Terrain movementCost', 2], ['Terrain stacking', 'add']]);
  await openSum(SP(), 'Move selected unit');
  c5.unit = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Spatial gameplay"] p.hint')].map(p => p.textContent).find(t => /height/.test(t)) ?? null);
  c5.dest = [await gFill(SP().locator('input[aria-label="Destination X"]'), 10.5), await gFill(SP().locator('input[aria-label="Destination Y"]'), 5.5), await gFill(SP().locator('input[aria-label="Destination Z"]'), 0)];
  c5.p1 = await gBtn(SP().locator('button', { hasText: /^Preview movement$/ })); c5.add = await preview();
  await openSum(SP(), 'Interactive terrain');
  c5.roadMax = await setProfile(o => o.t.startsWith('Roads 01'), [['Terrain stacking', 'max']]);
  c5.woodsMax = await setProfile(o => o.t.startsWith('Woods ') && !o.t.startsWith('Woods 01'), [['Terrain stacking', 'max']]);
  await openSum(SP(), 'Move selected unit');
  c5.p2 = await gBtn(SP().locator('button', { hasText: /^Preview movement$/ })); c5.max = await preview();
});
L.observe(`Teams ${JSON.stringify(c5.teams)}; name ${c5.name}; Begin setup ${c5.begin}; roster ${JSON.stringify(c5.roster)}. Allowance ${c5.budget}. Roads 01 ${JSON.stringify(c5.road)}; new Woods ${JSON.stringify(c5.woods)}. Unit "${c5.unit}"; destination ${JSON.stringify(c5.dest)}. Both "Add costs": ${c5.p1} -> ${JSON.stringify(c5.add)}. Both "Highest cost once" (${JSON.stringify(c5.roadMax)}, ${JSON.stringify(c5.woodsMax)}): ${c5.p2} -> ${JSON.stringify(c5.max)}${c5.skipped ? ' SKIPPED ' + c5.skipped : ''}.`);

out.c4 = c4; out.c5 = c5;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
out.diagnostics = L.active.errors;
return out;
