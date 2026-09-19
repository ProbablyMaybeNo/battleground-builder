// M15-09 - Casualties and victory display. Recorded setup: fresh whole-team "QA Victory Battle" (QA Squad
// Team at y 22.5, Team Bravo at y 25.5, 3 inches apart), no armor stat, Damage 10, Attack mechanic Summed
// roll-over (2d6 >= 8), no Objective, seed 7. Manual dice "6, 6" make every attack hit and kill.
// Source: battleRuntime finish() (last team standing wins), UnitTokens (eliminated units not drawn),
// CombatPanel outcome/message line; S5 (winner id vs name).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const cam = await P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
if (cam !== 'TOP') return { aborted: 'camera is ' + cam };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
// Canvas patch around a unit centre (x.5, y.5): screenFor lands about (+0.25, +0.75), so aim at (x - 0.25, y - 0.75).
const patch = (ux, uy, r = 10) => { const s = scr(ux - 0.25, uy - 0.75); return P.evaluate(({ sx, sy, r }) => { const gl = document.querySelector('canvas'); const rect = gl.getBoundingClientRect(); const c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); const k = gl.width / rect.width; const px = Math.round((sx - rect.left) * k), py = Math.round((sy - rect.top) * k), R = Math.round(r * k); return Array.from(g.getImageData(px - R, py - R, 2 * R + 1, 2 * R + 1).data); }, { sx: s.sx, sy: s.sy, r }); };
const diff = (a, b) => { let n = 0, big = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n++; if (d > 60) big++; } return +(big / n).toFixed(3); };
const rolls = () => cc().locator('input[aria-label="Rolls"]');
const openManual = async () => { const s = cc().locator('summary', { hasText: /^Manual dice entry$/ }); if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
const attack = async (actorRe, targetRe) => {
  await selectActive(actorRe); await selectTarget(targetRe); await openManual();
  if ((await rolls().inputValue()) !== '6, 6') await setValue(rolls(), '6, 6');
  const s0 = await bstate(); const btn = cbtn('Ranged attack'); const state = (await btn.isEnabled()) ? 'enabled' : 'disabled';
  if (state === 'enabled') { await L.click(btn); await actWait(); await P.waitForTimeout(400); }
  const s1 = await bstate();
  return { actor: s0.unitHint, target: s0.target?.label, state, after: s1.unitHint, latest: s1.latest?.summary, details: (s1.latest?.details || []).filter(d => /dice|Hit for|eliminated|spends|wins|Winner|victory/i.test(d)), msgs: await msgs() };
};
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M15-09');

let r = await L.step('Recorded setup: Back to board editor; begin a fresh "QA Victory Battle" (Team Bravo + QA Squad Team); deploy QA Squad Team at 10,22 / 12,22 / 14,22 / 16,22 and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25; Rules & play: Whole team, Armor stat none, Damage 10; Checks and objective: Attack mechanic Summed roll-over, no Objective; Seed 7; Start battle', 'A fresh whole-team battle is live in which one hit eliminates a unit', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Victory Battle');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  const roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent));
  const qaCells = [[10, 22], [12, 22], [14, 22], [16, 22]], bravoCells = [[10, 25], [12, 25], [14, 25], [16, 25]];
  const qa = roster.map((t, i) => [t, i]).filter(([t]) => t === 'QA Squad Team').map(([, i]) => i), bravo = roster.map((t, i) => [t, i]).filter(([t]) => t === 'Team Bravo').map(([, i]) => i);
  const want = new Map([...qa.map((i, k) => [i, qaCells[k]]), ...bravo.map((i, k) => [i, bravoCells[k]])]);
  for (const [i, [x, y]] of want) { await L.click(bp().locator('.deployment-roster button').nth(i)); await P.waitForTimeout(250); await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(x, y); }
  out.roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  out.misplaced = out.roster.map((t, i) => { const w = want.get(i); const m = /Placed · ([\d.]+), ([\d.]+)/.exec(t); return w && !(m && Number(m[1]) === w[0] + 0.5 && Number(m[2]) === w[1] + 0.5) ? t : null; }).filter(Boolean);
  if (out.misplaced.length) return;
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  const armor = cs().locator('select[aria-label="Armor stat"]');
  if ((await armor.evaluate(e => [...e.options].some(o => o.value === ''))) && (await armor.inputValue()) !== '') { await armor.selectOption(''); await P.waitForTimeout(150); }
  await setValue(cs().locator('input[aria-label="Damage"]'), 10);
  const chk = cs().locator('summary', { hasText: /^Checks and objective$/ });
  if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); }
  const mech = cs().locator('select[aria-label="Attack mechanic"]');
  const summed = await mech.evaluate(e => [...e.options].find(o => /^Summed roll-over/.test(o.textContent))?.value ?? null);
  if (summed !== null) { await mech.selectOption(summed); await P.waitForTimeout(150); }
  const obj = cs().locator('select[aria-label="Objective"]'); if ((await obj.inputValue()) !== '') { await obj.selectOption(''); await P.waitForTimeout(150); }
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.rules = await cs().evaluate(s => Object.fromEntries(['Armor stat', 'Damage', 'Attack mechanic', 'Objective', 'Points to win', 'Round limit', 'Ranged range'].map(l => { const e = s.querySelector(`[aria-label="${l}"]`); return [l, e?.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e?.value]; })));
  out.reactions = await cs().evaluate(s => s.querySelector('section[aria-label="Reaction settings"] .property-line')?.textContent);
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  const s = await bstate(); out.start = [s.brand, s.header, ...(s.liveStatus || [])].join(' / ');
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  if (s.brand === 'LIVE BATTLE' && /Bravo/.test(s.liveStatus?.[0] || '')) { await L.click(cc().locator('button', { hasText: /^End turn$/ })); await actWait(); out.bravoFirst = true; }
});
if (out.misplaced?.length || (await bstate()).brand !== 'LIVE BATTLE') return { stop: 'setup incomplete; mission left IN PROGRESS', out };
L.observe(`Roster ${JSON.stringify(out.roster)}. Rules ${JSON.stringify(out.rules)}; reactions "${out.reactions}". Start "${out.start}" ${JSON.stringify(out.startMsgs)}${out.bravoFirst ? '; Team Bravo went first and its turn was ended' : ''}.`);

// ---- check 1: one elimination ---------------------------------------------------------------
const c1 = {};
r = await L.step('QA Ranger #5 (10.5, 22.5) targets Bravo Leader #1 (10.5, 25.5); Manual dice entry Rolls "6, 6"; Ranged attack. Then read the board at Bravo Leader\'s position, QA Ranger #5\'s Target list, and Bravo Leader\'s readout in Active unit', 'Bravo Leader is eliminated, vanishes from the board, shows ELIMINATED and leaves the target list', async () => {
  await selectActive('^QA Ranger #5 ');
  c1.targetsBefore = (await bstate()).target?.options;
  c1.ground = await patch(11.5, 25.5); c1.tokenBefore = await patch(10.5, 25.5);
  c1.attack = await attack('^QA Ranger #5 ', '^Bravo Leader #1 ');
  await P.waitForTimeout(600);
  c1.tokenAfter = await patch(10.5, 25.5);
  c1.targetsAfter = (await bstate()).target?.options;
  await selectActive('^Bravo Leader #1 '); c1.readout = (await bstate()).unitHint; c1.leaderButtons = { ranged: (await bstate()).buttons?.['Ranged attack'], move: (await bstate()).buttons?.['Preview move'] };
  await selectActive('^QA Ranger #5 ');
  c1.metrics = { beforeVsGround: diff(c1.tokenBefore, c1.ground), afterVsGround: diff(c1.tokenAfter, c1.ground), beforeVsAfter: diff(c1.tokenBefore, c1.tokenAfter) };
});
L.observe(`Targets before ${JSON.stringify(c1.targetsBefore)}. Attack ${JSON.stringify(c1.attack)}. Board patch at 10.5,25.5 (share of pixels differing from open ground at 11.5,25.5): before ${c1.metrics.beforeVsGround}, after ${c1.metrics.afterVsGround}; before vs after ${c1.metrics.beforeVsAfter}. Targets after ${JSON.stringify(c1.targetsAfter)}. Bravo Leader readout "${c1.readout}" ${JSON.stringify(c1.leaderButtons)}.`);

// ---- check 2: last team standing -----------------------------------------------------------
const c2 = { kills: [] };
r = await L.step('With Rolls "6, 6": QA Ranger #5 attacks Bravo Trooper #2; QA Ranger #6 attacks Bravo Trooper #3; QA Ranger #6 attacks Bravo Scout #4. Then read the outcome, the message line, the event log and the scenario panel', 'Team Bravo is wiped out; "Winner: ..." shows and the message line names the same team', async () => {
  c2.kills.push(await attack('^QA Ranger #5 ', '^Bravo Trooper #2 '));
  c2.kills.push(await attack('^QA Ranger #6 ', '^Bravo Trooper #3 '));
  c2.kills.push(await attack('^QA Ranger #6 ', '^Bravo Scout #4 '));
  await P.waitForTimeout(600);
  const s = await bstate();
  c2.state = { brand: s.brand, badge: s.badge, header: s.header, live: s.liveStatus, outcome: s.outcome, status: s.status, scores: s.scores, messages: s.messages, latest: s.latest?.summary, details: s.latest?.details };
  c2.msgs = await msgs();
  c2.statusBar = await P.evaluate(() => document.querySelector('.status-notice')?.textContent ?? null);
  c2.scenario = await P.evaluate(() => document.querySelector('section[aria-label="Scenario, terrain and objectives"]')?.innerText.replace(/\s+/g, ' ').match(/Victory[^.]*\.[^.]*\./)?.[0] ?? null);
  c2.winnerTexts = await P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return [...(a?.querySelectorAll('*') ?? [])].filter(e => e.children.length === 0 && /winner|wins/i.test(e.textContent)).map(e => e.textContent.trim()).slice(0, 10); });
});
L.observe(`Kills: ${JSON.stringify(c2.kills)}. Final state ${JSON.stringify(c2.state)}. Messages ${JSON.stringify(c2.msgs)}; status bar "${c2.statusBar}"; scenario "${c2.scenario}"; winner texts ${JSON.stringify(c2.winnerTexts)}.`);

// ---- check 3: finished-battle controls -----------------------------------------------------
const c3 = {};
r = await L.step('After the finish, select QA Ranger #7 (2 AP) and read which battle controls are enabled', 'Action buttons, Pause and Run automation are disabled; Save, Export and Reset scenario snapshot stay available', async () => {
  await selectActive('^QA Ranger #7 ');
  c3.buttons = (await bstate()).buttons; c3.unit = (await bstate()).unitHint;
  c3.visible = await cc().evaluate(c => [...c.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height > 0).map(b => b.textContent.trim().replace(/\s+/g, ' ') + ':' + (b.disabled ? 'disabled' : 'enabled')));
});
L.observe(`QA Ranger #7 "${c3.unit}". Buttons ${JSON.stringify(c3.buttons)}.`);

out.c1 = { ...c1, ground: undefined, tokenBefore: undefined, tokenAfter: undefined }; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
