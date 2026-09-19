// M16-01 - Reference battles load. Source: PortableBattleControls ("Portable saves and recovery" >
// "Reference battles": checkbox "Configure both teams for automation", "Load <name>" per REFERENCE_SYSTEMS);
// referenceBattles.ts (index 0 Summed roll-over: team; 1 Success pool: alternating-unit; 2 Opposed
// roll-under: initiative-unit; phase2 package named after the system, 1 hazard "Hazard strip", reserves;
// startBattle seed 42); combat.importBattle restores automation paused ("Saved automation restored paused.
// Resume explicitly."); Phase2BattleControls header "<package> · <scenario> · terrain links N · hazards N".
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
// Open the first visible, closed <summary> with this exact text inside the workspace panel.
const openSummary = async (text) => {
  const loc = bp().locator('summary').filter({ hasText: new RegExp('^' + text + '$') });
  for (let i = 0; i < await loc.count(); i++) { const s = loc.nth(i); if (await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } }
  return false;
};
const openRefs = async () => {
  const live = (await bstate()).brand === 'LIVE BATTLE';
  const path = live ? ['Battle files and examples', 'Portable saves and recovery', 'Reference battles'] : ['Demos and saved battles', 'Portable saves and recovery', 'Reference battles'];
  const opened = []; for (const t of path) opened.push(t + ':' + await openSummary(t)); return opened;
};
const read = async () => {
  const s = await bstate();
  const scen = await P.evaluate(() => { const x = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); return x ? x.textContent.replace(/\s+/g, ' ').slice(0, 260) : null; });
  const auto = await P.evaluate(() => { const x = document.querySelector('section[aria-label="Automated players"]'); if (!x) return null; return { controls: [...x.querySelectorAll('select[aria-label$=" control"]')].map(e => e.getAttribute('aria-label').replace(/ control$/, '') + '=' + e.value), status: [...x.querySelectorAll('p.hint')].map(p => p.textContent).find(t => / steps · Decision owner/.test(t)) ?? null }; });
  return { brand: s.brand, header: s.header, live: s.liveStatus, mode: s.scores?.[1] ?? null, board: await P.evaluate(() => document.querySelector('header')?.textContent?.replace(/\s+/g, ' ').slice(0, 120) ?? null), msgs: await msgs(), scen, auto, initiative: await P.evaluate(() => !!document.querySelector('section[aria-label="Initiative queue"]')) };
};
const load = async (name, automated) => {
  const path = await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  const boxVisible = (await box.count()) === 1 && await box.isVisible();
  if (boxVisible && (await box.isChecked()) !== automated) { await L.click(box); await P.waitForTimeout(200); }
  const btn = bp().locator('button', { hasText: new RegExp('^Load ' + name + '$') });
  const state = (await btn.count()) === 1 && await btn.isVisible() ? ((await btn.isEnabled()) ? 'enabled' : 'disabled') : 'not visible';
  if (state === 'enabled') { await L.click(btn); await P.waitForTimeout(2000); }
  return { path, boxVisible, boxChecked: boxVisible ? await box.isChecked().catch(() => null) : null, button: state, ...(await read()) };
};
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-01');

const R = {};
let r = await L.step('In the Battle panel open "Battle files and examples" > "Portable saves and recovery" > "Reference battles" (automation box unticked) and press "Load Summed roll-over"; read the battle, its mode and the Scenario section', 'Summed roll-over loads as a live whole-team battle; the scenario section shows its package, scenario, hazard and link counts', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
  R.summed = await load('Summed roll-over', false);
});
L.observe(`Summed roll-over: ${JSON.stringify(R.summed)}.`);
r = await L.step('Open the same path again and press "Load Success pool"', 'Success pool loads as a live alternating-units battle with its scenario summary', async () => { R.pool = await load('Success pool', false); });
L.observe(`Success pool: ${JSON.stringify(R.pool)}.`);
r = await L.step('Open the same path again and press "Load Opposed roll-under"', 'Opposed roll-under loads as a live initiative-units battle with its scenario summary', async () => { R.opposed = await load('Opposed roll-under', false); });
L.observe(`Opposed roll-under: ${JSON.stringify(R.opposed)}.`);
r = await L.step('Open the same path, tick "Configure both teams for automation" and press "Load Summed roll-over"; read the Automated players controls and status', 'Both teams load as automated, and automation is paused', async () => { R.auto = await load('Summed roll-over', true); });
L.observe(`With automation ticked: ${JSON.stringify(R.auto)}.`);

out.R = R;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
