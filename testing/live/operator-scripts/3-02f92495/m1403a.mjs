// M14-03A - re-run of M14-03 (BLOCKED by my ambiguous summary locator). Fresh evidence for all
// three checks, using the Alpha units: Alpha Scout (16.5,22.5) -> Platform 01 cell 22,15;
// Alpha Trooper #2 (14.5,22.5) -> Woods 01 cell 21,6; Alpha Trooper #1 (12.5,22.5) -> river cell
// 15,5; Alpha Leader is the live-edit subject. Unit z/facing/stats are read from "Save setup".
// D3 (found in the M14-03 investigation): an empty-ground click selects the FIRST PLACED unit
// instead of clearing the selection, so "the vacated cell no longer selects the returned unit" is
// the removal instrument; token clicks select their own unit.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const roster = () => bp().locator('.deployment-roster button');
const unitSec = () => bp().locator('section[aria-label="Selected unit"]');
const state = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return {
  nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0] : null,
  readiness: a?.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() ?? null,
  items: a ? [...a.querySelectorAll('details[aria-label="Deployment readiness"] li')].map(l => l.textContent.trim()) : null,
  roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => (b.classList.contains('selected') ? '*' : '') + b.querySelector('small')?.textContent) : null,
  selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null,
  ghost: document.querySelector('[data-testid="unit-placement-preview"]')?.textContent ?? null,
  status: document.querySelector('.status-notice')?.textContent ?? null,
  unitFields: a ? [...a.querySelectorAll('section[aria-label="Selected unit"] input[type=number]')].map(i => i.getAttribute('aria-label') + '=' + i.value) : null,
  camera: (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null }; });
const hover = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(350); };
const clickAt = async (x, y) => { await hover(x, y); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); };
const selectRow = async (i) => { await L.click(roster().nth(i)); await P.waitForTimeout(300); };
const toReserve = async (i) => { await selectRow(i); await L.click(unitSec().locator('button', { hasText: /Return to reserve/ })); await P.waitForTimeout(400); };
const arm = async (i) => { await selectRow(i); await L.click(unitSec().locator('button', { hasText: /Arm placement/ })); await P.waitForTimeout(300); };
const saveSetup = async () => { const d = bp().locator('details').filter({ has: P.locator('summary', { hasText: /^Setup files$/ }) }); if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(250); } await L.click(d.locator('button', { hasText: /Save setup/ })); await P.waitForTimeout(500); };
const saved = () => P.evaluate(() => { const s = JSON.parse(localStorage.getItem('nexus.battle.setup.v1') || 'null'); return s ? s.units.map(u => ({ name: u.profileSnapshot.name, position: u.position, facing: u.facing, stats: u.stats })) : null; });
const statName = Object.fromEntries((await lib()).stats.map(s => [s.id, s.name]));
const named = (st) => Object.fromEntries(Object.entries(st || {}).map(([k, v]) => [statName[k] ?? k, v]));
const at = (list, n, x, y) => list?.find(u => u.name === n && u.position && u.position.x === x && u.position.y === y)?.position ?? null;
await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
const pre = await state();
if (pre.nav !== 'Deploy · 8/8' || pre.camera !== 'TOP' || !/Alpha Scout · Placed · 16.5, 22.5/.test(pre.roster[3])) return { aborted: 'precondition', pre };

L.startMission('M14-03A');

// ---- check 3 -----------------------------------------------------------------------
const c3 = {};
let r = await L.step('Select Team Alpha / Alpha Scout (16.5, 22.5), press "Return to reserve", then click its vacated cell with nothing armed', 'The unit leaves the board and readiness shows a model to place', async () => {
  c3.before = await state();
  await toReserve(3);
  c3.after = await state();
  await clickAt(16, 22);
  c3.click = await state();
});
L.observe(`Before: ${c3.before.nav}, "${c3.before.readiness}", row "${c3.before.roster[3]}". After Return to reserve: row "${c3.after.roster[3]}", ${c3.after.nav}, "${c3.after.readiness}" ${JSON.stringify(c3.after.items)}, status "${c3.after.status}". Clicking the vacated cell selected "${c3.click.selectedUnit}" (row marker ${JSON.stringify(c3.click.roster.map((x, i) => x.startsWith('*') ? i : null).filter(x => x !== null))}).`);
L.assess(3, (/Reserve$/.test(c3.after.roster[3]) && c3.after.status === 'Unit removed from the board.' && c3.before.nav === 'Deploy · 8/8' && c3.after.nav === 'Deploy · 7/8' && /Ready$/.test(c3.before.readiness) && /1 to check$/.test(c3.after.readiness) && c3.click.selectedUnit !== 'Alpha Scout') ? 'PASSED' : 'FAILED',
  `"Return to reserve" removes the unit from the board. Alpha Scout's row went "${c3.before.roster[3]}" -> "${c3.after.roster[3]}", and the status read "${c3.after.status}". Clicking its vacated cell did not select Alpha Scout. It selected "${c3.click.selectedUnit}", the first placed unit, which is defect D3's empty-ground behaviour, whereas a click on a present token selects that token's unit. So no Alpha Scout token remained there. Readiness updated from "${c3.before.readiness}" (${c3.before.nav}) to "${c3.after.readiness}" with ${JSON.stringify(c3.after.items)} (${c3.after.nav}).`);

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
r = await L.step('Arm Alpha Scout and click Platform 01 at cell 22,15; return both Alpha Troopers to reserve and deploy them on Woods 01 (21,6) and the river (15,5); Save setup and read the stored positions', 'The platform unit stores the platform\'s height; the woods and water units deploy at ground level', async () => {
  await arm(3); await hover(22, 15); c1.platGhost = (await state()).ghost; await clickAt(22, 15); c1.platRow = (await state()).roster[3];
  c1.ground = [];
  for (const [i, x, y, what] of [[2, 21, 6, 'woods'], [1, 15, 5, 'water']]) { await toReserve(i); await arm(i); await hover(x, y); const g = (await state()).ghost; await clickAt(x, y); c1.ground.push({ what, ghost: g, row: (await state()).roster[i] }); }
  await saveSetup(); c1.saveStatus = (await state()).status; c1.saved = await saved(); c1.final = await state();
});
c1.plat = at(c1.saved, 'Alpha Scout', 22.5, 15.5); c1.woods = at(c1.saved, 'Alpha Trooper', 21.5, 6.5); c1.water = at(c1.saved, 'Alpha Trooper', 15.5, 5.5);
L.observe(`Platform ghost "${c1.platGhost}", row "${c1.platRow}". Ground placements ${JSON.stringify(c1.ground)}. Save status "${c1.saveStatus}". Stored: platform ${JSON.stringify(c1.plat)}, woods ${JSON.stringify(c1.woods)}, water ${JSON.stringify(c1.water)}. Final ${c1.final.nav}, "${c1.final.readiness}".`);
L.assess(1, (c1.platGhost === 'Alpha ScoutCLICK TO DEPLOY' && JSON.stringify(c1.plat) === '{"x":22.5,"y":15.5,"z":1}' && c1.woods?.z === 0 && c1.water?.z === 0 && c1.ground.every(g => /CLICK TO DEPLOY$/.test(g.ghost) && /Placed/.test(g.row)) && c1.final.nav === 'Deploy · 8/8') ? 'PASSED' : 'FAILED',
  `A unit deploys onto a platform at its height. Over Platform 01, which is 1″ high at ground level, the ghost read "${c1.platGhost}", the click placed "${c1.platRow}", and the saved setup stores ${JSON.stringify(c1.plat)}, so z equals the platform height. Units also deploy onto woods and water: ${JSON.stringify(c1.ground.map(g => g.what + ': ' + g.ghost + ' -> ' + g.row))}. They store woods ${JSON.stringify(c1.woods)} and water ${JSON.stringify(c1.water)}, at ground level (ground layers are not platforms). Deployment ended "${c1.final.nav}", "${c1.final.readiness}". The blocked M14-03 also stored the road placement (10.5, 5.5, z 0).`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
const libBefore = JSON.stringify((await lib()).profiles.find(p => p.name === 'Alpha Leader'));
r = await L.step('Select Alpha Leader, open "Facing, stats & equipment", set Live facing 45, press "Rotate unit 90°", set Health 2, then Save setup', 'The live unit\'s facing and stat change; the library profile does not', async () => {
  await selectRow(0);
  const sum = unitSec().locator('summary', { hasText: /^Facing, stats/ });
  if (!(await sum.evaluate(s => s.parentElement.open))) { await L.click(sum); await P.waitForTimeout(300); }
  c2.f0 = (await state()).unitFields;
  await setValue(unitSec().locator('input[aria-label="Live facing"]'), 45); c2.f45 = (await state()).unitFields;
  await L.click(unitSec().locator('button', { hasText: /Rotate unit 90/ })); await P.waitForTimeout(300); c2.rot = (await state()).unitFields; c2.rotStatus = (await state()).status;
  await setValue(unitSec().locator('input[aria-label="Health"]'), 2); c2.hp = (await state()).unitFields; c2.hpStatus = (await state()).status;
  await saveSetup(); c2.saved = (await saved())?.find(u => u.name === 'Alpha Leader');
});
const libAfter = JSON.stringify((await lib()).profiles.find(p => p.name === 'Alpha Leader'));
const fv = (f, l) => (f || []).find(x => x.startsWith(l + '='))?.split('=')[1];
L.observe(`Live facing ${fv(c2.f0, 'Live facing')} -> ${fv(c2.f45, 'Live facing')} (typed) -> ${fv(c2.rot, 'Live facing')} (Rotate 90°, status "${c2.rotStatus}"); Health ${fv(c2.f0, 'Health')} -> ${fv(c2.hp, 'Health')} (status "${c2.hpStatus}"). Saved Alpha Leader facing ${c2.saved?.facing}, stats ${JSON.stringify(named(c2.saved?.stats))}. Library profile byte-identical: ${libBefore === libAfter}.`);
L.assess(2, (fv(c2.f0, 'Live facing') === '0' && fv(c2.f45, 'Live facing') === '45' && fv(c2.rot, 'Live facing') === '135' && fv(c2.hp, 'Health') === '2' && c2.saved?.facing === 135 && named(c2.saved?.stats).Health === 2 && libBefore === libAfter) ? 'PASSED' : 'FAILED',
  `Live facing, Rotate unit 90° and the per-stat fields change the unit. Alpha Leader's Live facing went ${fv(c2.f0, 'Live facing')} -> ${fv(c2.f45, 'Live facing')} when typed, then to ${fv(c2.rot, 'Live facing')} with Rotate unit 90° ("${c2.rotStatus}"). Health went ${fv(c2.f0, 'Health')} -> ${fv(c2.hp, 'Health')} ("${c2.hpStatus}"). The saved setup stores facing ${c2.saved?.facing} and stats ${JSON.stringify(named(c2.saved?.stats))}. The library profile stays unchanged: Alpha Leader in IndexedDB is byte-identical before and after (${libBefore === libAfter}), with Health ${named(JSON.parse(libAfter).stats).Health}.`);

// ---- observation step: D3 ------------------------------------------------------------------
const d3 = {};
r = await L.step('Observation (defect D3): with Alpha Trooper selected, click Bravo Scout\'s token on the platform (20,15), then click empty ground at (30,12) and at (25,33)', 'Record what token clicks and empty-ground clicks select', async () => {
  await selectRow(1); await clickAt(20, 15); d3.token = (await state()).selectedUnit;
  await selectRow(1); await clickAt(30, 12); d3.empty1 = (await state()).selectedUnit;
  await selectRow(1); await clickAt(25, 33); d3.empty2 = (await state()).selectedUnit;
});
L.observe(`Token click on Bravo Scout selected "${d3.token}". Empty-ground clicks at 30,12 and 25,33 (starting from Alpha Trooper selected) selected "${d3.empty1}" and "${d3.empty2}" - the first placed unit - instead of clearing the selection.`);

out.c1 = { platGhost: c1.platGhost, plat: c1.plat, woods: c1.woods, water: c1.water, ground: c1.ground, final: [c1.final.nav, c1.final.readiness] };
out.c2 = { f0: fv(c2.f0, 'Live facing'), f45: fv(c2.f45, 'Live facing'), rot: fv(c2.rot, 'Live facing'), hp: fv(c2.hp, 'Health'), saved: c2.saved && { facing: c2.saved.facing, health: named(c2.saved.stats).Health }, libSame: libBefore === libAfter, rotStatus: c2.rotStatus, hpStatus: c2.hpStatus };
out.c3 = { after: [c3.after.roster[3], c3.after.nav, c3.after.readiness, c3.after.status], click: c3.click.selectedUnit };
out.d3 = d3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
