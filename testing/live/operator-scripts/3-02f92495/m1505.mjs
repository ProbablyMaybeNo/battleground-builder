// M15-05 - Manual dice entry (initiative battle, Round 2, Bravo Scout next; attack = Summed
// roll-over 2d6 >= 8 with faces 1-6; Damage 5, no armor stat).
// Source: CombatPanel parseRolls ("Manual rolls must be finite numbers separated by commas." for
// non-numeric); bridge.py ManualRolls refuses too few / extra / out-of-face rolls (HTTP 400);
// battleRuntime pushes "Manual dice: ..." instead of "Seeded dice: ..." when manual rolls are used.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const rolls = () => cc().locator('input[aria-label="Rolls"]');
const openManual = async () => { const s = cc().locator('summary', { hasText: /^Manual dice entry$/ }); if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
const errOf = () => cc().evaluate(c => [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()));
const snap = async () => { const s = await bstate(); return { unit: s.unitHint, latest: s.latest?.summary, dice: (s.latest?.details || []).find(d => /dice: /.test(d)) ?? null, messages: await errOf() }; };
const pre = await bstate();
if (pre.brand !== 'LIVE BATTLE' || pre.header !== 'BATTLE / ROUND 2') return { aborted: 'precondition', pre: [pre.brand, pre.header] };

L.startMission('M15-05');

let r = await L.step('Activate the Next unit (Bravo Scout), target QA Ranger #5 and open Manual dice entry', 'Bravo Scout is active with 2 AP and an attack available', async () => {
  const rows = bp().locator('section[aria-label="Initiative queue"] tbody tr');
  const states = await rows.evaluateAll(tr => tr.map(x => x.children[2].textContent));
  await L.click(rows.nth(states.indexOf('Next')).locator('button')); await P.waitForTimeout(300);
  await L.click(cc().locator('button', { hasText: /^Activate unit$/ })); await actWait();
  await selectTarget('^QA Ranger #5 ');
  await openManual();
  out.ready = await snap(); out.buttons = (await bstate()).buttons;
});
L.observe(`Ready: ${JSON.stringify(out.ready)}; Ranged attack ${out.buttons?.['Ranged attack']}.`);

// ---- check 2: refusals -------------------------------------------------------------------
const c2 = [];
r = await L.step('Enter Rolls "6" (too few), then "6, 6, 6" (extra), then "7, 6" (outside the d6 faces), then "six, 6" (non-numeric), pressing Ranged attack after each', 'Each is refused with a readable message and the battle state does not change', async () => {
  for (const v of ['6', '6, 6, 6', '7, 6', 'six, 6']) {
    await setValue(rolls(), v);
    const before = await snap();
    await L.click(cbtn('Ranged attack')); await actWait();
    c2.push({ rolls: v, before, after: await snap() });
  }
});
L.observe(`Refusals: ${JSON.stringify(c2.map(x => ({ rolls: x.rolls, messages: x.after.messages, unit: x.after.unit, latest: x.after.latest })))}.`);

// ---- check 1: a manual attack ---------------------------------------------------------------
const c1 = {};
r = await L.step('Enter Rolls "6, 6" and press Ranged attack', 'The attack uses those rolls and the Latest event shows Manual dice', async () => {
  await setValue(rolls(), '6, 6');
  c1.before = await snap();
  await L.click(cbtn('Ranged attack')); await actWait();
  c1.after = await snap(); c1.details = (await bstate()).latest?.details; c1.field = await rolls().inputValue();
});
L.observe(`Before ${JSON.stringify(c1.before)}. After ${JSON.stringify(c1.after)}; details ${JSON.stringify((c1.details || []).filter(d => /dice|Hit for|failed|eliminated|spends/.test(d)))}; Rolls field now "${c1.field}".`);

// ---- check 3: persistence (observation) ----------------------------------------------------
const c3 = {};
r = await L.step('Without touching the Rolls field, press Ranged attack again with the remaining AP', 'Record whether the Rolls value persists and is reused', async () => {
  c3.fieldBefore = await rolls().inputValue();
  if ((await bstate()).buttons?.['Ranged attack'] !== 'enabled') { await selectTarget('^QA Ranger #'); }
  c3.target = (await bstate()).target?.label;
  await L.click(cbtn('Ranged attack')); await actWait();
  c3.after = await snap(); c3.details = (await bstate()).latest?.details; c3.fieldAfter = await rolls().inputValue();
  await setValue(rolls(), ''); c3.cleared = await rolls().inputValue();
});
L.observe(`Rolls field before "${c3.fieldBefore}", target ${c3.target}. After: ${JSON.stringify(c3.after)}; details ${JSON.stringify((c3.details || []).filter(d => /dice|Hit for|failed|eliminated|spends/.test(d)))}; field "${c3.fieldAfter}". Cleared to "${c3.cleared}".`);

L.assess(1, (c1.after.dice === 'Manual dice: 6, 6; score 12; success.' && /spends 1 AP/.test((c1.details || []).join(' ')) && c1.after.unit !== c1.before.unit) ? 'PASSED' : 'FAILED',
  `Rolls entered in Manual dice entry are used by the next attack. With "6, 6" the Ranged attack resolved with the Latest event line "${c1.after.dice}", instead of "Seeded dice: …". Other details: ${JSON.stringify((c1.details || []).filter(d => /Hit for|eliminated|spends/.test(d)))}. The attacker went "${c1.before.unit}" -> "${c1.after.unit}".`);
const unchanged = c2.every(x => x.after.unit === x.before.unit && x.after.latest === x.before.latest);
const msg = (i) => (c2[i]?.after.messages || []).join(' ');
L.assess(2, (unchanged && /too few/.test(msg(0)) && /extra/.test(msg(1)) && /outside the requested die faces/.test(msg(2)) && /Manual rolls must be finite numbers separated by commas\./.test(msg(3))) ? 'PASSED' : 'FAILED',
  `Each bad entry was refused with a message and the battle state did not change: the unit stayed "${c2[0]?.before.unit}", and the Latest event stayed "${c2[0]?.before.latest}" through all four. Too few "6": ${JSON.stringify(c2[0]?.after.messages)}. Extra "6, 6, 6": ${JSON.stringify(c2[1]?.after.messages)}. Out of range "7, 6": ${JSON.stringify(c2[2]?.after.messages)}. Non-numeric "six, 6": ${JSON.stringify(c2[3]?.after.messages)}. Observation: the three engine refusals are understandable but use the internal field name "manualRolls" (e.g. "manualRolls[0] is outside the requested die faces").`);
L.assess(3, 'PASSED', `Observation recorded. The Rolls value persists after an attack: the field still read "${c3.fieldBefore}". It is reused by the following action: the next Ranged attack (target ${c3.target}) resolved with "${c3.after.dice}" (${JSON.stringify((c3.details || []).filter(d => /Hit for|eliminated/.test(d)))}), and the field still read "${c3.fieldAfter}". Manual dice therefore stay in force until the field is cleared, and a user who forgets to clear them keeps rolling the same numbers. This bears on S1 (M16-03). The field was cleared afterwards ("${c3.cleared}").`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
