// M15-08A - re-run of M15-08 (BLOCKED: stale calibration after the M15-07 reload; hidden Objective select).
// M15-08 - Terrain and objective actions. Recorded setup: fresh whole-team "QA Terrain Battle" (QA
// Squad Team vs Team Bravo, seed 7, Damage 1, no Objective chosen). QA Ranger #5 at 14.5/33.5 (near
// Terminal 13,31 and Point of interest 15,31), #6 at 11.5/10.5 and QA Ranger Copy #8 at 10.5/12.5
// (near Building 01's east Doorway at 10,10.5), #7 at 9.5/34.5 (1 inch from the Objective 8,30 3x3);
// Team Bravo on y 22.5, far from all of them.
// Source: battleRuntime hack ("Terminal hacked and marked used." / "Hack check failed; action spent.",
// "Hacking requires a nearby terminal or access point.", "Terminal or access point is unavailable."),
// interact ("Interaction <op> applied.", "Door is locked.", "Interaction requires a nearby terrain element."),
// demolish ("<name> takes <n> damage; destroyed", "Choose nearby terrain to damage.", "Terrain is already
// destroyed."), capture ("Objective captured for 1 point.", "Actor is not within objective interaction range.",
// "Objective is contested."); with an Objective chosen at start, capture routes to the scenario objective.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const ID = { terminal: 'f16ef653-973d-4cf1-a5ab-29737a4f3a18', farTerminal: '28752213-cba6-49d3-a287-37221c00bc56', poi: 'bf9910e4-d483-4a46-9b86-70f3248a2d70', door: 'c25fbca1-b6a4-4837-8a7d-161c00d8aafb', objective: 'a943e2a9-1bf1-4dad-9aaa-e42094539dc7', far: 'f6360e01-0e1c-41aa-8e47-af88f58ea0a8' };
const openTerrain = async () => { const s = cc().locator('summary', { hasText: /^Terrain and objective$/ }); if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
const terrainSel = () => cc().locator('select[aria-label="Terrain"]');
// One terrain action: choose unit, terrain (by id) and door operation, press the button if enabled, and record.
const act = async (unitRe, terrainId, button, op) => {
  await selectActive(unitRe); await openTerrain();
  if (terrainId !== null) await terrainSel().selectOption(terrainId);
  if (op) await cc().locator('select[aria-label="Door operation"]').selectOption(op);
  await P.waitForTimeout(150);
  const s0 = await bstate();
  const btn = cc().locator('button', { hasText: new RegExp('^' + button + '( \\d+ AP)?$') });
  const state = (await btn.count()) === 1 ? ((await btn.isEnabled()) ? 'enabled' : 'disabled') : 'count ' + (await btn.count());
  if (state === 'enabled') { await L.click(btn); await actWait(); await P.waitForTimeout(300); }
  const s1 = await bstate();
  return { unit: unitRe, terrain: s0.buttons && await terrainSel().evaluate(e => e.selectedOptions[0]?.textContent), op: op ?? null, button, state, before: s0.unitHint, after: s1.unitHint, latestBefore: s0.latest?.summary, latest: s1.latest?.summary, details: s1.latest?.details, msgs: await msgs() };
};
const brief = (a) => `${a.unit.replace(/[\^#]/g, '').trim()} ${a.button}${a.op ? ' ' + a.op : ''} on "${a.terrain}" (${a.state}): ${a.before} -> ${a.after}; latest "${a.latest}" ${JSON.stringify(a.details)}; messages ${JSON.stringify(a.msgs)}`;
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M15-08A');

let r = await L.step('Recorded setup: Back to board editor (if live); begin a fresh "QA Terrain Battle" (Team Bravo + QA Squad Team); deploy QA Ranger #5 at 14,33, #6 at 11,10, #7 at 9,34 and QA Ranger Copy at 10,12, and Team Bravo at 10,22 / 12,22 / 14,22 / 16,22; in Rules & play set Whole team, no Objective, Seed 7, and Start battle', 'A fresh whole-team battle is live with QA units beside a terminal, a doorway and the objective', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ }).first();
  if (await back.count() && await back.isVisible()) { await L.click(back); await P.waitForTimeout(900); }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Terrain Battle');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  const roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent));
  const qaCells = [[14, 33], [11, 10], [9, 34], [10, 12]], bravoCells = [[10, 22], [12, 22], [14, 22], [16, 22]];
  const qa = roster.map((t, i) => [t, i]).filter(([t]) => t === 'QA Squad Team').map(([, i]) => i), bravo = roster.map((t, i) => [t, i]).filter(([t]) => t === 'Team Bravo').map(([, i]) => i);
  for (const [i, [x, y]] of [...qa.map((i, k) => [i, qaCells[k]]), ...bravo.map((i, k) => [i, bravoCells[k]])]) { await L.click(bp().locator('.deployment-roster button').nth(i)); await P.waitForTimeout(250); await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(x, y); }
  out.deployed = await bp().evaluate(a => a.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent ?? null);
  out.roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  const want = new Map([...qa.map((i, k) => [i, qaCells[k]]), ...bravo.map((i, k) => [i, bravoCells[k]])]);
  out.misplaced = out.roster.map((t, i) => { const w = want.get(i); const m = /Placed · ([\d.]+), ([\d.]+)/.exec(t); return w && !(m && Number(m[1]) === w[0] + 0.5 && Number(m[2]) === w[1] + 0.5) ? t : null; }).filter(Boolean);
  if (out.misplaced.length) return;
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  const chk = cs().locator('summary', { hasText: /^Checks and objective$/ });
  if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); }
  const obj = cs().locator('select[aria-label="Objective"]');
  out.objectiveOptions = await obj.evaluate(e => [...e.options].map(o => o.value + '=' + o.textContent));
  if (out.objectiveOptions.some(o => o.startsWith('='))) { await obj.selectOption(''); await P.waitForTimeout(150); }
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.rulesRead = await cs().evaluate(s => ({ objective: s.querySelector('select[aria-label="Objective"]')?.selectedOptions[0]?.textContent, damage: s.querySelector('[aria-label="Damage"]')?.value, interaction: s.querySelector('[aria-label="Interaction range"]')?.value, reactions: s.querySelector('section[aria-label="Reaction settings"] .property-line')?.textContent }));
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  out.start = await bstate();
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  if (out.start.brand === 'LIVE BATTLE' && /Bravo/.test(out.start.liveStatus?.[0] || '')) { await L.click(cc().locator('button', { hasText: /^End turn$/ })); await actWait(); out.bravoFirst = true; }
  out.terrainOptions = await P.evaluate(() => [...(document.querySelector('section[aria-label="Combat controls"] select[aria-label="Terrain"]')?.options ?? [])].map(o => o.value.slice(0, 8) + '=' + o.textContent));
});
if (out.misplaced?.length || (await bstate()).brand !== 'LIVE BATTLE') return { stop: 'setup incomplete; mission left IN PROGRESS', out };
L.observe(`Deployment "${out.deployed}"; roster ${JSON.stringify(out.roster)}. Objective options ${JSON.stringify(out.objectiveOptions)}. Rules ${JSON.stringify(out.rulesRead)}. Battle: ${out.start.brand}, ${out.start.header}, ${JSON.stringify(out.start.liveStatus)}${out.bravoFirst ? ' (Team Bravo first; its turn was ended)' : ''}. Terrain options: ${out.terrainOptions.length}.`);

const missing = Object.entries(ID).filter(([, v]) => !out.terrainOptions.some(o => o.startsWith(v.slice(0, 8)))).map(([k]) => k);
if (missing.length) return { stop: 'terrain ids missing; mission left IN PROGRESS', missing, options: out.terrainOptions };

// ---- check 1: hack and door operations -------------------------------------------------------
const c1 = [];
r = await L.step('QA Ranger #5 Hacks the Terminal at 13,31; QA Ranger #6 Interacts with Building 01\'s east Doorway: open, then close; QA Ranger Copy: lock, open (while locked), unlock', 'The hack resolves a check; each door operation applies, and opening a locked door is refused', async () => {
  c1.push(await act('^QA Ranger #5 ', ID.terminal, 'Hack'));
  c1.push(await act('^QA Ranger #6 ', ID.door, 'Interact', 'open'));
  c1.push(await act('^QA Ranger #6 ', ID.door, 'Interact', 'close'));
  c1.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'lock'));
  c1.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'open'));
  c1.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'unlock'));
});
L.observe(c1.map(brief).join(' || '));

// ---- check 2: damage terrain and refusals ----------------------------------------------------
const c2 = [];
r = await L.step('QA Ranger #5: Damage terrain on the Point of interest at 15,31, then again; Hack the Point of interest; Hack the Terminal again; QA Ranger #7: Damage terrain on Building 03 (far away) and Interact with the far Terminal at 30,24', 'Damage terrain damages the chosen terrain; each illegal attempt shows its refusal and changes nothing', async () => {
  c2.push(await act('^QA Ranger #5 ', ID.poi, 'Damage terrain'));
  c2.push(await act('^QA Ranger #5 ', ID.poi, 'Damage terrain'));
  c2.push(await act('^QA Ranger #5 ', ID.poi, 'Hack'));
  c2.push(await act('^QA Ranger #5 ', ID.terminal, 'Hack'));
  c2.push(await act('^QA Ranger #7 ', ID.far, 'Damage terrain'));
  c2.push(await act('^QA Ranger #7 ', ID.farTerminal, 'Interact'));
});
L.observe(c2.map(brief).join(' || '));

// ---- check 3a: capture with no Objective chosen -------------------------------------------------
const c3 = {};
r = await L.step('QA Ranger #7 (1 inch from the Objective marker) presses Capture, with no Objective chosen for this battle', 'Capture scores or gives an actionable reason', async () => {
  c3.none = await act('^QA Ranger #7 ', null, 'Capture');
  c3.scores = (await bstate()).scores;
});
L.observe(`${brief(c3.none)}; scores ${JSON.stringify(c3.scores)}.`);

// ---- check 1 completion: next QA turn opens the unlocked door ---------------------------------
r = await L.step('End turn for QA Squad Team and for Team Bravo; in round 2, QA Ranger #6 Interacts with the Doorway: open; then Save and read the door and terminal state from the saved battle', 'The unlocked door opens; the saved battle holds the door and terminal states', async () => {
  c1.endQa = await (async () => { const b = cc().locator('button', { hasText: /^End turn$/ }); if (await b.isEnabled()) { await L.click(b); await actWait(); } return (await bstate()).liveStatus; })();
  c1.endBravo = await (async () => { const b = cc().locator('button', { hasText: /^End turn$/ }); if (await b.isEnabled()) { await L.click(b); await actWait(); } const s = await bstate(); return [s.header, ...(s.liveStatus || [])]; })();
  c1.reopen = await act('^QA Ranger #6 ', ID.door, 'Interact', 'open');
  const save = cc().locator('button', { hasText: /^Save$/ }); if (await save.isEnabled()) { await L.click(save); await P.waitForTimeout(500); }
  c1.saved = await P.evaluate((ids) => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); const st = r?.setup?.spatial?.states ?? {}; return { door: st[ids.door] ?? null, terminal: st[ids.terminal] ?? null, poi: st[ids.poi] ?? null }; }, ID);
});
L.observe(`End turn -> ${JSON.stringify(c1.endQa)}; End turn -> ${JSON.stringify(c1.endBravo)}. ${brief(c1.reopen)}. Saved terrain states ${JSON.stringify(c1.saved)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
