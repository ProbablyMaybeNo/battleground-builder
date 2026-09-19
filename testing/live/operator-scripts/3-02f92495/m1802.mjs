// M18-02 - Running and pausing automation. Source: AutomatedPlayerControls (speed select 1000/500/50 ms; Run sets
// status running; Pause "Stops after any in-flight action finishes."; role=status "<status> · N steps · Decision owner:
// X. message"; "Decision explanations (N recent)" items "#n · team · action · Policy vX. reason Seed S, check index C."
// with "Rejected alternatives (up to 20)").
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const AP = () => P.locator('section[aria-label="Automated players"]');
const status = () => P.evaluate(() => document.querySelector('section[aria-label="Automated players"] p[role="status"]')?.textContent ?? null);
const fill = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await setValue(loc, v); return true; } return false; };
const openAP = async () => { const s = P.locator('summary', { hasText: /^Automated players$/ }); if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } };
const controls = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); const pick = ['Ranged attack', 'Preview move', 'End turn', 'Save', 'Rest / recover', 'Run automation', 'Pause automation']; return c ? Object.fromEntries(pick.map(t => { const b = [...c.querySelectorAll('button')].find(x => x.textContent.trim().replace(/\s*\d+ AP$/, '') === t); return [t, b ? (b.disabled ? 'disabled' : 'enabled') : 'absent']; })) : null; });
const run = async (speedValue, ms) => {
  const sp = P.locator('[aria-label="Automation speed"]'); if ((await sp.count()) === 1) { await sp.selectOption(String(speedValue)); await P.waitForTimeout(250); }
  const before = await status();
  const r = await press(AP().locator('button', { hasText: /^Run automation$/ }));
  const samples = []; for (let t = 0; t < ms; t += 1000) { await P.waitForTimeout(1000); samples.push(await status()); }
  const during = await controls();
  const pause = await press(AP().locator('button', { hasText: /^Pause automation$/ }));
  const atPause = await status(); await P.waitForTimeout(2500); const later = await status();
  return { speed: speedValue, before, run: r, samples, during, pause, atPause, later, header: (await bstate()).header, live: (await bstate()).liveStatus };
};
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'LIVE BATTLE') return { aborted: 'precondition', pre };

L.startMission('M18-02');

let r = await L.step('Precondition from M18-01: both teams automated with morale/rally checks and retreat distance bound; raise Automation step limit to 500 and round limit to 50; read the status line', 'Automation is configured and paused', async () => {
  await openAP();
  await fill(P.locator('input[aria-label="Automation step limit"]'), 500); await fill(P.locator('input[aria-label="Automation round limit"]'), 50);
  out.start = { status: await status(), controls: await controls(), reasons: await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] p.hint')].map(p => p.textContent).filter(s => /before automation/.test(s))) };
});
L.observe(`Start ${JSON.stringify(out.start)}.`);

const c1 = [];
r = await L.step('Set Action interval "1 second" and press Run automation for about 4 seconds, reading the status every second; press Pause automation. Repeat at "0.5 seconds" (3 seconds) and "Fast" (2 seconds); after each pause wait 2.5 seconds and read the status again', 'Each speed advances decisions; the status shows steps and the decision owner; Pause stops further steps', async () => {
  c1.push(await run(1000, 4000));
  c1.push(await run(500, 3000));
  c1.push(await run(50, 2000));
});
L.observe(c1.map(x => JSON.stringify(x)).join(' || '));

const c3 = {};
r = await L.step('Open "Decision explanations" and the first "Rejected alternatives" list; read the entries', 'Each decision lists its reason, seed and check index, and rejected alternatives list reasons', async () => {
  const s = AP().locator('summary', { hasText: /^Decision explanations/ });
  if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); }
  const rj = AP().locator('li.automation-decision summary', { hasText: /^Rejected alternatives/ }).first();
  if ((await rj.count()) >= 1 && await rj.isVisible() && !(await rj.evaluate(e => e.parentElement.open))) { await L.click(rj); await P.waitForTimeout(300); }
  c3.summary = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] summary')].map(s => s.textContent).find(t => /^Decision explanations/.test(t)) ?? null);
  c3.items = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] li.automation-decision')].slice(0, 4).map(li => { const own = [...li.childNodes].filter(n => n.nodeType === 3 || (n.nodeType === 1 && n.tagName !== 'DETAILS')).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim(); const rej = [...li.querySelectorAll('details li')].map(x => x.textContent).slice(0, 4); return { own, rejected: rej, rejectedCount: li.querySelectorAll('details li').length }; }));
});
L.observe(`${c3.summary}: ${JSON.stringify(c3.items)}.`);

out.c1 = c1; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
