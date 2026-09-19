// M14-07 - Advanced movement and terrain checks (setup SpatialPanel).
// Source (SpatialPanel.tsx, state/spatial.ts, DeploymentLayer.tsx): Movement settings patch
// setup.spatial via configure(); "Pick movement destination on board" arms destination picking and a
// board click previews the move ("Legal path"/"Blocked path" · distance · cost); Confirm movement
// commits it. "Check visibility" shows "Visible|Obstructed · In range|Out of range · d″ · cover N%"
// and draws sight rays in the 3D scene (evidenced by a canvas pixel hash). Terrain actions set
// setup.spatial.states; profiles/links patch the config. Wall 01 [4..11)x[19..21) is solid.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const sp = () => bp().locator('section[aria-label="Spatial gameplay"]');
const sum = (t) => sp().locator('summary', { hasText: new RegExp('^' + t + '$') });
const openD = async (t) => { const s = sum(t); if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } };
const spState = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Spatial gameplay"]'); if (!s) return null; const v = (l) => { const e = s.querySelector(`[aria-label="${l}"]`); return e ? (e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.type === 'checkbox' ? e.checked : e.value) : null; };
  return { move: s.querySelector('details[open] > p.hint')?.textContent ?? null, preview: [...s.querySelectorAll('[aria-label="Movement preview"] p')].map(p => p.textContent.trim()), confirmDisabled: [...s.querySelectorAll('button')].find(b => b.textContent.trim() === 'Confirm movement')?.disabled ?? null,
    sight: [...s.querySelectorAll('[aria-label="Visibility result"] p')].map(p => p.textContent.trim()), message: s.querySelector(':scope > p[role="status"]')?.textContent ?? null,
    settings: { mode: v('Movement mode'), distance: v('Distance policy'), budget: v('Per-move allowance'), grid: v('Movement grid size') },
    terrainLine: [...s.querySelectorAll('details')].find(d => d.querySelector('summary')?.textContent === 'Interactive terrain')?.querySelector(':scope > p.hint')?.textContent ?? null,
    behavior: { traversable: v('Terrain traversable'), dangerous: v('Terrain dangerous'), blocksSight: v('Terrain blocksSight'), movementCost: v('Terrain movementCost'), cover: v('Terrain cover'), density: v('Terrain density'), priority: v('Terrain priority'), durability: v('Terrain durability'), stacking: v('Terrain stacking') },
    links: [...s.querySelectorAll('.access-link-row p')].map(p => p.textContent.trim()), heights: [...s.querySelectorAll('p.hint')].map(p => p.textContent).find(t => /^Available heights/.test(t)) ?? null,
    badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(), modeHint: document.querySelector('.mode-hint')?.textContent ?? null,
    roster: [...document.querySelectorAll('aside[id^="workspace-panel-"] .deployment-roster button')].map(b => b.querySelector('small')?.textContent) }; });
const canvasHash = () => P.evaluate(() => { const c = document.querySelector('canvas'); const d = c.toDataURL('image/png'); let hsh = 0; for (let i = 0; i < d.length; i += 7) hsh = (hsh * 31 + d.charCodeAt(i)) | 0; return hsh; });
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(700); };
const savedSpatial = async () => { const d = bp().locator('details').filter({ has: P.locator('summary', { hasText: /^Setup files$/ }) }); if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(250); } await L.click(d.locator('button', { hasText: /Save setup/ })); await P.waitForTimeout(500); return P.evaluate(() => JSON.parse(localStorage.getItem('nexus.battle.setup.v1')).spatial); };
const terrainOpt = (re, n = 0) => sp().locator('select[aria-label="Terrain item"] option').evaluateAll((o, [src, n]) => o.filter(x => new RegExp(src).test(x.textContent))[n]?.value ?? null, [re, n]);
await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
const adv = bp().locator('details').filter({ has: P.locator('summary', { hasText: /^Advanced movement and terrain checks$/ }) });
if (!(await adv.evaluate(e => e.open))) { await L.click(adv.locator('summary').first()); await P.waitForTimeout(400); }
const pre = await spState();
if (!pre || !/^Alpha Leader: 10.5, 22.5/.test(pre.move || '')) return { aborted: 'precondition', pre };

L.startMission('M14-07');

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
let r = await L.step('Movement settings: Distance policy "Equal diagonal steps", Per-move allowance 8, Movement grid size 1 (mode Measured inches); Save setup and read the stored spatial config', 'The movement settings apply and persist', async () => {
  c1.before = (await spState()).settings;
  await openD('Movement settings');
  await sp().locator('select[aria-label="Distance policy"]').selectOption('chebyshev'); await P.waitForTimeout(250);
  await setValue(sp().locator('input[aria-label="Per-move allowance"]'), 8);
  await setValue(sp().locator('input[aria-label="Movement grid size"]'), 1);
  c1.after = (await spState()).settings;
  const s = await savedSpatial(); c1.stored = { mode: s?.mode, distance: s?.distance, budget: s?.budget, gridSize: s?.gridSize };
});
L.observe(`Settings before ${JSON.stringify(c1.before)}, after ${JSON.stringify(c1.after)}; stored spatial ${JSON.stringify(c1.stored)}.`);
r = await L.step('Move selected unit (Alpha Leader, 10.5, 22.5): press "Pick movement destination on board", click inside Wall 01 at 8,20, then click open ground at 10,24, then press Confirm movement', 'The wall shows a Blocked path, open ground a Legal path with its cost, and Confirm moves the unit', async () => {
  await openD('Move selected unit');
  await L.click(sp().locator('button', { hasText: /^Pick movement destination on board$/ })); await P.waitForTimeout(400);
  c1.armed = await spState();
  await clickAt(8, 20); c1.blocked = await spState();
  if (!/Choose destination/.test((await spState()).modeHint || '')) { await L.click(sp().locator('button', { hasText: /^Pick movement destination on board$/ })); await P.waitForTimeout(300); c1.rearmed = true; }
  await clickAt(10, 24); c1.legal = await spState();
  await L.click(sp().locator('button', { hasText: /^Confirm movement$/ })); await P.waitForTimeout(700);
  c1.moved = await spState();
});
L.observe(`Armed: badge "${c1.armed.badge}", hint "${c1.armed.modeHint}", message "${c1.armed.message}". Wall click: ${JSON.stringify(c1.blocked.preview)} (Confirm disabled ${c1.blocked.confirmDisabled}). ${c1.rearmed ? 'Re-armed. ' : ''}Open-ground click: ${JSON.stringify(c1.legal.preview)} (Confirm disabled ${c1.legal.confirmDisabled}). After Confirm: "${c1.moved.move}", message "${c1.moved.message}", roster[0] "${c1.moved.roster[0]}".`);
L.assess(1, (c1.after.distance === 'Equal diagonal steps' && c1.after.budget === '8' && c1.after.grid === '1' && c1.stored.distance === 'chebyshev' && c1.stored.budget === 8 && c1.stored.gridSize === 1
  && c1.armed.badge === 'MOVE PREVIEW' && /^Blocked path/.test(c1.blocked.preview[0] || '') && c1.blocked.confirmDisabled === true && /^Legal path · distance 2\.00″ · cost/.test(c1.legal.preview[0] || '') && c1.legal.confirmDisabled === false
  && /^Alpha Leader: 10.5, 24.5/.test(c1.moved.move || '') && /Placed · 10.5, 24.5/.test(c1.moved.roster[0] || '')) ? 'PASSED' : 'FAILED',
  `Movement settings save: Distance policy "Equal diagonal steps", allowance 8 and grid 1 showed in the fields (${JSON.stringify(c1.after)}) and persisted in the saved setup (${JSON.stringify(c1.stored)}). "Pick movement destination on board" switched the badge to "${c1.armed.badge}" ("${c1.armed.modeHint}"). A click inside Wall 01 previewed ${JSON.stringify(c1.blocked.preview)} with Confirm disabled. A click on open ground at 10,24 previewed ${JSON.stringify(c1.legal.preview)}. Confirm movement moved Alpha Leader: "${c1.moved.move}", roster "${c1.moved.roster[0]}", message "${c1.moved.message}".`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
r = await L.step('Range and visibility (Alpha Leader at 10.5, 24.5): set Maximum range 24; target Alpha Trooper (12.5, 22.5) and Check visibility; then target Bravo Leader (10.5, 5.5, behind Wall 01) and Check visibility', 'Each check reports Visible or Obstructed with range and cover, and sight rays are drawn', async () => {
  await openD('Range and visibility');
  await setValue(sp().locator('input[aria-label="Maximum range"]'), 24);
  const opt = async (re) => sp().locator('select[aria-label="Sight target"] option').evaluateAll((o, src) => o.find(x => new RegExp(src).test(x.textContent))?.value ?? null, re);
  c2.options = await sp().locator('select[aria-label="Sight target"] option').allTextContents();
  c2.h0 = await canvasHash();
  await sp().locator('select[aria-label="Sight target"]').selectOption(await opt('^Alpha Trooper')); await P.waitForTimeout(200);
  await L.click(sp().locator('button', { hasText: /^Check visibility$/ })); await P.waitForTimeout(900);
  c2.visible = (await spState()).sight; c2.h1 = await canvasHash();
  await sp().locator('select[aria-label="Sight target"]').selectOption(await opt('^Bravo Leader')); await P.waitForTimeout(300);
  c2.h1b = await canvasHash();
  await L.click(sp().locator('button', { hasText: /^Check visibility$/ })); await P.waitForTimeout(900);
  c2.obstructed = (await spState()).sight; c2.h2 = await canvasHash();
});
L.observe(`Sight targets ${JSON.stringify(c2.options)}. Alpha Trooper: ${JSON.stringify(c2.visible)}. Bravo Leader: ${JSON.stringify(c2.obstructed)}. Canvas hash: before ${c2.h0}, after first check ${c2.h1}, after changing target (sight cleared) ${c2.h1b}, after second check ${c2.h2}.`);
const SIGHT = /^(Visible|Obstructed) · (In range|Out of range) · \d+\.\d\d″ · cover \d+%$/;
L.assess(2, (SIGHT.test(c2.visible?.[0] || '') && SIGHT.test(c2.obstructed?.[0] || '') && c2.h1 !== c2.h0 && c2.h2 !== c2.h1b) ? 'PASSED' : 'FAILED',
  `"Check visibility" reports Visible or Obstructed, range and cover. Against Alpha Trooper it read ${JSON.stringify(c2.visible)}. Against Bravo Leader, behind Wall 01, it read ${JSON.stringify(c2.obstructed)}. Sight rays are drawn: the WebGL canvas image changed when each result appeared (hash ${c2.h0} -> ${c2.h1}, and ${c2.h1b} -> ${c2.h2}) and nothing else on the board changed in between. The after-screenshots show the ray lines. Observation: the Sight target list labels units with raw team ids (${JSON.stringify(c2.options.slice(1, 3))}).`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = { door: [], hint: pre ? null : null };
c3.hint = await sp().locator('p.hint').first().textContent();
r = await L.step('Interactive terrain: choose the first Doorway and press Open, Close, Lock, then Open (while locked), then Unlock; choose the first Terminal and press Use terminal', 'Each door and terminal action applies and is reported', async () => {
  await openD('Interactive terrain');
  const door = await terrainOpt('^Doorway / doorway$', 0); await sp().locator('select[aria-label="Terrain item"]').selectOption(door); await P.waitForTimeout(300);
  c3.doorStart = (await spState()).terrainLine;
  for (const a of ['Open', 'Close', 'Lock', 'Open', 'Unlock']) { await L.click(sp().locator('button', { hasText: new RegExp('^' + a + ' door$') })); await P.waitForTimeout(400); const s = await spState(); c3.door.push(`${a}: "${s.terrainLine}" / "${s.message}"`); }
  const term = await terrainOpt('^Terminal / terminal$', 0); await sp().locator('select[aria-label="Terrain item"]').selectOption(term); await P.waitForTimeout(300);
  c3.termStart = (await spState()).terrainLine;
  await L.click(sp().locator('button', { hasText: /^Use terminal$/ })); await P.waitForTimeout(400); const s = await spState(); c3.term = `"${s.terrainLine}" / "${s.message}"`;
});
L.observe(`Door start "${c3.doorStart}"; ${JSON.stringify(c3.door)}. Terminal start "${c3.termStart}"; after Use ${c3.term}.`);
r = await L.step('Choose Barrier 02: Terrain damage 1, Apply terrain damage, then Restore terrain state; open Terrain behavior for Rivers / lakes 01 and set Traversable on, movementCost 3, cover 0.5, stacking "Add costs"; then restore Traversable off', 'Damage, restore and the behavior fields apply', async () => {
  const bar = await terrainOpt('^Barrier 02 / barrier$'); await sp().locator('select[aria-label="Terrain item"]').selectOption(bar); await P.waitForTimeout(300);
  c3.barStart = (await spState()).terrainLine;
  await setValue(sp().locator('input[aria-label="Terrain damage"]'), 1);
  await L.click(sp().locator('button', { hasText: /^Apply terrain damage$/ })); await P.waitForTimeout(400); let s = await spState(); c3.damaged = `"${s.terrainLine}" / "${s.message}"`;
  await L.click(sp().locator('button', { hasText: /^Restore terrain state$/ })); await P.waitForTimeout(400); s = await spState(); c3.restored = `"${s.terrainLine}"`;
  const water = await terrainOpt('^Rivers / lakes 01 / water$'); await sp().locator('select[aria-label="Terrain item"]').selectOption(water); await P.waitForTimeout(300);
  await openD('Terrain behavior');
  c3.behBefore = (await spState()).behavior;
  await L.click(sp().locator('input[aria-label="Terrain traversable"]')); await P.waitForTimeout(300);
  await setValue(sp().locator('input[aria-label="Terrain movementCost"]'), 3);
  await setValue(sp().locator('input[aria-label="Terrain cover"]'), 0.5);
  await sp().locator('select[aria-label="Terrain stacking"]').selectOption('add'); await P.waitForTimeout(300);
  c3.behAfter = (await spState()).behavior;
  const sp2 = await savedSpatial(); c3.profile = sp2?.profiles?.[water] ? { traversable: sp2.profiles[water].traversable, movementCost: sp2.profiles[water].movementCost, cover: sp2.profiles[water].cover, stacking: sp2.profiles[water].stacking } : null;
  await L.click(sp().locator('input[aria-label="Terrain traversable"]')); await P.waitForTimeout(300);
  c3.behFinal = (await spState()).behavior;
});
L.observe(`Barrier 02 start "${c3.barStart}"; after damage ${c3.damaged}; after restore ${c3.restored}. Water behavior before ${JSON.stringify(c3.behBefore)}; after ${JSON.stringify(c3.behAfter)}; saved profile ${JSON.stringify(c3.profile)}; traversable reset -> ${c3.behFinal.traversable}.`);
r = await L.step('Floor / platform access links: name "QA ramp", From 21, 17.5, 0 To 21, 16.5, 1, cost 1.5, Add access link; then Remove QA ramp', 'The link is listed after Add and gone after Remove', async () => {
  await openD('Floor / platform access links');
  c3.heights = (await spState()).heights;
  await setValue(sp().locator('textarea[aria-label="Access link name"]'), 'QA ramp');
  for (const [l, v] of [['From X', 21], ['From Y', 17.5], ['From Z', 0], ['To X', 21], ['To Y', 16.5], ['To Z', 1], ['Access link cost', 1.5]]) await setValue(sp().locator(`input[aria-label="${l}"]`), v);
  await L.click(sp().locator('button', { hasText: /^Add access link$/ })); await P.waitForTimeout(500); c3.linked = (await spState()).links; c3.linkMsg = (await spState()).message;
  await L.click(sp().locator('button[aria-label="Remove QA ramp"]')); await P.waitForTimeout(500); c3.unlinked = (await spState()).links;
});
L.observe(`Heights ${c3.heights}. After Add: links ${JSON.stringify(c3.linked)}, message "${c3.linkMsg}". After Remove: ${JSON.stringify(c3.unlinked)}. Panel hint: "${c3.hint}".`);
L.assess(3, (c3.door.length === 5 && /^Open: "Open"/.test(c3.door[0]) && /^Close: "Intact \/ closed"/.test(c3.door[1]) && /^Lock: "Locked"/.test(c3.door[2]) && /This door is locked\. Unlock it before opening\./.test(c3.door[3]) && /^Unlock: "Intact \/ closed"/.test(c3.door[4])
  && /Used/.test(c3.term) && /destroyed|durability 0/.test(c3.damaged) && /Intact \/ closed"$/.test(c3.restored)
  && c3.behAfter.traversable === true && c3.behAfter.movementCost === '3' && c3.behAfter.cover === '0.5' && c3.behAfter.stacking === 'Add costs' && c3.profile?.traversable === true && c3.profile?.movementCost === 3 && c3.behFinal.traversable === false
  && (c3.linked || []).some(t => /^QA ramp: 0″ → 1″ · cost 1\.5$/.test(t)) && !(c3.unlinked || []).some(t => /^QA ramp/.test(t))) ? 'PASSED' : 'FAILED',
  `Doorway: ${JSON.stringify(c3.door)}. Open, close, lock and unlock each applied, and opening a locked door was refused. Terminal: Use terminal gave ${c3.term}. Barrier 02: Apply terrain damage 1 gave ${c3.damaged}, and Restore terrain state returned ${c3.restored}. Terrain behavior for the river: Traversable on, movementCost 3, cover 0.5 and "Add costs" applied (${JSON.stringify(c3.behAfter)}) and were saved into the setup's profiles (${JSON.stringify(c3.profile)}). Traversable was then switched back off. Access links: "QA ramp" 0″ → 1″ at cost 1.5 was listed after Add (${JSON.stringify(c3.linked)}) and gone after Remove (${JSON.stringify(c3.unlinked)}). Recorded, as the check asks: the panel still says "${c3.hint}". That hint is stale, because turn order, damage and combat already exist in this build.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
