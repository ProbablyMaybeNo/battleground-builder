// M16-02 - Objective interactions and scoring. Reference battles (18x18 board, seed 42): Relay objective
// 7.5,7.5 3x3 (circle, centre 9,9), Extraction 2-4 x 6-8, Hazard strip 7-8 x 6-8. Scout #1 (Cyan) 5,7; Scout #2
// (Cyan) in reserve; Scout #3 (Amber) 16,2; Scout #4 (Amber) 16,4. Summed roll-over: whole team, "hold"
// objective scored per round, victory threshold 1. Opposed roll-under: initiative units, "deliver" objective
// (pickup/drop/deliver, 1 AP, delivery to Extraction), extraction victory.
// Source: objectiveInteractions.ts (operations, reasons incl. "Move within range of the objective.", "Only the
// current carrier can drop or deliver this objective.", "Objective is contested."), Phase2BattleControls labels
// ("Carried by", "Dropped at x, y, height z.", "Delivered.", "Contested.", "Controlled by").
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-02');

// ---- Summed roll-over: hold, contest, round scoring ------------------------------------------------
const S = {};
let r = await L.step('Load the Summed roll-over reference battle (automation unticked); select Scout #1 (Cyan) and read the Relay objective controls', 'The hold objective shows its operation button, and a disabled button shows the reason', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  S.load = await loadRef('Summed roll-over');
  await selectActive('^Scout #1 '); S.obj0 = await objSnap(); S.scores0 = await scoresLine();
});
L.observe(`Load ${JSON.stringify(S.load)}. Scout #1: ${JSON.stringify(S.obj0)}; ${S.scores0}.`);

r = await L.step('Round 1, Cyan: Scout #1 moves to 7.5 / 10 (beside the objective, clear of the Hazard strip) and presses "hold objective"; then End turn', 'The hold is applied and the objective shows it is controlled', async () => {
  S.move1 = await moveTo(7.5, 10);
  S.hold = await press(objBtn('hold')); S.obj1 = await objSnap(); S.scores1 = await scoresLine(); S.latest1 = (await bstate()).latest;
  S.end1 = await press(endTurnBtn()); S.after1 = { live: (await bstate()).liveStatus, header: (await bstate()).header, scores: await scoresLine() };
});
L.observe(`Move ${JSON.stringify(S.move1)}. hold ${S.hold}: ${JSON.stringify(S.obj1)}; ${S.scores1}; latest ${JSON.stringify(S.latest1)}. End turn ${S.end1} -> ${JSON.stringify(S.after1)}.`);

r = await L.step('Round 1, Amber: Scout #3 moves to 10.5 / 9 (inside the objective\'s range) and the objective is read; then End turn (the round boundary)', 'An enemy in range makes the objective "Contested."; a contested hold does not score at the boundary', async () => {
  await selectActive('^Scout #3 ');
  S.move2 = await moveTo(10.5, 9);
  S.obj2 = await objSnap();
  S.end2 = await press(endTurnBtn()); await P.waitForTimeout(300);
  S.after2 = { header: (await bstate()).header, live: (await bstate()).liveStatus, scores: await scoresLine(), latest: (await bstate()).latest, obj: await objSnap() };
});
L.observe(`Move ${JSON.stringify(S.move2)}. Objective with Amber in range: ${JSON.stringify(S.obj2)}. End turn ${S.end2} -> ${JSON.stringify(S.after2)}.`);

r = await L.step('Round 2: Cyan End turn; Amber Scout #3 moves back to 16 / 2, the objective is read, then End turn (the next round boundary)', 'With the contest lifted, the held objective scores once at the round boundary', async () => {
  S.end3 = await press(endTurnBtn());
  await selectActive('^Scout #3 ');
  S.move3 = await moveTo(16, 2); S.obj3 = await objSnap();
  S.end4 = await press(endTurnBtn()); await P.waitForTimeout(400);
  const s = await bstate(); S.after4 = { header: s.header, live: s.liveStatus, outcome: s.outcome, scores: await scoresLine(), latest: s.latest, msgs: await msgs(), obj: await objSnap() };
  S.log = await P.evaluate(() => { const sc = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); const d = [...(sc?.querySelectorAll('details') ?? [])].find(x => /Phase 2 event log/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ').slice(0, 900) : null; });
});
L.observe(`End turn ${S.end3}. Move ${JSON.stringify(S.move3)}; objective ${JSON.stringify(S.obj3)}. End turn ${S.end4} -> ${JSON.stringify(S.after4)}. Phase 2 log text: ${JSON.stringify(S.log)}.`);

// ---- Opposed roll-under: pickup, drop, deliver ----------------------------------------------------
const O = {};
r = await L.step('Load the Opposed roll-under reference battle; read the Relay objective controls and the Initiative queue', 'The deliver objective shows pickup, drop and deliver, with reasons on disabled buttons', async () => {
  O.load = await loadRef('Opposed roll-under');
  await selectActive('^Scout #1 '); O.obj0 = await objSnap(); O.queue0 = await queue();
});
L.observe(`Load ${JSON.stringify(O.load)}. Objective (Scout #1 selected): ${JSON.stringify(O.obj0)}. Queue ${JSON.stringify(O.queue0)}.`);

r = await L.step('Activate units from the Initiative queue in order, ending each Amber activation, until Scout #1 (Cyan) is active', 'Scout #1 becomes the active unit', async () => {
  O.trail = [];
  for (let i = 0; i < 4; i++) {
    const q = await queue(); const next = (q || []).find(row => /Next|Active/.test(row)); if (!next) { O.trail.push('no Next row: ' + JSON.stringify(q)); break; }
    const name = next.split(' | ')[0];
    if (/Active/.test(next) && /Scout #1/.test(next)) { O.trail.push('Scout #1 already active'); break; }
    O.trail.push(name + ' -> ' + await activateRow('^' + name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')));
    if (/Scout #1/.test(name)) break;
    O.trail.push('end -> ' + await press(endTurnBtn()));
  }
  O.queue1 = await queue(); O.unit1 = (await bstate()).unitHint;
});
L.observe(`Trail ${JSON.stringify(O.trail)}. Queue ${JSON.stringify(O.queue1)}; unit "${O.unit1}".`);

r = await L.step('Scout #1: move to 7.5 / 10; "pickup objective"; "drop objective"; "pickup objective" again; move to 5 / 7 (beside the Extraction); "deliver objective". Read the objective label after each', 'Pickup shows the carrier, drop shows the dropped position, deliver shows Delivered and scores', async () => {
  await selectActive('^Scout #1 ');
  O.move1 = await moveTo(7.5, 10);
  O.pick1 = await press(objBtn('pickup')); O.objP1 = await objSnap();
  O.drop = await press(objBtn('drop')); O.objD = await objSnap();
  O.pick2 = await press(objBtn('pickup')); O.objP2 = await objSnap();
  O.move2 = await moveTo(5, 7); O.objM = await objSnap();
  O.deliver = await press(objBtn('deliver'));
  const s = await bstate(); O.after = { header: s.header, live: s.liveStatus, outcome: s.outcome, scores: await scoresLine(), latest: s.latest, msgs: await msgs(), obj: await objSnap(), unit: s.unitHint };
});
L.observe(`Move ${JSON.stringify(O.move1)}. pickup ${O.pick1}: ${JSON.stringify(O.objP1?.objectives?.[0]?.lines)}. drop ${O.drop}: ${JSON.stringify(O.objD?.objectives?.[0]?.lines)}. pickup ${O.pick2}: ${JSON.stringify(O.objP2?.objectives?.[0]?.lines)}. Move ${JSON.stringify(O.move2)}; ${JSON.stringify(O.objM?.objectives?.[0])}. deliver ${O.deliver}: ${JSON.stringify(O.after)}.`);

out.S = S; out.O = O;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
