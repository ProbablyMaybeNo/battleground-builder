// M16-03 - Objective checks and objective manual dice (S1). Follows PHASE2-QUICKSTART "First battle in five
// minutes" with verification/phase2-first-battle.json: capture objective (check "hacking", 1 AP) -> pending
// objective check; Save portable battle; reload; Load portable battle; Objective manual dice 6; Resolve
// objective check -> "Cyan wins; the log records one check and one AP spent."
// Source: battleRuntime executeBattleAction line 364 ("Resolve the pending objective check first."),
// Phase2BattleControls pending group, CombatPanel dispatch (replaces manualRolls on any action carrying the key
// with the combat "Rolls" field; the S1 suspicion).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const FIXTURE = 'D:/AI-Workstation/Battleground-builder-live-qa/verification/phase2-first-battle.json';
const out = {};
const pendingGroup = () => P.locator('[role="group"][aria-label="Pending objective check"]');
const state = async () => { const s = await bstate(); return { brand: s.brand, header: s.header, live: s.liveStatus, outcome: s.outcome, unit: s.unitHint, scores: s.scores?.[0], latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs(), pending: (await pendingGroup().count()) > 0, log: await cc().evaluate(c => [...c.querySelectorAll('summary')].map(x => x.textContent).find(t => /^Full event log/.test(t)) ?? null).catch(() => null), obj: await objSnap() }; };
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-03');

let r = await L.step('Recorded setup (PHASE2-QUICKSTART "First battle in five minutes", step 1): open "Battle files and examples", press "Import battle" and choose verification/phase2-first-battle.json', 'The first-battle fixture loads as a live battle', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  const live = (await bstate()).brand === 'LIVE BATTLE';
  await openSummaryIn(bp(), live ? 'Battle files and examples' : 'Demos and saved battles');
  const btn = bp().locator('button', { hasText: /^Import battle$/ });
  out.importBtn = (await btn.count()) === 1 && await btn.isVisible() && await btn.isEnabled();
  if (out.importBtn) { const [fc] = await Promise.all([P.waitForEvent('filechooser', { timeout: 8000 }), L.click(btn)]); await fc.setFiles(FIXTURE); await P.waitForTimeout(2000); }
  out.loaded = await state(); out.active = (await bstate()).active?.options;
});
L.observe(`Import button ${out.importBtn}. Loaded ${JSON.stringify(out.loaded)}; units ${JSON.stringify(out.active)}.`);
if (out.loaded?.brand !== 'LIVE BATTLE') return { stop: 'fixture not loaded', out };

const c1 = {};
r = await L.step('Step 2-3: choose the first Cyan Scout (Scout #1) as Active unit and press "capture objective"; then, with the check pending, press End turn, commit a move to 8 / 10, and press "Rest / recover"', 'A "Pending objective check" opens without spending AP or dice, and other actions are refused with "Resolve the pending objective check first."', async () => {
  await selectActive('^Scout #1 ');
  c1.before = await state();
  c1.capture = await press(objBtn('capture'));
  c1.pending = await state();
  c1.endTurn = await press(endTurnBtn()); c1.afterEnd = { msgs: await msgs(), live: (await bstate()).liveStatus };
  c1.move = await moveTo(8, 10); c1.afterMove = { msgs: await msgs(), unit: (await bstate()).unitHint };
  await openSummaryIn(cc(), 'Resource operations and recovery');
  c1.rest = await press(cc().locator('button', { hasText: /^Rest \/ recover$/ })); c1.afterRest = { msgs: await msgs(), latest: (await bstate()).latest?.summary };
  c1.after = await state();
});
L.observe(`Before ${JSON.stringify(c1.before)}. capture ${c1.capture} -> ${JSON.stringify(c1.pending)}. End turn ${c1.endTurn}: ${JSON.stringify(c1.afterEnd)}. Move ${JSON.stringify(c1.move)}: ${JSON.stringify(c1.afterMove)}. Rest / recover ${c1.rest}: ${JSON.stringify(c1.afterRest)}. After ${JSON.stringify({ pending: c1.after.pending, unit: c1.after.unit, log: c1.after.log, latest: c1.after.latest })}.`);

const c3 = {};
r = await L.step('Step 4: press Save (quick save); open "Portable saves and recovery" and press "Save portable battle"; reload the page; open "Demos and saved battles" > "Portable saves and recovery" and press "Load portable battle"', 'The pending objective check is still pending after the reload', async () => {
  c3.save = await press(cc().locator('button', { hasText: /^Save$/ })); c3.saveMsgs = await msgs();
  await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery');
  c3.portable = await press(cc().locator('button', { hasText: /^Save portable battle$/ })); await P.waitForTimeout(800); c3.portableMsgs = await msgs();
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  c3.afterReload = (await bstate()).brand;
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  await openSummaryIn(bp(), 'Demos and saved battles'); await openSummaryIn(bp(), 'Portable saves and recovery');
  c3.load = await press(bp().locator('button', { hasText: /^Load portable battle$/ })); await P.waitForTimeout(1500);
  await selectActive('^Scout #1 ');
  c3.loaded = await state();
});
L.observe(`Save ${c3.save} ${JSON.stringify(c3.saveMsgs)}; Save portable battle ${c3.portable} ${JSON.stringify(c3.portableMsgs)}. After reload "${c3.afterReload}". Load portable battle ${c3.load}: ${JSON.stringify(c3.loaded)}.`);

const c2 = {};
r = await L.step('Step 5: enter 6 in "Objective manual dice" and press "Resolve objective check"', 'Documented result: Cyan wins, and the log records one check and one AP spent (record whether the check used the entered 6)', async () => {
  c2.rolls = await cc().locator('input[aria-label="Rolls"]').inputValue().catch(() => null);
  const dice = pendingGroup().locator('input[aria-label="Objective manual dice"]');
  if ((await dice.count()) === 1 && await dice.isVisible()) await setValue(dice, '6');
  c2.resolve = await press(pendingGroup().locator('button', { hasText: /^Resolve objective check$/ }));
  c2.after = await state();
  c2.p2log = await P.evaluate(() => { const sc = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); const d = [...(sc?.querySelectorAll('details') ?? [])].find(x => /Phase 2 event log/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ').slice(0, 1200) : null; });
});
L.observe(`Combat Rolls field "${c2.rolls}". Resolve ${c2.resolve}: ${JSON.stringify(c2.after)}. Phase 2 log: ${JSON.stringify(c2.p2log)}.`);

const s1 = {};
r = await L.step('S1 variant: "Load portable battle" again (check pending); in Manual dice entry set the combat Rolls field to "1"; enter 6 in "Objective manual dice" and press "Resolve objective check"; then clear the Rolls field', 'Record which dice the objective check used when the combat Rolls field is filled', async () => {
  await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery');
  s1.load = await press(cc().locator('button', { hasText: /^Load portable battle$/ })); await P.waitForTimeout(1500);
  await selectActive('^Scout #1 ');
  s1.loaded = { pending: (await pendingGroup().count()) > 0, unit: (await bstate()).unitHint };
  await openSummaryIn(cc(), 'Manual dice entry');
  const rolls = cc().locator('input[aria-label="Rolls"]'); if ((await rolls.count()) === 1 && await rolls.isVisible()) await setValue(rolls, '1');
  s1.rolls = await rolls.inputValue().catch(() => null);
  const dice = pendingGroup().locator('input[aria-label="Objective manual dice"]');
  if ((await dice.count()) === 1 && await dice.isVisible()) await setValue(dice, '6');
  s1.resolve = await press(pendingGroup().locator('button', { hasText: /^Resolve objective check$/ }));
  s1.after = await state();
  if ((await rolls.count()) === 1 && await rolls.isVisible()) await setValue(rolls, '');
  s1.cleared = await rolls.inputValue().catch(() => null);
});
L.observe(`Load ${s1.load}: ${JSON.stringify(s1.loaded)}. Rolls "${s1.rolls}". Resolve ${s1.resolve}: ${JSON.stringify(s1.after)}. Rolls cleared to "${s1.cleared}".`);

out.c1 = c1; out.c3 = c3; out.c2 = c2; out.s1 = s1;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
