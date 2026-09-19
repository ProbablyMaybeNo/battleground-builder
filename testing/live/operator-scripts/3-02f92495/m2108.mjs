// M21-08 - Spatial panel sub-options. Source: SpatialPanel.tsx (unit = battle.selectedId; "Move selected unit": Destination X/Y/Z,
// "Destination surface" sets Destination Z to a floor/platform height, "Preview movement" -> "Legal|Blocked path · distance · cost";
// "Range and visibility": Sight target, Maximum range, "Range origin" center|base, "Sight sampling" silhouette|center, "Check visibility"
// -> "Visible|Obstructed · In range|Out of range · d″ · cover n%"; "Interactive terrain" > Terrain item > "Terrain stacking" max|add).
// Setup "Imported battle" (M21-09): Designer Striker 31.5,11.5, Designer Warden 31.5,16.5 (5 in apart, 1 in bases).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const SP = () => P.locator('section[aria-label="Spatial gameplay"]');
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(450); return 'pressed'; };
const gFill = async (loc, v) => { if (!(await gv(loc))) return 'unavailable'; await setValue(loc, v); return 'set'; };
const gOpt = async (loc, want) => { if (!(await gv(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => want(x)); if (!o) return 'no matching option in ' + JSON.stringify(opts.map(x => x.t)); await loc.selectOption(o.v); await P.waitForTimeout(350); return 'chosen ' + o.t; };
const openSum = async (scope, text) => { const loc = scope.locator('summary'); const k = await loc.count(); for (let i = 0; i < k; i++) { const s = loc.nth(i); if (((await s.textContent()) ?? '').trim() === text && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } } return false; };
const read = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Spatial gameplay"]'); if (!s) return null; const v = l => s.querySelector(`[aria-label="${l}"]`)?.value ?? null; return { unit: [...s.querySelectorAll('p.hint')].map(p => p.textContent).find(t => /height/.test(t)) ?? null, dest: [v('Destination X'), v('Destination Y'), v('Destination Z')], preview: [...(s.querySelector('[aria-label="Movement preview"]')?.querySelectorAll('p') ?? [])].map(p => p.textContent), sight: [...(s.querySelector('[aria-label="Visibility result"]')?.querySelectorAll('p') ?? [])].map(p => p.textContent), surfaceOptions: [...(s.querySelector('select[aria-label="Destination surface"]')?.options ?? [])].map(o => o.textContent).slice(0, 12), stacking: s.querySelector('select[aria-label="Terrain stacking"]')?.selectedOptions[0]?.textContent ?? null }; });
const selectUnit = async (name) => { const nav = bp().locator('nav[aria-label="Battle setup views"] button'); if ((await nav.count()) >= 2 && (await nav.first().getAttribute('aria-pressed')) !== 'true') { await L.click(nav.first()); await P.waitForTimeout(400); } const roster = bp().locator('.deployment-roster button'); const t = await roster.evaluateAll(b => b.map(x => x.textContent)); const i = t.findIndex(x => x.includes(name)); if (i < 0 || !(await roster.nth(i).isVisible())) return 'no row'; await L.click(roster.nth(i)); await P.waitForTimeout(400); if ((await nav.count()) >= 2) { await L.click(nav.nth(1)); await P.waitForTimeout(500); } await openSum(bp(), 'Advanced movement and terrain checks'); return 'selected'; };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'BATTLE SETUP') return { aborted: 'precondition', pre };

L.startMission('M21-08');

const c1 = {};
await L.step('Select Designer Warden; Rules & play > Advanced movement and terrain checks > Move selected unit: Destination 20.5, 15.5, 0 (on Platform 01) and Preview movement; then choose Platform 01\'s top in "Destination surface" and Preview movement again (no Confirm)', '"Destination surface" changes the movement preview (Range origin is tested in interaction 2)', async () => {
  c1.select = await selectUnit('Designer Warden');
  c1.start = await read();
  c1.fields = [await gFill(SP().locator('input[aria-label="Destination X"]'), 20.5), await gFill(SP().locator('input[aria-label="Destination Y"]'), 15.5), await gFill(SP().locator('input[aria-label="Destination Z"]'), 0)];
  c1.p0 = await gBtn(SP().locator('button', { hasText: /^Preview movement$/ })); c1.at0 = await read();
  c1.surface = await gOpt(SP().locator('select[aria-label="Destination surface"]'), o => o.t.startsWith('Platform 01 '));
  c1.afterSurface = await read();
  c1.p1 = await gBtn(SP().locator('button', { hasText: /^Preview movement$/ })); c1.at1 = await read();
});
L.observe(`Select ${c1.select}; unit "${c1.start?.unit}"; surfaces ${JSON.stringify(c1.start?.surfaceOptions)}. Destination fields ${JSON.stringify(c1.fields)}; Preview at z 0 ${c1.p0}: dest ${JSON.stringify(c1.at0?.dest)} -> ${JSON.stringify(c1.at0?.preview)}. Destination surface ${c1.surface}: dest ${JSON.stringify(c1.afterSurface?.dest)}. Preview ${c1.p1}: ${JSON.stringify(c1.at1?.preview)}.`);

const c2 = {};
await L.step('Range and visibility: Sight target Designer Striker, Maximum range 4.5; Check visibility with Range origin Center, then with Base edge', '"Range origin" changes the visibility result', async () => {
  await openSum(SP(), 'Range and visibility');
  c2.target = await gOpt(SP().locator('select[aria-label="Sight target"]'), o => o.t.startsWith('Designer Striker'));
  c2.range = await gFill(SP().locator('input[aria-label="Maximum range"]'), 4.5);
  c2.center = await gOpt(SP().locator('select[aria-label="Range origin"]'), o => o.v === 'center');
  c2.chk1 = await gBtn(SP().locator('button', { hasText: /^Check visibility$/ })); c2.r1 = (await read())?.sight;
  c2.base = await gOpt(SP().locator('select[aria-label="Range origin"]'), o => o.v === 'base');
  c2.chk2 = await gBtn(SP().locator('button', { hasText: /^Check visibility$/ })); c2.r2 = (await read())?.sight;
});
L.observe(`Sight target ${c2.target}; Maximum range ${c2.range}. Origin ${c2.center}: ${c2.chk1} -> ${JSON.stringify(c2.r1)}. Origin ${c2.base}: ${c2.chk2} -> ${JSON.stringify(c2.r2)}.`);

const c3 = {};
await L.step('Movement settings: Per-move allowance 20; move Designer Warden to 22.5, 12.5, 0 (just south-west of Building 08\'s corner) with Preview and Confirm movement; then check visibility to Designer Striker (range 20, origin Center) with Sight sampling Silhouette samples, then Center; then Interactive terrain: Terrain item Rivers / lakes 01, set Terrain stacking "Highest cost once" then "Add costs" and read it back', '"Sight sampling" and "Terrain stacking" options change the visibility and terrain results', async () => {
  await openSum(SP(), 'Movement settings');
  c3.allowance = await gFill(SP().locator('input[aria-label="Per-move allowance"]'), 20);
  c3.fields = [await gFill(SP().locator('input[aria-label="Destination X"]'), 22.5), await gFill(SP().locator('input[aria-label="Destination Y"]'), 12.5), await gFill(SP().locator('input[aria-label="Destination Z"]'), 0)];
  c3.preview = await gBtn(SP().locator('button', { hasText: /^Preview movement$/ })); c3.pv = (await read())?.preview;
  c3.confirm = await gBtn(SP().locator('button', { hasText: /^Confirm movement$/ })); await P.waitForTimeout(500);
  c3.unit = (await read())?.unit;
  await openSum(SP(), 'Range and visibility');
  c3.target = await gOpt(SP().locator('select[aria-label="Sight target"]'), o => o.t.startsWith('Designer Striker'));
  c3.range = await gFill(SP().locator('input[aria-label="Maximum range"]'), 20);
  c3.origin = await gOpt(SP().locator('select[aria-label="Range origin"]'), o => o.v === 'center');
  c3.sil = await gOpt(SP().locator('select[aria-label="Sight sampling"]'), o => o.v === 'silhouette');
  c3.chk1 = await gBtn(SP().locator('button', { hasText: /^Check visibility$/ })); c3.r1 = (await read())?.sight;
  c3.cen = await gOpt(SP().locator('select[aria-label="Sight sampling"]'), o => o.v === 'center');
  c3.chk2 = await gBtn(SP().locator('button', { hasText: /^Check visibility$/ })); c3.r2 = (await read())?.sight;
  await openSum(SP(), 'Interactive terrain');
  c3.item = await gOpt(SP().locator('select[aria-label="Terrain item"]'), o => o.t.startsWith('Rivers / lakes 01'));
  await openSum(SP(), 'Terrain behavior');
  c3.max = await gOpt(SP().locator('select[aria-label="Terrain stacking"]'), o => o.v === 'max'); c3.readMax = (await read())?.stacking;
  c3.add = await gOpt(SP().locator('select[aria-label="Terrain stacking"]'), o => o.v === 'add'); c3.readAdd = (await read())?.stacking;
  c3.profile = await P.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('nexus.battle.setup.v1')); const b = s.board.structures.find(x => x.name === 'Rivers / lakes 01'); return b ? s.spatial?.profiles?.[b.id] ?? null : null; } catch { return null; } });
});
L.observe(`Per-move allowance ${c3.allowance}; destination ${JSON.stringify(c3.fields)}; Preview ${c3.preview} -> ${JSON.stringify(c3.pv)}; Confirm movement ${c3.confirm}; unit "${c3.unit}". Sight target ${c3.target}, range ${c3.range}, ${c3.origin}. ${c3.sil}: ${c3.chk1} -> ${JSON.stringify(c3.r1)}. ${c3.cen}: ${c3.chk2} -> ${JSON.stringify(c3.r2)}. Terrain item ${c3.item}; stacking ${c3.max} (reads "${c3.readMax}") then ${c3.add} (reads "${c3.readAdd}"); setup storage profile ${JSON.stringify(c3.profile)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
