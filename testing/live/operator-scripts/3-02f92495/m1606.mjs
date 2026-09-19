// M16-06 - Scenario reset and ending a battle. Source: Phase2BattleControls ("Reset scenario snapshot" disabled only
// when busy / not resettable / no snapshot; "End battle with current scores" disabled when busy, not playing or an
// objective check is pending; outcome reason rendered role=status), scenarioRuntime.scenarioReset (restart from
// resetSnapshot setup/rules/seed), battleRuntime endBattle ("Battle ended." + reason; refused with pending choices).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const sec = () => P.locator('section[aria-label="Scenario, terrain and objectives"]');
const btns = () => sec().evaluate(s => [...s.querySelectorAll('button')].filter(b => /Reset scenario snapshot|End battle with current scores/.test(b.textContent)).map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled') + (b.title ? ' [' + b.title + ']' : '')));
const fp = async () => { const s = await bstate(); const units = []; for (const re of ['^Scout #1 ', '^Scout #3 ']) { await selectActive(re); units.push((await bstate()).unitHint); } const log = await cc().evaluate(c => [...c.querySelectorAll('summary')].map(x => x.textContent).find(t => /^Full event log/.test(t)) ?? null); const p2 = await sec().evaluate(s => [...s.querySelectorAll('summary')].map(x => x.textContent).find(t => /Phase 2 event log/.test(t)) ?? null); const status = await sec().evaluate(s => [...s.querySelectorAll('[role="status"]')].map(p => p.textContent)); return { header: s.header, live: s.liveStatus, outcome: s.outcome, scores: s.scores?.[0], units, log, p2, latest: s.latest?.summary, details: s.latest?.details, statusLines: status, obj: (await objSnap())?.objectives?.[0]?.lines }; };
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-06');

const c1 = {};
let r = await L.step('Load the Summed roll-over reference battle; Scout #1 moves to 7.5 / 10 and holds the objective; End turn; Amber Scout #3 moves to 14 / 2; then press "Reset scenario snapshot"', 'Reset restarts from the frozen setup and seed (round 1, original positions and AP, fresh logs)', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  c1.load = await loadRef('Summed roll-over');
  c1.fresh = await fp();
  await selectActive('^Scout #1 '); c1.move = await moveTo(7.5, 10); c1.hold = await press(objBtn('hold'));
  c1.end = await press(endTurnBtn());
  await selectActive('^Scout #3 '); c1.move3 = await moveTo(14, 2);
  c1.changed = await fp(); c1.buttons = await btns();
  c1.reset = await press(sec().locator('button', { hasText: /^Reset scenario snapshot$/ })); await P.waitForTimeout(800);
  c1.after = await fp(); c1.msgs = await msgs();
});
L.observe(`Fresh ${JSON.stringify(c1.fresh)}. Moves/hold/end: ${JSON.stringify({ move: c1.move?.details, hold: c1.hold, end: c1.end, move3: c1.move3?.details })}. Changed ${JSON.stringify(c1.changed)}; buttons ${JSON.stringify(c1.buttons)}. Reset ${c1.reset}: ${JSON.stringify(c1.after)}; messages ${JSON.stringify(c1.msgs)}.`);

const c2 = {};
r = await L.step('In the reset battle, Scout #1 moves to 7.5 / 10 and holds the objective; then press "End battle with current scores"', 'The battle ends with a role=status outcome reason', async () => {
  await selectActive('^Scout #1 '); c2.move = await moveTo(7.5, 10); c2.hold = await press(objBtn('hold'));
  c2.before = await btns();
  c2.end = await press(sec().locator('button', { hasText: /^End battle with current scores$/ })); await P.waitForTimeout(600);
  c2.after = await fp(); c2.msgs = await msgs(); c2.buttons = await btns();
});
L.observe(`Move ${JSON.stringify(c2.move?.details)}; hold ${c2.hold}; buttons ${JSON.stringify(c2.before)}. End battle ${c2.end}: ${JSON.stringify(c2.after)}; messages ${JSON.stringify(c2.msgs)}; buttons after ${JSON.stringify(c2.buttons)}.`);

const c3 = {};
r = await L.step('Load the Success pool reference battle; activate Scout #1, move it to 7.5 / 10 and press "pickup objective" (a checked objective); read the Reset and End battle buttons; then press "Reset scenario snapshot"', 'End battle is disabled while the check is pending; Reset stays available and restarts the scenario', async () => {
  c3.load = await loadRef('Success pool');
  await selectActive('^Scout #1 '); c3.activate = await press(cc().locator('button', { hasText: /^Activate unit$/ }));
  c3.move = await moveTo(7.5, 10); c3.pickup = await press(objBtn('pickup'));
  c3.pending = { latest: (await bstate()).latest?.summary, group: (await P.locator('[role="group"][aria-label="Pending objective check"]').count()) > 0, buttons: await btns() };
  c3.endTry = await press(sec().locator('button', { hasText: /^End battle with current scores$/ }));
  c3.reset = await press(sec().locator('button', { hasText: /^Reset scenario snapshot$/ })); await P.waitForTimeout(800);
  c3.after = { group: (await P.locator('[role="group"][aria-label="Pending objective check"]').count()) > 0, ...(await fp()) };
});
L.observe(`Load ${JSON.stringify(c3.load)}. Activate ${c3.activate}; move ${JSON.stringify(c3.move?.details)}; pickup ${c3.pickup}; pending ${JSON.stringify(c3.pending)}. End battle press ${c3.endTry}. Reset ${c3.reset}: ${JSON.stringify(c3.after)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
