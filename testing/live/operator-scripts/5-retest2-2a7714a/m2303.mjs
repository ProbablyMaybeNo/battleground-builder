if (L.active) return { aborted: 'mission active: ' + L.active.id };
const FIXTURE = 'D:/AI-Workstation/Battleground-builder-retest-2a7714a/verification/phase2-first-battle.json';
const out = {};
const pendingGroup = () => P.locator('[role="group"][aria-label="Pending objective check"]');
const lastCheck = () => P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); const e = r?.events?.at(-1); const a = e?.check?.result?.audit ?? {}; return e ? { summary: e.summary, details: (e.details ?? []).slice(0, 4), manualKey: 'manualRolls' in a, manualRolls: a.manualRolls ?? null, rolls: a.rolls ?? e.check?.result?.rolls ?? null, kept: e.check?.result?.kept ?? null, success: e.check?.result?.success ?? null, seed: e.check?.seed ?? null } : null; });
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };
L.startMission('M23-03');
await L.step('Recorded setup (PHASE2-QUICKSTART "First battle in five minutes", step 1): open "Battle files and examples", press "Import battle" and choose verification/phase2-first-battle.json', 'The first-battle fixture loads as a live battle', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  const live = (await bstate()).brand === 'LIVE BATTLE';
  await openSummaryIn(bp(), live ? 'Battle files and examples' : 'Demos and saved battles');
  const btn = bp().locator('button', { hasText: /^Import battle$/ });
  out.importBtn = (await btn.count()) === 1 && await btn.isVisible() && await btn.isEnabled();
  if (out.importBtn) { const [fc] = await Promise.all([P.waitForEvent('filechooser', { timeout: 8000 }), L.click(btn)]); await fc.setFiles(FIXTURE); await P.waitForTimeout(2000); }
  const s = await bstate(); out.loaded = { brand: s.brand, header: s.header, live: s.liveStatus, msgs: await msgs(), units: s.active?.options };
});
L.observe(`Import ${out.importBtn}: ${JSON.stringify(out.loaded)}.`);
if (out.loaded.brand !== 'LIVE BATTLE') return { stop: 'fixture not loaded', out };
await L.step('Recorded setup (steps 2-3): choose Scout #1 as Active unit and press "capture objective"', 'A "Pending objective check" opens', async () => {
  await selectActive('^Scout #1 ');
  out.capture = await press(objBtn('capture'));
  const s = await bstate(); out.pending = { group: (await pendingGroup().count()) > 0, latest: s.latest?.summary, details: s.latest?.details, unit: s.unitHint };
});
L.observe(`capture objective ${out.capture}: ${JSON.stringify(out.pending)}.`);
if (!out.pending.group) return { stop: 'no pending check', out };
await L.step('Recorded setup: with the check pending, open "Battle files and examples" > "Portable saves and recovery" and press "Save portable battle"', 'The pending state is saved so each variant can reload it', async () => {
  await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery');
  out.portable = await press(cc().locator('button', { hasText: /^Save portable battle$/ })); await P.waitForTimeout(800); out.portableMsgs = await msgs();
});
L.observe(`Save portable battle ${out.portable}: ${JSON.stringify(out.portableMsgs)}.`);
const run = async (rollsValue, dieValue) => {
  const o = {};
  await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery');
  o.load = await press(cc().locator('button', { hasText: /^Load portable battle$/ })); await P.waitForTimeout(1500);
  await selectActive('^Scout #1 ');
  o.pendingAfterLoad = (await pendingGroup().count()) > 0;
  await openSummaryIn(cc(), 'Manual dice entry');
  const rolls = cc().locator('input[aria-label="Rolls"]');
  o.rollsSet = (await rolls.count()) === 1 && await rolls.isVisible() ? (await setValue(rolls, rollsValue), 'set') : 'unavailable';
  o.rolls = await rolls.inputValue().catch(() => null);
  const dice = pendingGroup().locator('input[aria-label="Objective manual dice"]');
  o.diceSet = (await dice.count()) === 1 && await dice.isVisible() ? (await setValue(dice, dieValue), 'set') : 'unavailable';
  o.entered = await dice.inputValue().catch(() => null);
  o.resolve = await press(pendingGroup().locator('button', { hasText: /^Resolve objective check$/ }));
  const s = await bstate(); o.latest = s.latest?.summary; o.details = s.latest?.details; o.outcome = s.outcome; o.scores = s.scores?.[0];
  o.save = await press(cc().locator('button', { hasText: /^Save$/ })); o.check = await lastCheck();
  return o;
};
const V = [['', '1', 'Check 1: Load portable battle; leave the combat Rolls field EMPTY; enter 1 in Objective manual dice; Resolve objective check; Save and read the dice on the resolving event', 'The check fails using the entered [1]'],
           ['1', '6', 'Check 2: Load portable battle; set the combat Rolls field to "1"; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice', 'The check succeeds using the entered [6], not the combat Rolls value'],
           ['', '6', 'Check 3 (PHASE2-QUICKSTART step 5): Load portable battle; clear the combat Rolls field; enter 6 in Objective manual dice; Resolve objective check; Save and read the dice', 'Cyan wins; the check used [6]']];
out.variants = [];
for (const [rv, dv, label, expected] of V) {
  let o;
  await L.step(label, expected, async () => { o = await run(rv, dv); });
  L.observe(`Load ${o.load} (pending after load ${o.pendingAfterLoad}); combat Rolls ${o.rollsSet} "${o.rolls}"; Objective manual dice ${o.diceSet} "${o.entered}". Resolve ${o.resolve}: latest "${o.latest}" ${JSON.stringify(o.details)}; outcome ${JSON.stringify(o.outcome)}; ${o.scores}. Quick Save ${o.save}; resolving event in the save: ${JSON.stringify(o.check)}.`);
  out.variants.push(o);
}
out.errors = L.active.errors;
return out;
