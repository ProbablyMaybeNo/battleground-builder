// M20-01 - Summed roll-over journey: load -> inspect authored rules -> manual + automated play to a terminal state -> save,
// reload, load -> small batch -> replay one run. Terminal state: automation "finished" (Winner), else "End battle with current scores".
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M20-01');

const c1 = {};
let r = await L.step('Battle panel > Reference battles: tick "Configure both teams for automation" and Load Summed roll-over (fresh load); read the battle, then open and read "Scores & turn mode", "Action costs", "Authored game system", "Terrain and objective", "Hazard zones" and "Terrain links"', 'The reference loads, and its authored rules are inspectable', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  c1.load = await loadAutoRef('Summed roll-over');
  c1.sections = await inspectSections(['Scores & turn mode', 'Action costs', 'Authored game system', 'Terrain and objective', 'Hazard zones', 'Terrain links']);
  c1.objective = await P.evaluate(() => document.querySelector('section[aria-label="Objective Relay objective"]')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 400) ?? null);
});
L.observe(`Load ${JSON.stringify(c1.load)}. Sections ${JSON.stringify(c1.sections)}. Objective section "${c1.objective}".`);

const c2 = {};
r = await L.step('Manual action: Active unit Scout #1 / Cyan, Target Scout #4 / Amber, Ranged attack (a manual move to 5,9 if the attack is unavailable); read the event and automation status. Then Automated players: step limit 500, round limit 50, speed Fast, Run automation until it stops (up to 4 minutes); if the battle is not finished, press "End battle with current scores"', 'Play mixes manual and automated actions to a declared terminal state', async () => {
  c2.manual = await manualAttack('Scout #1 / Cyan', 'Scout #4 / Amber');
  if (c2.manual.press !== 'pressed') c2.move = await moveTo(5, 9);
  c2.auto = await setAuto();
  c2.run = await runAuto(240000);
  c2.afterRun = await battleSummary();
  if (!/finished/.test((c2.afterRun.live ?? []).join(' '))) { c2.end = await press(cc().locator('button', { hasText: /^End battle with current scores$/ })); c2.afterEnd = await battleSummary(); }
});
L.observe(`Manual attack ${JSON.stringify(c2.manual)}${c2.move ? `; manual move ${JSON.stringify(c2.move)}` : ''}. Automation settings ${JSON.stringify(c2.auto)}; run ${JSON.stringify(c2.run)}. Battle after automation ${JSON.stringify(c2.afterRun)}${c2.end ? `; End battle ${c2.end}: ${JSON.stringify(c2.afterEnd)}` : ''}.`);

const c3 = {};
r = await L.step('Press Save; reload the page; Demos and saved battles > Load saved battle and read the battle; then Simulation batches > Create a batch "QA Journey Summed" (seeds 5, 6; 1 worker; 0 ms; 120 s), Save new batch, choose it, Start / resume batch and wait; open the first run with recorded actions and "Replay recorded battle", step once, close', 'Save and reload, run a small batch from it, and replay one run', async () => {
  c3.save = await saveReloadLoad();
  c3.batch = await smallBatch('QA Journey Summed', '5, 6');
  const run = c3.batch.runs?.find(x => x.steps > 0);
  if (run) c3.replay = await replayOne(run.seed);
});
L.observe(`Save/reload/load ${JSON.stringify(c3.save)}. Batch ${JSON.stringify(c3.batch)}. Replay ${JSON.stringify(c3.replay)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
