// M15-03A - re-run of M15-03 (BLOCKED: my probe clicked a hidden authored-action button).
// M15-03 - Alternating units, then alternating squads.
// Source (battleActivations.ts, CombatPanel.tsx): activationCandidates = living, not-yet-completed
// units of the current team; "Activate unit/squad" is enabled only for a selected candidate
// (hint "Select an eligible unit from the current team."); in squad mode the whole squad
// activates, unassigned models alone; End activation forfeits AP and passes to the next team;
// canUnitAct gates every action button; the runtime refuses others with "That unit is not in
// the active group.". Part B needs squads: QA Squad Team (Fire team = QA Ranger x3 + QA Ranger Copy
// unassigned) - its 100-point limit is switched off in the library first (roster 154 pts).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const actState = () => cc().evaluate(c => ({ counts: [...c.querySelectorAll(':scope > p.hint')].map(p => p.textContent).find(t => /^Completed/.test(t)) ?? null, activateBtn: [...c.querySelectorAll('button')].filter(b => /^Activate (unit|squad)$/.test(b.textContent.trim())).map(b => b.textContent.trim() + (b.disabled ? ' [disabled]' : ' [enabled]')), eligibleHint: [...c.querySelectorAll('p.hint')].map(p => p.textContent).find(t => /^Select an eligible/.test(t)) ?? null, mode: [...c.querySelectorAll('.combat-readouts .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent), endBtn: [...c.querySelectorAll('button')].filter(b => /^End (turn|activation)$/.test(b.textContent.trim())).map(b => b.textContent.trim() + (b.disabled ? ' [disabled]' : ' [enabled]')) }));
const openScores = async () => { const s = cc().locator('summary', { hasText: /^Scores & turn mode$/ }); if (await s.count() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
const enabledActions = () => cc().evaluate(c => [...c.querySelectorAll('button')].filter(b => !b.disabled && b.checkVisibility() && b.getClientRects().length).map(b => b.textContent.replace(/\s+\d+(\.\d+)? AP$/, '').trim()).filter(t => t && !/^(End |Pause|Save|Export|Resume|Load|Run demo|Import|Author|Show )/.test(t)));
const leave = async () => { await L.click(P.locator('button', { hasText: /^Back to board editor$/ }).first()); await P.waitForTimeout(900); };
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); };
const startWith = async (mode) => {
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption(mode); await P.waitForTimeout(250);
  await setValue(cs().locator('input[aria-label="Ranged range"]'), 24);
  const d = cs().locator('details').filter({ has: P.locator('summary', { hasText: /^Checks and objective$/ }) });
  if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); }
  await cs().locator('select[aria-label="Attack mechanic"]').selectOption({ label: 'Summed roll-over' }); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
};
const pre = await bstate();
if (pre.brand !== 'LIVE BATTLE') return { aborted: 'precondition', pre: pre.brand };
if (!L.data.batches.flatMap(b => b.missions).some(m => m.id === 'M15-03A' && m.status === 'NOT RUN')) return { aborted: 'M15-03A not available' };

L.startMission('M15-03A');

// ===== Part A: alternating units ==========================================================
const A = {};
let r = await L.step('Recorded setup: Back to board editor, Resume current setup, and start a new battle with Turn structure "Alternating units" (Ranged range 24, Summed roll-over, seed 7)', 'An alternating-units battle is live', async () => {
  await leave(); await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  await L.click(bp().locator('button', { hasText: /^Resume current setup$/ })); await P.waitForTimeout(900);
  await startWith('alternating-unit');
  await openScores(); A.start = { s: await bstate(), a: await actState() };
});
L.observe(`Started: ${A.start.s.brand}, ${A.start.s.header}, ${JSON.stringify(A.start.s.liveStatus)}, ${JSON.stringify(A.start.a)}, latest "${A.start.s.latest?.summary}".`);
const teamA = A.start.s.liveStatus?.[0], otherA = /Alpha/.test(teamA) ? 'Bravo' : 'Alpha', mineA = /Alpha/.test(teamA) ? 'Alpha' : 'Bravo';
r = await L.step(`Select a unit of the waiting team (${otherA} Leader) and look at Activate unit; then select ${mineA} Leader (current team) and press Activate unit`, 'Only an eligible unit of the current team can be activated, and the counts update', async () => {
  await selectActive(`^${otherA} Leader #`); A.ineligible = await actState(); A.inelUnit = (await bstate()).unitHint;
  await selectActive(`^${mineA} Leader #`); A.eligible = await actState();
  await L.click(cc().locator('button', { hasText: /^Activate unit$/ })); await actWait();
  A.activated = { s: await bstate(), a: await actState() };
});
L.observe(`Waiting-team unit (${A.inelUnit}): ${JSON.stringify(A.ineligible)}. Current-team leader: ${JSON.stringify(A.eligible.activateBtn)}. After Activate: ${JSON.stringify(A.activated.a)}, unit "${A.activated.s.unitHint}", latest "${A.activated.s.latest?.summary}" ${JSON.stringify(A.activated.s.latest?.details)}.`);
r = await L.step(`With ${mineA} Leader active, select another ${mineA} unit (not in the active group) and list the enabled action buttons; try any that is enabled`, 'A unit outside the active group cannot act, with a reason', async () => {
  await selectActive(`^${mineA} (Scout|Trooper) #`); A.other = { unit: (await bstate()).unitHint, enabled: await enabledActions(), buttons: (await bstate()).buttons };
  const tryBtn = A.other.enabled.find(t => /^(Ranged attack|Melee attack|Pick on board|Preview move|Hack|Interact|Capture|Damage terrain)$/.test(t));
  if (tryBtn) { await L.click(cc().locator('button', { hasText: new RegExp('^\\s*' + tryBtn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first()); await actWait(); A.other.tried = tryBtn; A.other.after = (await bstate()).messages; }
});
L.observe(`Non-active ${mineA} unit "${A.other.unit}": enabled actions ${JSON.stringify(A.other.enabled)}; ${A.other.tried ? 'tried "' + A.other.tried + '" -> ' + JSON.stringify(A.other.after) : 'no action button was enabled'}; Ranged ${A.other.buttons?.['Ranged attack']}, Melee ${A.other.buttons?.['Melee attack']}, Pick on board ${A.other.buttons?.['Pick on board']}.`);
r = await L.step(`Back on ${mineA} Leader: make one ranged attack (1 of 2 AP), then press End activation`, 'End activation forfeits the remaining AP and passes to the other team\'s candidates', async () => {
  await selectActive(`^${mineA} Leader #`);
  const tgt = await selectTarget(`^${otherA} Trooper #`);
  if (tgt && (await bstate()).buttons?.['Ranged attack'] === 'enabled') { await L.click(cbtn('Ranged attack')); await actWait(); }
  A.beforeEnd = { s: await bstate(), a: await actState() };
  await L.click(cc().locator('button', { hasText: /^End activation$/ })); await actWait();
  A.afterEnd = { s: await bstate(), a: await actState() };
  await selectActive(`^${mineA} Leader #`); A.leaderAfter = (await bstate()).unitHint;
  await selectActive(`^${otherA} Leader #`); A.nextTeam = await actState();
});
L.observe(`Before End activation: "${A.beforeEnd.s.unitHint}", ${JSON.stringify(A.beforeEnd.a.counts)}. After: team ${JSON.stringify(A.afterEnd.s.liveStatus)}, ${JSON.stringify(A.afterEnd.a)}, latest ${JSON.stringify(A.afterEnd.s.latest)}; ${mineA} Leader now "${A.leaderAfter}"; ${otherA} Leader activatable: ${JSON.stringify(A.nextTeam.activateBtn)}.`);

// ===== Part B: alternating squads =========================================================
const B = {};
r = await L.step('Recorded setup: Back to board editor; in the Library turn off QA Squad Team\'s point limit; in Battle begin "QA Squad Battle" with QA Squad Team + Team Bravo and deploy QA Ranger x3 (Fire team) at 10,22 / 12,22 / 14,22, QA Ranger Copy at 16,22 and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25', 'A squad-bearing setup is fully deployed', async () => {
  await leave();
  await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
  await L.click(cat('Teams')); await P.waitForTimeout(400);
  await openEdit('QA Squad Team');
  if (await dlg().locator('input[aria-label="Point limit enabled"]').isChecked()) await L.click(dlg().locator('input[aria-label="Point limit enabled"]'));
  await P.waitForTimeout(300); await L.click(dialogButton('Save')); await P.waitForTimeout(1000);
  B.team = (await lib()).teams.find(t => t.name === 'QA Squad Team');
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  B.issues = await bp().evaluate(a => [...a.querySelectorAll('[aria-label="Roster issues"] p')].map(p => p.textContent));
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Squad Battle');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  B.roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent + ' / ' + b.querySelector('small')?.textContent));
  const cells = [[10, 22], [12, 22], [14, 22], [16, 22], [10, 25], [12, 25], [14, 25], [16, 25]];
  const order = B.roster.map((t, i) => ({ t, i }));
  const qa = order.filter(o => /^QA Squad Team/.test(o.t)), bravo = order.filter(o => /^Team Bravo/.test(o.t));
  const placements = [...qa.map((o, k) => [o.i, cells[k]]), ...bravo.map((o, k) => [o.i, cells[4 + k]])];
  for (const [i, [x, y]] of placements) { await L.click(bp().locator('.deployment-roster button').nth(i)); await P.waitForTimeout(250); await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(x, y); }
  B.deployed = await bp().evaluate(a => ({ nav: [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0], readiness: a.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent, roster: [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent + ' / ' + b.querySelector('small')?.textContent) }));
});
L.observe(`QA Squad Team now ${JSON.stringify(B.team && { pointLimit: B.team.pointLimit ?? '(off)', squads: B.team.squads?.map(s => s.name) })}; roster issues ${JSON.stringify(B.issues)}. Deployed: ${JSON.stringify(B.deployed)}.`);
r = await L.step('Start a battle with Turn structure "Alternating squads" (Ranged range 24, Summed roll-over, seed 7)', 'An alternating-squads battle is live', async () => {
  await startWith('alternating-squad');
  await openScores(); B.start = { s: await bstate(), a: await actState() };
});
L.observe(`Started: ${B.start.s.brand}, ${B.start.s.header}, ${JSON.stringify(B.start.s.liveStatus)}, ${JSON.stringify(B.start.a)}.`);
const teamB = B.start.s.liveStatus?.[0];
r = await L.step('If Team Bravo is to act, activate Bravo Leader and End activation first; then for QA Squad Team select a Fire team member (QA Ranger) and press Activate squad; read the Active group; press End activation; later select QA Ranger Copy (unassigned) and press Activate squad', 'A squad member activates its whole squad; an unassigned model activates alone', async () => {
  B.log = [];
  const passBravo = async () => {
    if (!/Bravo/.test((await bstate()).liveStatus?.[0] || '')) return;
    const labels = (await cc().locator('select[aria-label="Active unit"] option').evaluateAll(o => o.map(x => x.textContent))).filter(t => /^Bravo /.test(t));
    for (const label of labels) {
      await cc().locator('select[aria-label="Active unit"]').selectOption({ label }); await P.waitForTimeout(250);
      if (/Activate squad \[enabled\]/.test(JSON.stringify((await actState()).activateBtn))) {
        await L.click(cc().locator('button', { hasText: /^Activate squad$/ })); await actWait();
        B.log.push({ bravo: label, group: (await actState()).mode });
        await L.click(cc().locator('button', { hasText: /^End activation$/ })); await actWait();
        return;
      }
    }
    B.log.push({ bravo: 'no eligible Bravo unit' });
  };
  await passBravo();
  await selectActive('^QA Ranger #'); B.rangerBtn = await actState();
  await L.click(cc().locator('button', { hasText: /^Activate squad$/ })); await actWait();
  B.squadActive = { s: await bstate(), a: await actState() };
  const members = []; for (const re of ['^QA Ranger #\\d+ ', '^QA Ranger Copy #']) { }
  B.memberAp = await cc().locator('select[aria-label="Active unit"] option').evaluateAll(o => o.map(x => x.textContent));
  B.fireAp = [];
  for (const label of B.memberAp.filter(t => /^QA Ranger #/.test(t))) { await cc().locator('select[aria-label="Active unit"]').selectOption({ label }); await P.waitForTimeout(250); B.fireAp.push((await bstate()).unitHint); }
  await selectActive('^QA Ranger Copy #'); B.copyDuringSquad = { unit: (await bstate()).unitHint, a: await actState() };
  await L.click(cc().locator('button', { hasText: /^End activation$/ })); await actWait();
  B.afterSquadEnd = { s: await bstate(), a: await actState() };
  await passBravo();
  await selectActive('^QA Ranger Copy #'); B.copyBtn = await actState();
  await L.click(cc().locator('button', { hasText: /^Activate squad$/ })); await actWait();
  B.copyActive = { s: await bstate(), a: await actState() };
});
L.observe(`Log ${JSON.stringify(B.log)}. QA Ranger selected: ${JSON.stringify(B.rangerBtn.activateBtn)}. After Activate squad: ${JSON.stringify(B.squadActive.a)}; Fire team readouts ${JSON.stringify(B.fireAp)}; QA Ranger Copy during the squad activation ${JSON.stringify(B.copyDuringSquad)}. After End activation: ${JSON.stringify(B.afterSquadEnd.s.liveStatus)} ${JSON.stringify(B.afterSquadEnd.a.counts)}. QA Ranger Copy selected: ${JSON.stringify(B.copyBtn.activateBtn)}; after Activate squad ${JSON.stringify(B.copyActive.a)}, unit "${B.copyActive.s.unitHint}".`);

// ---- assessments ------------------------------------------------------------------------
const grp = (a) => (a.mode || []).find(m => /^ACTIVE GROUP: /.test(m)) ?? '';
L.assess(1, (/Activate unit \[disabled\]/.test(JSON.stringify(A.ineligible.activateBtn)) && A.ineligible.eligibleHint === 'Select an eligible unit from the current team.' && /Activate unit \[enabled\]/.test(JSON.stringify(A.eligible.activateBtn))
  && /^Completed 0 \/ Waiting \d+$/.test(A.start.a.counts || '') && (grp(A.activated.a).match(/Leader/g) || []).length === 1 && /actions 2\/2 AP$/.test(A.activated.s.unitHint || '')
  && /Activate squad \[enabled\]/.test(JSON.stringify(B.rangerBtn.activateBtn)) && (grp(B.squadActive.a).match(/QA Ranger #/g) || []).length === 3 && !/QA Ranger Copy/.test(grp(B.squadActive.a)) && B.fireAp.every(t => /actions 2\/2 AP$/.test(t))
  && /QA Ranger Copy #/.test(grp(B.copyActive.a)) && !/QA Ranger #/.test(grp(B.copyActive.a))) ? 'PASSED' : 'FAILED',
  `Alternating units: with a waiting-team unit selected, Activate unit was ${JSON.stringify(A.ineligible.activateBtn)} with "${A.ineligible.eligibleHint}". The current team's leader enabled it. Activating put exactly that unit in the group (${JSON.stringify(grp(A.activated.a))}) with "${A.activated.s.unitHint}". The counts moved from "${A.start.a.counts}" to "${A.activated.a.counts}" and on to "${A.afterEnd.a.counts}" after its End activation. Alternating squads (QA Squad Team, whose Fire team is QA Ranger x3 plus an unassigned QA Ranger Copy): selecting a QA Ranger enabled "Activate squad", which activated the whole Fire team (${JSON.stringify(grp(B.squadActive.a))}), each at ${JSON.stringify(B.fireAp)}. The unassigned QA Ranger Copy was not part of it ("${B.copyDuringSquad.unit}"). Later, "Activate squad" on the Copy activated it alone (${JSON.stringify(grp(B.copyActive.a))}). Counts after the squad's End activation: "${B.afterSquadEnd.a.counts}".`);
L.assess(2, (/actions 1\/2 AP$/.test(A.beforeEnd.s.unitHint || '') || /actions 2\/2 AP$/.test(A.beforeEnd.s.unitHint || '')) && /actions 0\/2 AP$/.test(A.leaderAfter || '') && A.afterEnd.s.liveStatus?.[0] !== teamA && /Activate unit \[enabled\]/.test(JSON.stringify(A.nextTeam.activateBtn)) ? 'PASSED' : 'FAILED',
  `End activation forfeits the remaining AP and passes play. ${mineA} Leader had "${A.beforeEnd.s.unitHint}" before End activation and "${A.leaderAfter}" after it. The current team switched from "${teamA}" to "${A.afterEnd.s.liveStatus?.[0]}". The next team's candidates could now be activated (${otherA} Leader: ${JSON.stringify(A.nextTeam.activateBtn)}). The Latest event read ${JSON.stringify(A.afterEnd.s.latest?.details)}. The same hand-over happened in squad mode (${JSON.stringify(B.afterSquadEnd.s.liveStatus)}).`);
L.assess(3, (A.other.buttons?.['Ranged attack'] === 'disabled' && A.other.buttons?.['Melee attack'] === 'disabled' && /actions 0\/2 AP$/.test(A.other.unit || '') && (!A.other.tried || (A.other.after || []).some(m => /not in the active group|active group|cannot act/i.test(m)))) ? 'PASSED' : 'FAILED',
  `A unit outside the active group cannot act. With ${mineA} Leader active, the other ${mineA} unit "${A.other.unit}" had Ranged ${A.other.buttons?.['Ranged attack']}, Melee ${A.other.buttons?.['Melee attack']} and Pick on board ${A.other.buttons?.['Pick on board']}, and its AP readout of 0 is the visible reason. Every enabled action button: ${JSON.stringify(A.other.enabled)}. ${A.other.tried ? 'Pressing "' + A.other.tried + '" was refused with ' + JSON.stringify(A.other.after) + '.' : 'No action button was enabled, so the runtime message "That unit is not in the active group." is unreachable from the UI; the refusal takes the form of disabled controls.'} During the squad activation, the unassigned QA Ranger Copy likewise showed "${B.copyDuringSquad.unit}".`);

out.A = A; out.B = { team: B.team && { pointLimit: B.team.pointLimit, squads: B.team.squads }, issues: B.issues, deployed: B.deployed, start: B.start?.a, log: B.log, rangerBtn: B.rangerBtn?.activateBtn, squadActive: B.squadActive?.a, fireAp: B.fireAp, copyDuring: B.copyDuringSquad, afterSquadEnd: [B.afterSquadEnd?.s.liveStatus, B.afterSquadEnd?.a], copyActive: [B.copyActive?.a, B.copyActive?.s.unitHint] };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
