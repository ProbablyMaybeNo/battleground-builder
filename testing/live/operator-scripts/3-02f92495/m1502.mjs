// M15-02 - Whole-team turns and attacks (battle from M15-01: Round 1, Team Bravo to act).
// Source (battleRuntime.attack): details list "<unit> spends N AP; M remaining.", range/cover,
// sight explanation, dice/audit lines and either "The attack check failed." or "Hit for D damage
// (armor A, penetration P)."; an attack beyond range or without sight throws "Attack requires a
// clear sight line and a valid range band."; the Ranged/Melee buttons need canAct && target &&
// affordable, and the Action costs table shows "Affordable" / "Insufficient AP/resources".
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const costTable = () => cc().evaluate(c => { const d = [...c.querySelectorAll('details')].find(x => /^Action costs/.test(x.querySelector('summary')?.textContent ?? '')); return d ? { summary: d.querySelector('summary').textContent, rows: [...d.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent).join(' | ')), hint: d.querySelector('p.hint')?.textContent } : null; });
const openCosts = async () => { const s = cc().locator('summary', { hasText: /^Action costs/ }); if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
const pre = await bstate();
if (pre.brand !== 'LIVE BATTLE' || pre.liveStatus?.[0] !== 'Team Bravo' || pre.header !== 'BATTLE / ROUND 1') return { aborted: 'precondition', pre: { brand: pre.brand, live: pre.liveStatus, header: pre.header } };

L.startMission('M15-02');

// ---- check 1 -----------------------------------------------------------------------
const c1 = { attacks: [] };
let r = await L.step('Active unit: Bravo Scout #8 (on Platform 01); read the Target list; target Alpha Scout #4 and press Ranged attack; repeat with Bravo Scout, then Bravo Trooper #7 on Alpha Trooper #3, until an attack hits', 'Each attack resolves through the bridge and the Latest event shows dice and AP; a hit also shows damage', async () => {
  await selectActive('^Bravo Scout #8 ');
  c1.targetOptions = (await bstate()).target?.options;
  const plan = [['^Bravo Scout #8 ', '^Alpha Scout #4 '], ['^Bravo Scout #8 ', '^Alpha Scout #4 '], ['^Bravo Trooper #7 ', '^Alpha Trooper #3 '], ['^Bravo Trooper #7 ', '^Alpha Trooper #3 ']];
  for (const [a, t] of plan) {
    await selectActive(a); await selectTarget(t);
    const before = await bstate();
    if (before.buttons?.['Ranged attack'] !== 'enabled') { c1.attacks.push({ a, t, skipped: before.unitHint }); continue; }
    await L.click(cbtn('Ranged attack')); await actWait();
    const s = await bstate();
    c1.attacks.push({ a, t, unitBefore: before.unitHint, unitAfter: s.unitHint, latest: s.latest?.details, message: s.messages });
    if ((s.latest?.details || []).some(d => /^Hit for/.test(d))) break;
  }
});
const hit = c1.attacks.find(x => (x.latest || []).some(d => /^Hit for/.test(d)));
L.observe(`Target options for Bravo Scout: ${JSON.stringify(c1.targetOptions)}. Attacks: ${JSON.stringify(c1.attacks.map(x => ({ a: x.a, t: x.t, before: x.unitBefore, after: x.unitAfter, key: (x.latest || []).filter(d => /spends|Range \d|Seeded|Hit for|failed|eliminated/.test(d)) })))}.`);
const first = c1.attacks.find(x => x.latest);
L.assess(1, (c1.targetOptions && c1.targetOptions.slice(1).every(o => / \/ Team Alpha$/.test(o)) && first && first.latest.some(d => /spends 1 AP; \d remaining\./.test(d)) && first.latest.some(d => /^Seeded dice: /.test(d)) && hit) ? 'PASSED' : 'FAILED',
  `The Active unit and Target selects work. With Bravo Scout active, Target offered only enemies: ${JSON.stringify(c1.targetOptions)}. Ranged attacks resolved through the bridge, and the Latest event showed AP, range, dice and outcome: ${JSON.stringify(c1.attacks.filter(x => x.latest).map(x => (x.latest || []).filter(d => /spends|^Range \d|Seeded|Hit for|failed/.test(d))))}. ${hit ? 'The hit showed its damage: "' + hit.latest.find(d => /^Hit for/.test(d)) + '"' + (hit.latest.find(d => /eliminated/.test(d)) ? ' and "' + hit.latest.find(d => /eliminated/.test(d)) + '"' : '') + '.' : 'No attack hit, so no damage line was produced.'}`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
r = await L.step('Open Action costs for a Bravo unit with AP left and for one with none; then with Bravo Trooper #6 (1 AP) target Alpha Trooper #2 (about 3″ away) and press Melee attack', 'The table shows AP and affordability; the spent unit cannot attack; the out-of-range melee attack is refused with a reason and spends nothing', async () => {
  await selectActive('^Bravo Trooper #6 '); await openCosts(); c2.withAp = { unit: (await bstate()).unitHint, table: await costTable() };
  const spent = c1.attacks.filter(x => x.latest).at(-1)?.a ?? '^Bravo Scout #8 ';
  await selectActive(spent); await selectTarget('^Alpha'); c2.noAp = { unit: (await bstate()).unitHint, table: await costTable(), ranged: (await bstate()).buttons?.['Ranged attack'], melee: (await bstate()).buttons?.['Melee attack'] };
  await selectActive('^Alpha Leader #1 '); c2.otherTeam = { unit: (await bstate()).unitHint, ranged: (await bstate()).buttons?.['Ranged attack'] };
  await selectActive('^Bravo Trooper #6 '); await selectTarget('^Alpha Trooper #2 ');
  c2.meleeBefore = { unit: (await bstate()).unitHint, latest: (await bstate()).latest?.summary };
  await L.click(cbtn('Melee attack')); await actWait();
  const s = await bstate(); c2.melee = { unit: s.unitHint, messages: s.messages, latest: s.latest?.summary };
});
L.observe(`With AP: ${JSON.stringify(c2.withAp)}. Spent unit: ${JSON.stringify(c2.noAp)}. Other team's unit: ${JSON.stringify(c2.otherTeam)}. Melee on Alpha Trooper #2: before ${JSON.stringify(c2.meleeBefore)}, after ${JSON.stringify(c2.melee)}.`);
L.assess(2, ((c2.withAp.table?.rows || []).some(r => /^Ranged attack \| 1 \| None \| Affordable$/.test(r)) && (c2.noAp.table?.rows || []).some(r => /^Ranged attack \| 1 \| None \| Insufficient AP\/resources$/.test(r)) && c2.noAp.ranged === 'disabled'
  && c2.otherTeam.ranged === 'disabled' && (c2.melee.messages || []).some(m => /Attack requires a clear sight line and a valid range band\./.test(m)) && c2.melee.unit === c2.meleeBefore.unit) ? 'PASSED' : 'FAILED',
  `The Action costs table shows each action's AP, resources and affordability. For Bravo Trooper #6 ("${c2.withAp.unit}") it read "${c2.withAp.table?.summary}" with rows ${JSON.stringify(c2.withAp.table?.rows)}. For the spent unit ("${c2.noAp.unit}") every row read "Insufficient AP/resources", and Ranged/Melee attack were disabled (${c2.noAp.ranged}/${c2.noAp.melee}); the table hint explains "${c2.noAp.table?.hint}". A unit of the waiting team ("${c2.otherTeam.unit}") also cannot attack (Ranged ${c2.otherTeam.ranged}). A unit out of range cannot attack: Bravo Trooper #6's melee attack on Alpha Trooper #2, beyond the 1.5″ melee range, was refused with ${JSON.stringify(c2.melee.messages)} and spent nothing ("${c2.meleeBefore.unit}" -> "${c2.melee.unit}", Latest event unchanged: "${c2.melee.latest}"). Observation: the refusal is generic and does not say which condition failed.`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = {};
r = await L.step('Press End turn (Team Bravo), read the turn and AP, then press End turn (Team Alpha)', 'Play passes to Team Alpha, then wraps into Round 2 with Team Bravo', async () => {
  c3.before = await bstate();
  await L.click(cbtn('End turn')); await actWait();
  c3.alpha = await bstate(); await selectActive('^Alpha Leader #1 '); c3.alphaUnit = (await bstate()).unitHint; await selectActive('^Bravo Trooper #6 '); c3.bravoWaiting = (await bstate()).unitHint;
  await L.click(cbtn('End turn')); await actWait();
  c3.round2 = await bstate(); await selectActive('^Bravo Trooper #6 '); c3.bravoUnit = (await bstate()).unitHint;
});
L.observe(`Before: ${c3.before.header}, ${JSON.stringify(c3.before.liveStatus)}. After Bravo ends: ${c3.alpha.header}, ${JSON.stringify(c3.alpha.liveStatus)}, latest "${c3.alpha.latest?.summary}" ${JSON.stringify(c3.alpha.latest?.details)}; Alpha Leader "${c3.alphaUnit}", Bravo Trooper "${c3.bravoWaiting}". After Alpha ends: ${c3.round2.header}, ${JSON.stringify(c3.round2.liveStatus)}, latest "${c3.round2.latest?.summary}" ${JSON.stringify(c3.round2.latest?.details)}; Bravo Trooper "${c3.bravoUnit}".`);
L.assess(3, (c3.alpha.liveStatus?.[0] === 'Team Alpha' && c3.alpha.header === 'BATTLE / ROUND 1' && /\/ actions 2\/2 AP$/.test(c3.alphaUnit || '') && /\/ actions 0\/2 AP$/.test(c3.bravoWaiting || '') && c3.round2.header === 'BATTLE / ROUND 2' && c3.round2.liveStatus?.[0] === 'Team Bravo' && /\/ actions 2\/2 AP$/.test(c3.bravoUnit || '')) ? 'PASSED' : 'FAILED',
  `End turn passes play to the other team. After Team Bravo ended, the status read ${JSON.stringify(c3.alpha.liveStatus)} on "${c3.alpha.header}". Team Alpha's units received their AP ("${c3.alphaUnit}"), and Team Bravo's dropped to zero ("${c3.bravoWaiting}"). A new round starts when play wraps: after Team Alpha ended, the header read "${c3.round2.header}" with ${JSON.stringify(c3.round2.liveStatus)}, and Bravo Trooper #6 was refreshed to "${c3.bravoUnit}". The Latest event for each turn change was "${c3.alpha.latest?.summary}" / "${c3.round2.latest?.summary}".`);

out.c1 = c1; out.c2 = c2; out.c3 = { alpha: [c3.alpha.header, c3.alpha.liveStatus, c3.alpha.latest], alphaUnit: c3.alphaUnit, bravoWaiting: c3.bravoWaiting, round2: [c3.round2.header, c3.round2.liveStatus, c3.round2.latest], bravoUnit: c3.bravoUnit };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
