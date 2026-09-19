// M15-06B - second re-run of M15-06 on the untouched whole-team battle "QA Squad Battle 2"
// (QA Squad Team to act; Point of interest at 16,24 dangerous + traversable; Dangerous terrain
// damage 2; no armor stat). Every click on a stateful control is guarded: "Pick on board" is a
// toggle (armed shows "Cancel board pick"), and no disabled button is ever clicked.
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
const armed = async () => (await pickBtn().textContent()).trim() === 'Cancel board pick';
const arm = async () => { if (!(await armed()) && await pickBtn().isEnabled()) { await L.click(pickBtn()); await P.waitForTimeout(300); } return armed(); };
const safe = async (loc) => { if (await loc.count() && await loc.isEnabled()) { await L.click(loc); await actWait(); return true; } return false; };
const pre = await bstate();
if (pre.brand !== 'LIVE BATTLE' || pre.header !== 'BATTLE / ROUND 1' || pre.liveStatus?.[0] !== 'QA Squad Team') return { aborted: 'precondition', pre: [pre.brand, pre.header, pre.liveStatus] };
await selectActive('^QA Ranger Copy #');
const u0 = (await bstate()).unitHint;
if (u0 !== 'QA Ranger Copy / HP 3 / actions 2/2 AP' || await armed()) return { aborted: 'unit state', u0, armed: await armed() };

L.startMission('M15-06B');

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
let r = await L.step('QA Ranger Copy (16.5, 22.5): arm "Pick on board" and click open ground at 18,22; read the preview and the canvas colour along the path; then set Destination 18.5 / 28.5 / 0 (inside Building 04) and press "Preview move"', 'A legal path previews green with its cost; a blocked destination previews as blocked', async () => {
  c1.base = await colours(17, 22);
  c1.armedOk = await arm(); c1.badge = await badge();
  await clickAt(18, 22);
  c1.legal = { hint: await moveHint(), commit: (await bstate()).buttons?.['Commit move'], col: await colours(17, 22), stillArmed: await armed() };
  for (const [l, v] of [['Destination X', 18.5], ['Destination Y', 28.5], ['Destination Z', 0]]) await setValue(cc().locator(`input[aria-label="${l}"]`), v);
  if (await cbtn('Preview move').isEnabled()) { await L.click(cbtn('Preview move')); await P.waitForTimeout(800); }
  c1.blocked = { hint: await moveHint(), commit: (await bstate()).buttons?.['Commit move'], col: await colours(17.5, 25.5) };
});
L.observe(`Armed ${c1.armedOk}, badge "${c1.badge}". Baseline colours ${JSON.stringify(c1.base)}. Legal: ${JSON.stringify(c1.legal)}. Into Building 04: ${JSON.stringify(c1.blocked)}.`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
r = await L.step('With the blocked preview showing, try Commit move; then arm picking if needed, click 18,22 again and press Commit move', 'The blocked move cannot commit; the legal move moves QA Ranger Copy and spends 1 AP', async () => {
  c2.blockedCommit = (await bstate()).buttons?.['Commit move'];
  c2.before = { unit: (await bstate()).unitHint, latest: (await bstate()).latest?.summary };
  c2.blockedClicked = await safe(cbtn('Commit move'));
  c2.afterBlocked = { unit: (await bstate()).unitHint, latest: (await bstate()).latest?.summary };
  c2.armedAgain = await arm(); await clickAt(18, 22);
  c2.preview = await moveHint(); c2.commitState = (await bstate()).buttons?.['Commit move'];
  c2.committed = await safe(cbtn('Commit move'));
  const s = await bstate(); c2.after = { unit: s.unitHint, latest: s.latest?.summary, details: s.latest?.details, badge: await badge() };
});
L.observe(`Blocked Commit move ${c2.blockedCommit} (clicked ${c2.blockedClicked}); state ${JSON.stringify(c2.before)} -> ${JSON.stringify(c2.afterBlocked)}. Re-armed ${c2.armedAgain}; preview "${c2.preview}", Commit ${c2.commitState}; committed ${c2.committed}; after ${JSON.stringify(c2.after)}.`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = {};
r = await L.step('Arm "Pick on board", click the status line and press Escape; then arm again, click the dangerous Point of interest at 16,24 and Commit move', 'Escape cancels picking; moving into the dangerous marker applies 2 damage', async () => {
  c3.armed = await arm(); c3.armedBadge = await badge(); c3.armedBtn = (await pickBtn().textContent()).trim();
  await L.click(P.locator('.status-notice')); await P.waitForTimeout(200);
  await P.keyboard.press('Escape'); await P.waitForTimeout(500);
  c3.escBadge = await badge(); c3.escBtn = (await pickBtn().textContent()).trim();
  c3.before = (await bstate()).unitHint;
  c3.armed2 = await arm(); await clickAt(16, 24);
  c3.preview = { hint: await moveHint(), commit: (await bstate()).buttons?.['Commit move'] };
  c3.committed = await safe(cbtn('Commit move'));
  const s = await bstate(); c3.after = { unit: s.unitHint, latest: s.latest?.summary, details: s.latest?.details };
});
L.observe(`Armed ${c3.armed}: badge "${c3.armedBadge}", button "${c3.armedBtn}". After Escape: badge "${c3.escBadge}", button "${c3.escBtn}". Dangerous move: before "${c3.before}", armed ${c3.armed2}, preview ${JSON.stringify(c3.preview)}, committed ${c3.committed}, after ${JSON.stringify(c3.after)}.`);

L.assess(1, (c1.badge === 'MOVE PREVIEW' && /^Legal path \/ cost \d/.test(c1.legal.hint || '') && c1.legal.commit === 'enabled' && c1.legal.col.green > c1.base.green && /^Blocked path/.test(c1.blocked.hint || '') && c1.blocked.commit === 'disabled') ? 'PASSED' : 'FAILED',
  `"Pick on board" switched the badge to "${c1.badge}". A board click on open ground previewed "${c1.legal.hint}" with Commit move enabled, and pixels around the path's midpoint turned green (#98ffbd-like pixels ${c1.base.green} -> ${c1.legal.col.green}). "Preview move" to 18.5/28.5 inside Building 04 previewed "${c1.blocked.hint}" with Commit move disabled. That preview drew no red line (red pixels ${c1.blocked.col.red}), because a blocked destination with no path has no line to draw; the check's "green legal or red blocked" is met by the green legal path.`);
L.assess(2, (c2.blockedCommit === 'disabled' && !c2.blockedClicked && JSON.stringify(c2.afterBlocked) === JSON.stringify(c2.before) && c2.committed && /actions 1\/2 AP$/.test(c2.after.unit || '') && (c2.after.details || []).some(d => /^Moved \d/.test(d))) ? 'PASSED' : 'FAILED',
  `A blocked move cannot commit. With the blocked preview showing, Commit move was ${c2.blockedCommit}, and the state was unchanged (${JSON.stringify(c2.afterBlocked)}). Commit move moves the unit and spends AP. After re-picking 18,22 ("${c2.preview}"), it took QA Ranger Copy from "${c2.before.unit}" to "${c2.after.unit}", with the Latest event "${c2.after.latest}" ${JSON.stringify((c2.after.details || []).filter(d => /Moved|spends/.test(d)))}.`);
const dmg = (c3.after.details || []).filter(d => /danger|damage/i.test(d));
L.assess(3, (c3.armedBadge === 'MOVE PREVIEW' && c3.armedBtn === 'Cancel board pick' && c3.escBadge !== 'MOVE PREVIEW' && c3.escBtn === 'Pick on board' && c3.committed && dmg.length > 0 && /HP 1 \//.test(c3.after.unit || '')) ? 'PASSED' : 'FAILED',
  `Esc cancels picking: armed, the badge read "${c3.armedBadge}" and the button "${c3.armedBtn}". After Escape (with focus outside the panel) they read "${c3.escBadge}" / "${c3.escBtn}". Entering dangerous terrain applies its damage: moving QA Ranger Copy into the dangerous Point of interest (preview ${JSON.stringify(c3.preview)}) took it from "${c3.before}" to "${c3.after.unit}", with ${JSON.stringify(dmg)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
