// M14-03 - Elevated deployment and live unit edits (QA Battle One, all 8 units placed).
// Source (deployment.ts placementPosition): z = elevation(platform) + platform.height when the base
// is fully supported by a platform, else 0 (woods/water/road are ground layers). The setup's unit
// positions, facing and stats are read from the panel's own "Save setup" output
// (localStorage nexus.battle.setup.v1) - there is no on-screen elevation readout.
// Platform 01 [18..23)x[14..17) height 1; Woods 01 [19..23)x[4..8); water [12..17)x[4..7);
// road [5..11)x[4..7). Roster order: 0 Alpha Leader ... 4 Bravo Leader, 5-6 Bravo Trooper, 7 Bravo Scout.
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
const saved = () => P.evaluate(() => { const s = JSON.parse(localStorage.getItem('nexus.battle.setup.v1') || 'null'); return s ? s.units.map(u => ({ id: u.id, name: u.profileSnapshot.name, position: u.position, facing: u.facing, stats: u.stats })) : null; });
const statName = Object.fromEntries((await lib()).stats.map(s => [s.id, s.name]));
const named = (st) => Object.fromEntries(Object.entries(st || {}).map(([k, v]) => [statName[k] ?? k, v]));
await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
const pre = await state();
if (pre.nav !== 'Deploy · 8/8' || pre.camera !== 'TOP') return { aborted: 'precondition', pre };

L.startMission('M14-03');

// ---- check 3 first: Return to reserve (it also frees units for check 1) ------------------------
const c3 = {};
let r = await L.step('Select Team Bravo / Bravo Scout (16.5, 25.5), press "Return to reserve", then click its former cell with nothing armed', 'The unit leaves the board and readiness shows a model to place', async () => {
  c3.before = await state();
  await toReserve(7);
  c3.after = await state();
  await clickAt(16, 25);
  c3.clickEmpty = await state();
});
L.observe(`Before: nav ${c3.before.nav}, readiness "${c3.before.readiness}". After Return to reserve: roster[7] "${c3.after.roster[7]}", nav ${c3.after.nav}, readiness "${c3.after.readiness}" ${JSON.stringify(c3.after.items)}, status "${c3.after.status}". Clicking the vacated cell selected ${JSON.stringify(c3.clickEmpty.selectedUnit)}.`);
L.assess(3, (/Reserve$/.test(c3.after.roster[7]) && c3.before.nav === 'Deploy · 8/8' && c3.after.nav === 'Deploy · 7/8' && /Ready$/.test(c3.before.readiness) && /1 to check$/.test(c3.after.readiness) && c3.after.items.includes('Place every model before starting the battle.') && c3.clickEmpty.selectedUnit === null) ? 'PASSED' : 'FAILED',
  `"Return to reserve" removed Bravo Scout from the board: its row changed from "${c3.before.roster[7]}" to "${c3.after.roster[7]}", the status read "${c3.after.status}", and clicking its former cell with nothing armed hit no token (selected unit ${JSON.stringify(c3.clickEmpty.selectedUnit)}). Readiness updated from "${c3.before.readiness}" (${c3.before.nav}) to "${c3.after.readiness}" with ${JSON.stringify(c3.after.items)} (${c3.after.nav}).`);

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
r = await L.step('Arm Bravo Scout and click Platform 01 at cell 20,15; then Save setup and read the unit\'s stored position', 'The unit deploys on the platform at the platform\'s height (z = 1)', async () => {
  await arm(7); await hover(20, 15); c1.ghost = (await state()).ghost;
  await clickAt(20, 15); c1.placed = await state();
  await saveSetup(); c1.saved = await saved();
});
c1.scout = c1.saved?.find(u => u.name === 'Bravo Scout');
L.observe(`Ghost over the platform: "${c1.ghost}". Roster "${c1.placed.roster[7]}", status after save "${(await state()).status}". Stored Bravo Scout position ${JSON.stringify(c1.scout?.position)}.`);
r = await L.step('Return Bravo Trooper (14.5, 25.5), Bravo Trooper (12.5, 25.5) and Bravo Leader (10.5, 25.5) to reserve and redeploy them on Woods 01 (20,5), the river (13,5) and Roads 01 (10,5); Save setup', 'Units deploy onto woods, water and road at ground level', async () => {
  c1.ground = [];
  for (const [i, x, y, what] of [[6, 20, 5, 'woods'], [5, 13, 5, 'water'], [4, 10, 5, 'road']]) {
    await toReserve(i); await arm(i); await hover(x, y); const g = (await state()).ghost; await clickAt(x, y);
    c1.ground.push({ what, ghost: g, row: (await state()).roster[i] });
  }
  await saveSetup(); c1.saved2 = await saved(); c1.final = await state();
});
const pos = (n, x, y) => c1.saved2?.find(u => u.name === n && u.position && u.position.x === x && u.position.y === y)?.position ?? null;
c1.woods = pos('Bravo Trooper', 20.5, 5.5); c1.water = pos('Bravo Trooper', 13.5, 5.5); c1.road = pos('Bravo Leader', 10.5, 5.5);
L.observe(`Ground-layer placements ${JSON.stringify(c1.ground)}. Stored positions: woods ${JSON.stringify(c1.woods)}, water ${JSON.stringify(c1.water)}, road ${JSON.stringify(c1.road)}; platform scout still ${JSON.stringify(c1.saved2?.find(u => u.name === 'Bravo Scout')?.position)}. Final nav ${c1.final.nav}, readiness "${c1.final.readiness}".`);
L.assess(1, (c1.ghost === 'Bravo ScoutCLICK TO DEPLOY' && JSON.stringify(c1.scout?.position) === '{"x":20.5,"y":15.5,"z":1}'
  && c1.woods?.z === 0 && c1.water?.z === 0 && c1.road?.z === 0 && c1.ground.every(g => /CLICK TO DEPLOY$/.test(g.ghost) && /Placed/.test(g.row)) && c1.final.nav === 'Deploy · 8/8') ? 'PASSED' : 'FAILED',
  `A unit deploys onto a platform at its height. Over Platform 01 the ghost read "${c1.ghost}", the click placed Bravo Scout ("${c1.placed.roster[7]}"), and the saved setup stores ${JSON.stringify(c1.scout?.position)}: z = 1, the platform's height (Platform 01 is 1″ high at ground level). It also deploys onto woods, water and road: each ghost read CLICK TO DEPLOY (${JSON.stringify(c1.ground.map(g => g.what + ': ' + g.ghost))}), and the units stored woods ${JSON.stringify(c1.woods)}, water ${JSON.stringify(c1.water)} and road ${JSON.stringify(c1.road)}. Ground layers are not platforms, so these sit at z 0. Deployment ended "${c1.final.nav}", "${c1.final.readiness}".`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
const libBefore = JSON.stringify((await lib()).profiles.find(p => p.name === 'Alpha Leader'));
r = await L.step('Select Alpha Leader, open "Facing, stats & equipment", set Live facing 45, press "Rotate unit 90°", set Health 2, then Save setup', 'The live unit\'s facing and stat change; the library profile does not', async () => {
  await selectRow(0);
  const d = unitSec().locator('details').filter({ has: P.locator('summary', { hasText: /^Facing, stats/ }) }).first();
  if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); }
  c2.fields0 = (await state()).unitFields;
  await setValue(unitSec().locator('input[aria-label="Live facing"]'), 45); c2.f45 = (await state()).unitFields;
  await L.click(unitSec().locator('button', { hasText: /Rotate unit 90/ })); await P.waitForTimeout(300); c2.rot = (await state()).unitFields;
  await setValue(unitSec().locator('input[aria-label="Health"]'), 2); c2.hp = (await state()).unitFields; c2.hpStatus = (await state()).status;
  await saveSetup(); c2.saved = (await saved())?.find(u => u.name === 'Alpha Leader');
});
const libAfter = JSON.stringify((await lib()).profiles.find(p => p.name === 'Alpha Leader'));
L.observe(`Fields at start ${JSON.stringify(c2.fields0)}; after facing 45 ${JSON.stringify(c2.f45?.slice(0, 1))}; after Rotate 90° ${JSON.stringify(c2.rot?.slice(0, 1))}; after Health 2 ${JSON.stringify(c2.hp)} (status "${c2.hpStatus}"). Saved Alpha Leader: facing ${c2.saved?.facing}, stats ${JSON.stringify(named(c2.saved?.stats))}. Library profile byte-identical: ${libBefore === libAfter}.`);
const fv = (f, l) => (f || []).find(x => x.startsWith(l + '='))?.split('=')[1];
L.assess(2, (fv(c2.fields0, 'Live facing') === '0' && fv(c2.f45, 'Live facing') === '45' && fv(c2.rot, 'Live facing') === '135' && fv(c2.hp, 'Health') === '2' && c2.saved?.facing === 135 && named(c2.saved?.stats).Health === 2 && libBefore === libAfter && JSON.parse(libAfter).stats && Object.values(JSON.parse(libAfter).stats).length) ? 'PASSED' : 'FAILED',
  `Live facing, Rotate unit 90° and the per-stat fields change the unit. Alpha Leader's Live facing went ${fv(c2.fields0, 'Live facing')} -> ${fv(c2.f45, 'Live facing')} when typed, and to ${fv(c2.rot, 'Live facing')} after Rotate unit 90°. Health went ${fv(c2.fields0, 'Health')} -> ${fv(c2.hp, 'Health')}, with the status "${c2.hpStatus}". The saved setup stores facing ${c2.saved?.facing} and stats ${JSON.stringify(named(c2.saved?.stats))}. The library profile stays unchanged: Alpha Leader in IndexedDB is byte-identical before and after (${libBefore === libAfter}) and still has Health ${named(JSON.parse(libAfter).stats).Health}.`);

out.c1 = { ghost: c1.ghost, scout: c1.scout?.position, ground: c1.ground, woods: c1.woods, water: c1.water, road: c1.road, final: [c1.final.nav, c1.final.readiness] };
out.c2 = { f0: c2.fields0, f45: c2.f45?.[0], rot: c2.rot?.[0], hp: c2.hp, saved: c2.saved && { facing: c2.saved.facing, stats: named(c2.saved.stats) }, libSame: libBefore === libAfter };
out.c3 = { before: [c3.before.nav, c3.before.readiness], after: [c3.after.roster[7], c3.after.nav, c3.after.readiness, c3.after.items, c3.after.status], empty: c3.clickEmpty.selectedUnit };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
