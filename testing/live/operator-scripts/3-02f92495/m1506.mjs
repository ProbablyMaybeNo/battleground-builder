// M15-06A - re-run of M15-06 (BLOCKED: resumed setup carried casualties).
// M15-06 - Movement in battle (QA Squad Battle). Recorded setup: the Point of interest marker at
// 16,24 is made Dangerous terrain in the setup's spatial panel, then a whole-team battle starts
// (no armor stat, Dangerous terrain damage 2, seed 7).
// Source (CombatPanel Movement, state/spatial.ts previewAt/commit, DeploymentLayer path Line colour
// #98ffbd legal / #ff634d blocked, battleRuntime move: "Moved d inches; cost c." + dangerous damage).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const moveHint = () => cc().evaluate(c => { const det = [...c.querySelectorAll('details')].find(d => d.querySelector('summary')?.textContent === 'Movement'); return det?.nextElementSibling?.textContent ?? null; });
const colours = (x, y, r = 8) => { const s = scr(x, y); return P.evaluate(({ sx, sy, r }) => { const gl = document.querySelector('canvas'); const rect = gl.getBoundingClientRect(); const c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); const k = gl.width / rect.width; const px = Math.round((sx - rect.left) * k), py = Math.round((sy - rect.top) * k), R = Math.round(r * k); const d = g.getImageData(px - R, py - R, 2 * R + 1, 2 * R + 1).data; let green = 0, red = 0; for (let i = 0; i < d.length; i += 4) { const a = d[i], b = d[i + 1], e = d[i + 2]; if (b > 190 && a > 100 && a < 200 && e > 130 && e < 230) green++; if (a > 200 && b < 140 && e < 120) red++; } return { green, red }; }, { sx: s.sx, sy: s.sy, r }); };
const badge = () => P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());
const pickBtn = () => cc().locator('button', { hasText: /^(Pick on board|Cancel board pick)$/ });
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M15-06A');

let r = await L.step('Recorded setup: Back to board editor; begin a fresh "QA Squad Battle 2" (Team Bravo + QA Squad Team) and deploy QA Squad Team at 10,22 / 12,22 / 14,22 / 16,22 and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25; in Advanced movement > Interactive terrain make the Point of interest at 16,24 Dangerous terrain; start a Whole team battle with Dangerous terrain damage 2, no armor stat, seed 7', 'A fresh whole-team battle is live with a dangerous marker between the two lines', async () => {
  await L.click(P.locator('button', { hasText: /^Back to board editor$/ }).first()); await P.waitForTimeout(900);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Squad Battle 2');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  const roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent));
  const cells = [[10, 22], [12, 22], [14, 22], [16, 22], [10, 25], [12, 25], [14, 25], [16, 25]];
  const qa = roster.map((t, i) => [t, i]).filter(([t]) => t === 'QA Squad Team').map(([, i]) => i), bravo = roster.map((t, i) => [t, i]).filter(([t]) => t === 'Team Bravo').map(([, i]) => i);
  for (const [i, [x, y]] of [...qa.map((i, k) => [i, cells[k]]), ...bravo.map((i, k) => [i, cells[4 + k]])]) { await L.click(bp().locator('.deployment-roster button').nth(i)); await P.waitForTimeout(250); await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(x, y); }
  out.deployed = await bp().evaluate(a => ({ nav: [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0], readiness: a.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent }));
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  const adv = bp().locator('summary', { hasText: /^Advanced movement and terrain checks$/ });
  if (!(await adv.evaluate(e => e.parentElement.open))) { await L.click(adv); await P.waitForTimeout(400); }
  const sp = bp().locator('section[aria-label="Spatial gameplay"]');
  const it = sp.locator('summary', { hasText: /^Interactive terrain$/ }); if (!(await it.evaluate(e => e.parentElement.open))) { await L.click(it); await P.waitForTimeout(300); }
  const poi = await sp.locator('select[aria-label="Terrain item"] option').evaluateAll(o => o.find(x => x.textContent === 'Point of interest / poi')?.value ?? null);
  await sp.locator('select[aria-label="Terrain item"]').selectOption(poi); await P.waitForTimeout(300);
  const tb = sp.locator('summary', { hasText: /^Terrain behavior$/ }); if (!(await tb.evaluate(e => e.parentElement.open))) { await L.click(tb); await P.waitForTimeout(300); }
  if (!(await sp.locator('input[aria-label="Terrain dangerous"]').isChecked())) await L.click(sp.locator('input[aria-label="Terrain dangerous"]'));
  await P.waitForTimeout(300);
  out.poi = { dangerous: await sp.locator('input[aria-label="Terrain dangerous"]').isChecked(), traversable: await sp.locator('input[aria-label="Terrain traversable"]').isChecked(), message: await sp.evaluate(s => s.querySelector(':scope > p[role="status"]')?.textContent ?? null) };
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Dangerous terrain damage"]'), 2);
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  out.start = await bstate();
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  out.rules = { poiMarker: await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.markers.filter(m => m.type === 'poi').map(m => ({ name: m.name, x: m.x, y: m.y, w: m.w, d: m.d })); }) };
});
if (out.start.brand !== 'LIVE BATTLE') return { stop: 'battle did not start; mission left IN PROGRESS', deployed: out.deployed, startMsgs: out.startMsgs, poi: out.poi };
L.observe(`POI behaviour: ${JSON.stringify(out.poi)}; POI markers ${JSON.stringify(out.rules.poiMarker)}. Battle: ${out.start.brand}, ${out.start.header}, ${JSON.stringify(out.start.liveStatus)}.`);

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
const bravoTurn = /Bravo/.test(out.start.liveStatus?.[0] || '');
const U = bravoTurn ? { re: '^Bravo Scout #', name: 'Bravo Scout', from: [16.5, 25.5], legal: [18, 25], mid: [17, 25] } : { re: '^QA Ranger Copy #', name: 'QA Ranger Copy', from: [16.5, 22.5], legal: [18, 22], mid: [17, 22] };
out.U = U;
r = await L.step(`Active unit ${U.name} (${U.from.join(', ')}): press "Pick on board" and click open ground at ${U.legal.join(',')}; read the preview and the canvas colour along the path; then set Destination 18.5 / 28.5 / 0 (inside Building 04) and press "Preview move"`, 'A legal path previews green with its cost; a blocked destination previews as blocked', async () => {
  await selectActive(U.re);
  c1.unit = (await bstate()).unitHint;
  c1.base = await colours(U.mid[0], U.mid[1]);
  await L.click(pickBtn()); await P.waitForTimeout(300); c1.badge = await badge();
  await clickAt(U.legal[0], U.legal[1]);
  c1.legal = { hint: await moveHint(), commit: (await bstate()).buttons?.['Commit move'], col: await colours(U.mid[0], U.mid[1]) };
  for (const [l, v] of [['Destination X', 18.5], ['Destination Y', 28.5], ['Destination Z', 0]]) await setValue(cc().locator(`input[aria-label="${l}"]`), v);
  await L.click(cbtn('Preview move')); await P.waitForTimeout(800);
  c1.blocked = { hint: await moveHint(), commit: (await bstate()).buttons?.['Commit move'], col: await colours(17.5, 26.5) };
});
L.observe(`Unit "${c1.unit}". Picking badge "${c1.badge}". Baseline colours near 17.5,25.5 ${JSON.stringify(c1.base)}. Legal preview: ${JSON.stringify(c1.legal)}. Preview into Building 04: ${JSON.stringify(c1.blocked)}.`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
r = await L.step(`Press Commit move with the blocked preview showing, then re-pick ${U.legal.join(',')} on the board and press Commit move`, `The blocked move cannot commit; the legal move moves ${U.name} and spends 1 AP`, async () => {
  c2.blockedCommit = (await bstate()).buttons?.['Commit move'];
  c2.before = { unit: (await bstate()).unitHint, latest: (await bstate()).latest?.summary };
  if (c2.blockedCommit === 'enabled') { await L.click(cbtn('Commit move')); await actWait(); }
  c2.afterBlocked = { unit: (await bstate()).unitHint, latest: (await bstate()).latest?.summary };
  await L.click(pickBtn()); await P.waitForTimeout(300); await clickAt(U.legal[0], U.legal[1]);
  c2.preview = await moveHint();
  await L.click(cbtn('Commit move')); await actWait();
  const s = await bstate(); c2.after = { unit: s.unitHint, latest: s.latest?.summary, details: s.latest?.details, badge: await badge() };
  c2.roster = await P.evaluate(() => null);
});
L.observe(`Commit with blocked preview: ${c2.blockedCommit}; state ${JSON.stringify(c2.before)} -> ${JSON.stringify(c2.afterBlocked)}. Legal preview "${c2.preview}"; after Commit ${JSON.stringify(c2.after)}.`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = {};
r = await L.step('Press "Pick on board", click the status line and press Escape; then Pick on board again and click the dangerous Point of interest at 16,24, preview and Commit move', 'Escape cancels picking; moving into the dangerous marker applies 2 damage', async () => {
  await L.click(pickBtn()); await P.waitForTimeout(300); c3.armedBadge = await badge(); c3.armedBtn = await pickBtn().textContent();
  await L.click(P.locator('.status-notice')); await P.waitForTimeout(200);
  await P.keyboard.press('Escape'); await P.waitForTimeout(500);
  c3.escBadge = await badge(); c3.escBtn = await pickBtn().textContent();
  await clickAt(20, 20); c3.afterEscClick = await moveHint();
  c3.before = (await bstate()).unitHint;
  await L.click(pickBtn()); await P.waitForTimeout(300); await clickAt(16, 24);
  c3.preview = { hint: await moveHint(), commit: (await bstate()).buttons?.['Commit move'] };
  if (c3.preview.commit === 'enabled') { await L.click(cbtn('Commit move')); await actWait(); }
  const s = await bstate(); c3.after = { unit: s.unitHint, latest: s.latest?.summary, details: s.latest?.details };
});
L.observe(`Armed: badge "${c3.armedBadge}", button "${c3.armedBtn}". After Escape: badge "${c3.escBadge}", button "${c3.escBtn}"; a board click then gave hint "${c3.afterEscClick}". Dangerous move: before "${c3.before}", preview ${JSON.stringify(c3.preview)}, after ${JSON.stringify(c3.after)}.`);

// ---- assessments ------------------------------------------------------------------------
L.assess(1, (c1.badge === 'MOVE PREVIEW' && /^Legal path \/ cost \d/.test(c1.legal.hint || '') && c1.legal.commit === 'enabled' && c1.legal.col.green > c1.base.green && /^Blocked path/.test(c1.blocked.hint || '') && c1.blocked.commit === 'disabled') ? 'PASSED' : 'FAILED',
  `"Pick on board" switched the badge to "${c1.badge}". A board click on open ground previewed "${c1.legal.hint}" with Commit move enabled. Pixels around the path's midpoint turned green (#98ffbd-like pixels ${c1.base.green} -> ${c1.legal.col.green}; red ${c1.legal.col.red}). "Preview move" to 18.5/28.5 inside Building 04 previewed "${c1.blocked.hint}" with Commit move disabled; red pixels near that segment: ${c1.blocked.col.red}, green ${c1.blocked.col.green}. The red channel was only probed; a blocked destination may draw no line at all.`);
L.assess(2, (c2.blockedCommit === 'disabled' && JSON.stringify(c2.afterBlocked) === JSON.stringify(c2.before) && /actions 1\/2 AP$/.test(c2.after.unit || '') && (c2.after.details || []).some(d => /^Moved \d/.test(d))) ? 'PASSED' : 'FAILED',
  `A blocked move cannot commit: with the blocked preview showing, Commit move was ${c2.blockedCommit}, and the state was unchanged (${JSON.stringify(c2.afterBlocked)}). Commit move moves the unit and spends AP: after re-picking 18,25 ("${c2.preview}"), Commit move took ${U.name} from "${c2.before.unit}" to "${c2.after.unit}". The Latest event read "${c2.after.latest}" ${JSON.stringify((c2.after.details || []).filter(d => /Moved|spends|AP/.test(d)))}.`);
const dangerLine = (c3.after.details || []).filter(d => /danger|damage/i.test(d));
L.assess(3, (c3.armedBadge === 'MOVE PREVIEW' && c3.escBadge !== 'MOVE PREVIEW' && /Pick on board/.test(c3.escBtn || '') && dangerLine.length > 0 && /HP 1 \//.test(c3.after.unit || '')) ? 'PASSED' : 'FAILED',
  `Esc cancels picking: armed, the badge read "${c3.armedBadge}" and the button "${c3.armedBtn}". After Escape they read "${c3.escBadge}" / "${c3.escBtn}". Entering dangerous terrain applies its damage: moving ${U.name} into the dangerous Point of interest (preview ${JSON.stringify(c3.preview)}) changed "${c3.before}" to "${c3.after.unit}", with ${JSON.stringify(dangerLine)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
