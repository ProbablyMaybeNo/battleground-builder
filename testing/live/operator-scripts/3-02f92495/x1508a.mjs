// M15-08A continuation: interaction 1 deployed 7/8 exactly; QA Ranger (#6) stayed in Reserve at cell 11,10.
if (!L.active || L.active.id !== 'M15-08A') return { aborted: 'M15-08A not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const hover = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(400); };
const clickAt = async (x, y) => { await hover(x, y); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const panelMsgs = () => bp().evaluate(a => [...a.querySelectorAll('[role="status"], [role="alert"]')].filter(p => p.offsetParent !== null).map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()).slice(0, 6));
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const ID = { terminal: 'f16ef653-973d-4cf1-a5ab-29737a4f3a18', farTerminal: '28752213-cba6-49d3-a287-37221c00bc56', poi: 'bf9910e4-d483-4a46-9b86-70f3248a2d70', door: 'c25fbca1-b6a4-4837-8a7d-161c00d8aafb', objective: 'a943e2a9-1bf1-4dad-9aaa-e42094539dc7', far: 'f6360e01-0e1c-41aa-8e47-af88f58ea0a8' };
const openTerrain = async () => { const s = cc().locator('summary', { hasText: /^Terrain and objective$/ }); if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
const terrainSel = () => cc().locator('select[aria-label="Terrain"]');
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
  return { unit: unitRe, terrain: await terrainSel().evaluate(e => e.selectedOptions[0]?.textContent), op: op ?? null, button, state, before: s0.unitHint, after: s1.unitHint, latest: s1.latest?.summary, details: s1.latest?.details, msgs: await msgs(), scores: s1.scores?.[0] };
};
const brief = (a) => `${a.unit.replace(/[\^#]/g, '').trim()} ${a.button}${a.op ? ' ' + a.op : ''} on "${a.terrain}" (${a.state}): ${a.before} -> ${a.after}; latest "${a.latest}" ${JSON.stringify(a.details)}; messages ${JSON.stringify(a.msgs)}`;
const endTurn = async () => { const b = cc().locator('button', { hasText: /^End turn$/ }); if (await b.isEnabled()) { await L.click(b); await actWait(); } const s = await bstate(); return [s.header, ...(s.liveStatus || [])].join(' / '); };
const rosterRow = (i) => bp().locator('.deployment-roster button').nth(i);

let r = await L.step('Select the Reserve QA Ranger (#6) in the roster, Arm placement and click cell 11,10 again, reading the placement message; then Arm placement and click 12,33 (clear ground beside the Terminal and the Objective)', 'The refusal at 11,10 is readable; the unit places at 12.5, 33.5', async () => {
  const roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  const idx = roster.findIndex(t => /QA Ranger \/ Fire team · Reserve/.test(t)); out.idx = idx;
  await L.click(rosterRow(idx)); await P.waitForTimeout(250);
  await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250);
  await hover(11, 10); out.ghost = await P.evaluate(() => [...document.querySelectorAll('canvas ~ *, .board-overlay, [class*="ghost"]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 4));
  await clickAt(11, 10);
  out.at1110 = { row: (await rosterRow(idx).textContent()).trim().replace(/\s+/g, ' '), msgs: await panelMsgs(), status: await P.evaluate(() => document.querySelector('.status-notice')?.textContent ?? null) };
  if (/Reserve/.test(out.at1110.row)) { await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(12, 33); }
  out.row = (await rosterRow(idx).textContent()).trim().replace(/\s+/g, ' ');
  out.readiness = await bp().evaluate(a => a.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent ?? null);
});
L.observe(`Ghost text ${JSON.stringify(out.ghost)}. Click at 11,10: ${JSON.stringify(out.at1110)}. Final row "${out.row}"; readiness "${out.readiness}".`);
if (!/Placed · 12\.5, 33\.5/.test(out.row || '')) return { stop: 'placement', out };

r = await L.step('Rules & play: Whole team; open "Checks and objective" and set no Objective; Seed 7; Start battle', 'The battle starts LIVE with no objective chosen', async () => {
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  const chk = cs().locator('summary', { hasText: /^Checks and objective$/ });
  if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); }
  const obj = cs().locator('select[aria-label="Objective"]');
  out.objectiveOptions = await obj.evaluate(e => [...e.options].map(o => o.value.slice(0, 8) + '=' + o.textContent));
  if (out.objectiveOptions.some(o => o.startsWith('=')) && await obj.isVisible()) { await obj.selectOption(''); await P.waitForTimeout(150); }
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.rulesRead = await cs().evaluate(s => ({ objective: s.querySelector('select[aria-label="Objective"]')?.selectedOptions[0]?.textContent, damage: s.querySelector('[aria-label="Damage"]')?.value, interaction: s.querySelector('[aria-label="Interaction range"]')?.value, reactions: s.querySelector('section[aria-label="Reaction settings"] .property-line')?.textContent }));
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  const s = await bstate(); out.start = [s.brand, s.header, ...(s.liveStatus || [])].join(' / ');
  out.startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  if (s.brand === 'LIVE BATTLE' && /Bravo/.test(s.liveStatus?.[0] || '')) out.bravoFirst = await endTurn();
  out.terrainOptions = await P.evaluate(() => [...(document.querySelector('section[aria-label="Combat controls"] select[aria-label="Terrain"]')?.options ?? [])].map(o => o.value.slice(0, 8)));
});
L.observe(`Objective options ${JSON.stringify(out.objectiveOptions)}; rules ${JSON.stringify(out.rulesRead)}; start "${out.start}" ${JSON.stringify(out.startMsgs)}${out.bravoFirst ? '; Team Bravo went first and its turn was ended: ' + out.bravoFirst : ''}.`);
if ((await bstate()).brand !== 'LIVE BATTLE') return { stop: 'no battle', out };
const missing = Object.entries(ID).filter(([, v]) => !out.terrainOptions.includes(v.slice(0, 8))).map(([k]) => k);
if (missing.length) return { stop: 'terrain ids missing', missing };

// ---- round 1 -----------------------------------------------------------------------------
const R1 = [];
r = await L.step('Round 1. QA Ranger #5: Hack the Point of interest (not a terminal), then Hack the Terminal at 13,31, then Damage terrain on the Point of interest at 15,31. QA Ranger #7: Damage terrain on Building 03 (far), Interact with the far Terminal at 30,24, then Capture (no Objective chosen). QA Ranger Copy: Interact with Building 01\'s east Doorway: open, then close', 'Illegal attempts are refused with their messages; the hack resolves a check; the POI takes damage; the door opens and closes; Capture scores or gives an actionable reason', async () => {
  R1.push(await act('^QA Ranger #5 ', ID.poi, 'Hack'));
  R1.push(await act('^QA Ranger #5 ', ID.terminal, 'Hack'));
  R1.push(await act('^QA Ranger #5 ', ID.poi, 'Damage terrain'));
  R1.push(await act('^QA Ranger #7 ', ID.far, 'Damage terrain'));
  R1.push(await act('^QA Ranger #7 ', ID.farTerminal, 'Interact'));
  R1.push(await act('^QA Ranger #7 ', null, 'Capture'));
  R1.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'open'));
  R1.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'close'));
});
L.observe(R1.map(brief).join(' || '));

// ---- round 2 -----------------------------------------------------------------------------
const R2 = [];
r = await L.step('End turn (QA) and End turn (Bravo). Round 2. QA Ranger Copy: Interact with the Doorway: lock, open (while locked), unlock. QA Ranger #5: Damage terrain on the destroyed Point of interest, then Hack the Terminal again', 'Lock and unlock apply and a locked door refuses to open; damaging destroyed terrain is refused; a used terminal is refused (or a failed hack can be retried)', async () => {
  R2.push({ end: await endTurn() }); R2.push({ end: await endTurn() });
  R2.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'lock'));
  R2.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'open'));
  R2.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'unlock'));
  R2.push(await act('^QA Ranger #5 ', ID.poi, 'Damage terrain'));
  R2.push(await act('^QA Ranger #5 ', ID.terminal, 'Hack'));
});
L.observe(R2.map(x => x.end ? 'End turn -> ' + x.end : brief(x)).join(' || '));

// ---- round 3 -----------------------------------------------------------------------------
const R3 = [];
r = await L.step('End turn (QA) and End turn (Bravo). Round 3. QA Ranger Copy: Interact with the Doorway: open. Then Save and read the saved door, terminal and Point of interest states', 'The unlocked door opens, and the saved battle holds the terrain states', async () => {
  R3.push({ end: await endTurn() }); R3.push({ end: await endTurn() });
  R3.push(await act('^QA Ranger Copy #8 ', ID.door, 'Interact', 'open'));
  const save = cc().locator('button', { hasText: /^Save$/ }); if (await save.isEnabled()) { await L.click(save); await P.waitForTimeout(500); }
  out.saved = await P.evaluate((ids) => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); const st = r?.setup?.spatial?.states ?? {}; return { door: st[ids.door] ?? null, terminal: st[ids.terminal] ?? null, poi: st[ids.poi] ?? null, round: r?.round }; }, ID);
});
L.observe(R3.map(x => x.end ? 'End turn -> ' + x.end : brief(x)).join(' || ') + ` Saved states ${JSON.stringify(out.saved)}.`);

out.R1 = R1; out.R2 = R2; out.R3 = R3;
out.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 200));
out.interactions = L.active.interactions.map(x => x.number + ':' + (x.error ? x.error.slice(0, 150) : 'ok'));
return out;
