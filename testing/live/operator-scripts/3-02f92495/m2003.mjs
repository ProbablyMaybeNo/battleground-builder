// M20-03 - Opposed roll-under journey (reference index 2: initiative units by highest Move, opposed roll-under attack; deliver
// objective; extraction victory). Manual: activate the queue's Next unit and make a ranged attack (moving Scout #3 in first, since
// it starts 12.08" from Scout #1 with range 12). Then automation to a terminal state, save/reload/load, a 2-seed batch, a replay.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M20-03');

const c1 = {};
let r = await L.step('Battle panel > Reference battles: tick "Configure both teams for automation" and Load Opposed roll-under (fresh load); read the initiative queue; activate the Next unit from the queue; make a Ranged attack on the nearest enemy (moving Scout #3 to 15, 5 first if it is the one activated); read the event', 'The reference loads in initiative order, and a manual attack shows the actor and opponent rolls', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  c1.load = await loadAutoRef('Opposed roll-under');
  c1.sections = await inspectSections(['Scores & turn mode'], 300);
  c1.queue0 = await queue();
  const next = (c1.queue0 || []).find(row => /Next|Active/.test(row));
  c1.next = next ?? null;
  if (next) {
    const name = next.split(' | ')[0].trim();
    c1.activate = await activateRow('^' + name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'));
    const s = await bstate(); c1.actor = s.active?.label; c1.unit = s.unitHint; c1.queue1 = await queue();
    const amber = /Amber/.test(c1.actor ?? '');
    if (c1.actor === 'Scout #3 / Amber') c1.move = await moveTo(15, 5);
    c1.attack = await manualAttack(c1.actor, amber ? 'Scout #1 / Cyan' : 'Scout #4 / Amber');
  }
});
L.observe(`Load ${JSON.stringify(c1.load)}. Sections ${JSON.stringify(c1.sections)}. Queue ${JSON.stringify(c1.queue0)}; next "${c1.next}"; activate ${c1.activate}; actor "${c1.actor}" (${c1.unit}); queue after ${JSON.stringify(c1.queue1)}${c1.move ? `; move ${JSON.stringify(c1.move)}` : ''}. Attack ${JSON.stringify(c1.attack)}.`);

const c2 = {};
r = await L.step('Automated players: step limit 500, round limit 50, speed Fast; Run automation until it stops (up to 4 minutes); if the battle is not finished, press "End battle with current scores"', 'Play reaches a declared terminal state', async () => {
  c2.auto = await setAuto();
  c2.run = await runAuto(240000);
  c2.afterRun = await battleSummary();
  if (!/finished/.test((c2.afterRun.live ?? []).join(' '))) { c2.end = await press(cc().locator('button', { hasText: /^End battle with current scores$/ })); c2.afterEnd = await battleSummary(); }
});
L.observe(`Automation settings ${JSON.stringify(c2.auto)}; run ${JSON.stringify(c2.run)}. Battle after automation ${JSON.stringify(c2.afterRun)}${c2.end ? `; End battle with current scores ${c2.end}: ${JSON.stringify(c2.afterEnd)}` : ''}.`);

const c3 = {};
r = await L.step('Press Save; reload the page; Demos and saved battles > Load saved battle and read the battle; then Simulation batches > Create a batch "QA Journey Opposed" (seeds 5, 6; 1 worker; 0 ms; 120 s), Save new batch, choose it, Start / resume batch and wait; open the first run with recorded actions and "Replay recorded battle", step once, close', 'Save and reload, run a small batch, and replay one run', async () => {
  c3.save = await saveReloadLoad();
  c3.batch = await smallBatch('QA Journey Opposed', '5, 6');
  const run = c3.batch.runs?.find(x => x.steps > 0);
  if (run) c3.replay = await replayOne(run.seed);
});
L.observe(`Save/reload/load ${JSON.stringify(c3.save)}. Batch ${JSON.stringify(c3.batch)}. Replay ${JSON.stringify(c3.replay)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
