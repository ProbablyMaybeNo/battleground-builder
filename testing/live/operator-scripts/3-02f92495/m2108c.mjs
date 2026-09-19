// M21-08 continuation (after interaction 5, whose deployment clicks at x = 2 fell under the Battle panel, which covers the canvas to
// about sx 572, so both units stayed in Reserve). Deploy Designer Striker at 10,5 (east end of Roads 01) and Warden at 31,11, then
// preview the same westward path through the woods/road overlap to 5.5, 5.5 with both profiles "Add costs" and then "Highest cost once".
if (!L.active || L.active.id !== 'M21-08' || L.active.interactions.length !== 5) return { aborted: 'M21-08 not at interaction 5', n: L.active?.interactions?.length };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const out = {};
const SP = () => P.locator('section[aria-label="Spatial gameplay"]');
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(450); return 'pressed'; };
const gFill = async (loc, v) => { if (!(await gv(loc))) return 'unavailable'; await setValue(loc, v); return 'set'; };
const gOpt = async (loc, want) => { if (!(await gv(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => want(x)); if (!o) return 'no matching option in ' + JSON.stringify(opts.map(x => x.t)); await loc.selectOption(o.v); await P.waitForTimeout(350); return 'chosen ' + o.t; };
const openSum = async (scope, text) => { const loc = scope.locator('summary'); const k = await loc.count(); for (let i = 0; i < k; i++) { const s = loc.nth(i); if (((await s.textContent()) ?? '').trim() === text && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } } return false; };
const preview = () => P.evaluate(() => [...(document.querySelector('section[aria-label="Spatial gameplay"] [aria-label="Movement preview"]')?.querySelectorAll('p') ?? [])].map(p => p.textContent));
const profileRead = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Spatial gameplay"]'); const v = l => s?.querySelector(`[aria-label="${l}"]`); return { item: v('Terrain item')?.selectedOptions[0]?.textContent, priority: v('Terrain priority')?.value, cost: v('Terrain movementCost')?.value, stacking: v('Terrain stacking')?.selectedOptions[0]?.textContent }; });
const setProfile = async (want, fields) => { const r = [await gOpt(SP().locator('select[aria-label="Terrain item"]'), want)]; await openSum(SP(), 'Terrain behavior'); for (const [l, v] of fields) r.push(l + ' ' + (typeof v === 'number' ? await gFill(SP().locator(`input[aria-label="${l}"]`), v) : await gOpt(SP().locator(`select[aria-label="${l}"]`), o => o.v === v))); r.push(JSON.stringify(await profileRead())); return r; };
const road = o => o.t.startsWith('Roads 01'), woods = o => o.t.startsWith('Woods 02');

const c6 = {};
await L.step('Deploy view: Designer Striker at 10,5 and Designer Warden at 31,11; select Designer Striker; Rules & play > Advanced movement and terrain checks: confirm Roads 01 and Woods 02 are priority 3 / cost 2; set both "Add costs" and Preview movement to 5.5, 5.5, 0; set both "Highest cost once" and Preview again', '"Terrain stacking" changes the movement cost where same-priority terrain overlaps', async () => {
  const nav = bp().locator('nav[aria-label="Battle setup views"] button');
  if ((await nav.count()) >= 2 && (await nav.first().getAttribute('aria-pressed')) !== 'true') { await L.click(nav.first()); await P.waitForTimeout(400); }
  const roster = bp().locator('.deployment-roster button'); const rtexts = await roster.evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  c6.deploy = [];
  for (const [prof, x, y] of [['Designer Striker', 10, 5], ['Designer Warden', 31, 11]]) { const i = rtexts.findIndex(t => t.includes(prof)); if (i < 0 || !(await roster.nth(i).isVisible())) { c6.deploy.push(prof + ': no row'); continue; } await L.click(roster.nth(i)); await P.waitForTimeout(300); const arm = await gBtn(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = coords.screenFor(ctx.vars.cal36, x, y); c6.deploy.push(`${prof}: arm ${arm} at sx ${s.sx}`); if (arm === 'pressed') { await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); } }
  c6.roster = await roster.evaluateAll(b => b.map(x => x.textContent.trim().replace(/\s+/g, ' ')));
  const si = c6.roster.findIndex(t => t.includes('Designer Striker')); if (si >= 0 && await roster.nth(si).isVisible()) { await L.click(roster.nth(si)); await P.waitForTimeout(300); }
  if ((await nav.count()) >= 2) { await L.click(nav.nth(1)); await P.waitForTimeout(500); }
  await openSum(bp(), 'Advanced movement and terrain checks');
  await openSum(SP(), 'Interactive terrain');
  c6.roadAdd = await setProfile(road, [['Terrain stacking', 'add']]);
  c6.woodsAdd = await setProfile(woods, [['Terrain stacking', 'add']]);
  await openSum(SP(), 'Move selected unit');
  c6.unit = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Spatial gameplay"] p.hint')].map(p => p.textContent).find(t => /: [\d.]+, [\d.]+, height/.test(t)) ?? null);
  c6.dest = [await gFill(SP().locator('input[aria-label="Destination X"]'), 5.5), await gFill(SP().locator('input[aria-label="Destination Y"]'), 5.5), await gFill(SP().locator('input[aria-label="Destination Z"]'), 0)];
  c6.p1 = await gBtn(SP().locator('button', { hasText: /^Preview movement$/ })); c6.add = await preview();
  await openSum(SP(), 'Interactive terrain');
  c6.roadMax = await setProfile(road, [['Terrain stacking', 'max']]);
  c6.woodsMax = await setProfile(woods, [['Terrain stacking', 'max']]);
  await openSum(SP(), 'Move selected unit');
  c6.p2 = await gBtn(SP().locator('button', { hasText: /^Preview movement$/ })); c6.max = await preview();
});
L.observe(`Deploy ${JSON.stringify(c6.deploy)}; roster ${JSON.stringify(c6.roster)}. Roads 01 ${JSON.stringify(c6.roadAdd)}; Woods 02 ${JSON.stringify(c6.woodsAdd)}. Unit "${c6.unit}"; destination ${JSON.stringify(c6.dest)}. Both "Add costs": ${c6.p1} -> ${JSON.stringify(c6.add)}. Both "Highest cost once" (${JSON.stringify(c6.roadMax)}; ${JSON.stringify(c6.woodsMax)}): ${c6.p2} -> ${JSON.stringify(c6.max)}.`);
out.c6 = c6;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
out.diagnostics = L.active.errors;
return out;
