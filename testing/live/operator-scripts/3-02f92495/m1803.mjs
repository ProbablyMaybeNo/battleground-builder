// M18-03 - Automation limits and outcomes. Source: automatedPlayer.ts stepAutomatedPlayer: no policy -> waiting
// "Waiting for human team X."; steps >= maxSteps or round > maxRounds -> capped "Automation limit reached; this is not a
// victory."; unsupported -> reasons; no candidate -> stalled "No legal candidate ..."; no progress for 3 rounds ->
// stalled "Three full rounds without ... progress."; battle finish -> finished.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const AP = () => P.locator('section[aria-label="Automated players"]');
const status = () => P.evaluate(() => document.querySelector('section[aria-label="Automated players"] p[role="status"]')?.textContent ?? null);
const fill = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await setValue(loc, v); return true; } return false; };
const openAP = async () => { const s = P.locator('summary', { hasText: /^Automated players$/ }); if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } };
const loadAuto = async (name) => {
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  const st = await press(bp().locator('button', { hasText: new RegExp('^Load ' + name + '$') })); await P.waitForTimeout(1500);
  await openAP(); return { load: st, status: await status(), controls: await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] select[aria-label$=" control"]')].map(e => e.getAttribute('aria-label') + '=' + e.selectedOptions[0]?.textContent)), reasons: await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] p.hint')].map(p => p.textContent).filter(s => /before automation|invalid|bind all|needs a plain/.test(s))) };
};
const runUntil = async (maxMs, stopRe) => { const trail = []; const r = await press(AP().locator('button', { hasText: /^Run automation$/ })); let s = null; for (let t = 0; t < maxMs; t += 1000) { await P.waitForTimeout(1000); s = await status(); if (!trail.length || trail.at(-1) !== s) trail.push(s); if (stopRe.test(s || '')) break; } return { run: r, trail: trail.slice(-4), final: s }; };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'LIVE BATTLE') return { aborted: 'precondition', pre };

L.startMission('M18-03');

const c1 = {};
let r = await L.step('Load the Summed roll-over reference battle with "Configure both teams for automation" ticked; set Automation step limit 3 and speed Fast; Run automation', 'Automation stops at the step cap with "Automation limit reached; this is not a victory."', async () => {
  c1.load = await loadAuto('Summed roll-over');
  await fill(P.locator('input[aria-label="Automation step limit"]'), 3);
  await P.locator('[aria-label="Automation speed"]').selectOption('50'); await P.waitForTimeout(200);
  c1.run = await runUntil(15000, /^(capped|stalled|finished|unsupported|waiting|failed)/);
  c1.battle = { header: (await bstate()).header, live: (await bstate()).liveStatus, outcome: (await bstate()).outcome };
});
L.observe(`Load ${JSON.stringify(c1.load)}. Run ${JSON.stringify(c1.run)}. Battle ${JSON.stringify(c1.battle)}.`);

const c2 = {};
r = await L.step('Switch amber control to Human; raise the step limit to 500; Run automation (Fast) until it waits', 'At the human team\'s decision automation shows "Waiting for human team ..."', async () => {
  await P.locator('[aria-label="amber control"]').selectOption('human'); await P.waitForTimeout(250);
  await fill(P.locator('input[aria-label="Automation step limit"]'), 500);
  c2.run = await runUntil(30000, /^(waiting|capped|stalled|finished|unsupported|failed)/);
  c2.battle = { header: (await bstate()).header, live: (await bstate()).liveStatus };
  c2.pause = await press(AP().locator('button', { hasText: /^Pause automation$/ }));
});
L.observe(`Run ${JSON.stringify(c2.run)}. Battle ${JSON.stringify(c2.battle)}. Pause ${c2.pause}.`);

const c3 = {};
r = await L.step('Load the Summed roll-over reference battle again with automation for both teams; step limit 500, round limit 50, speed Fast; Run automation and wait (up to 120 seconds) until it is no longer running', 'An uncapped run finishes with a winner, or stops as stalled or unsupported with a readable reason', async () => {
  c3.load = await loadAuto('Summed roll-over');
  await fill(P.locator('input[aria-label="Automation step limit"]'), 500); await fill(P.locator('input[aria-label="Automation round limit"]'), 50);
  await P.locator('[aria-label="Automation speed"]').selectOption('50'); await P.waitForTimeout(200);
  c3.run = await runUntil(120000, /^(capped|stalled|finished|unsupported|waiting|failed)/);
  const s = await bstate(); c3.battle = { header: s.header, live: s.liveStatus, outcome: s.outcome, scores: s.scores?.[0], latest: s.latest?.summary };
  c3.scenario = await P.evaluate(() => (document.querySelector('section[aria-label="Scenario, terrain and objectives"]')?.textContent?.match(/Victory conditions reached\.[^.]*\./) ?? [null])[0]);
});
L.observe(`Load ${JSON.stringify(c3.load)}. Run ${JSON.stringify(c3.run)}. Battle ${JSON.stringify(c3.battle)}; scenario "${c3.scenario}".`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
