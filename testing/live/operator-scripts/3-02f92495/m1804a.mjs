// M18-04A - re-run of M18-04 (BLOCKED: unguarded selectOption on a hidden select).
// M18-04 - Human takeover and persistence (S4). Source: combat.dispatch stops running automation before a manual action
// and leaves it paused afterwards; importBattle restores automation paused ("Saved automation restored paused. Resume
// explicitly."); AutomatedPlayerControls unmount cleanup calls stopAutomation().
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const AP = () => P.locator('section[aria-label="Automated players"]');
const status = () => P.evaluate(() => document.querySelector('section[aria-label="Automated players"] p[role="status"]')?.textContent ?? null);
const fill = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await setValue(loc, v); return true; } return false; };
const chooseV = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await loc.selectOption(v); await P.waitForTimeout(250); return true; } return false; };
const openAP = async () => { const s = P.locator('summary', { hasText: /^Automated players$/ }); if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } };
const waitRunning = async (minSteps) => { for (let i = 0; i < 15; i++) { await P.waitForTimeout(700); const s = await status(); const n = Number(/· (\d+) steps/.exec(s || '')?.[1] ?? 0); if (/^running/.test(s || '') && n >= minSteps) return s; } return await status(); };
const battle = async () => { const s = await bstate(); return [s.header, ...(s.liveStatus || [])].join(' / '); };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'LIVE BATTLE') return { aborted: 'precondition', pre };

L.startMission('M18-04A');

let r = await L.step('Recorded setup: load the Summed roll-over reference battle with "Configure both teams for automation" ticked; speed 1 second, step limit 500; Run automation', 'Automation is running', async () => {
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  out.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  await openAP();
  await chooseV(P.locator('[aria-label="Automation speed"]'), '1000'); await fill(P.locator('input[aria-label="Automation step limit"]'), 500);
  out.run = await press(AP().locator('button', { hasText: /^Run automation$/ }));
  out.running = await waitRunning(2); out.battle = await battle();
});
L.observe(`Load ${out.load}; Run ${out.run}: "${out.running}"; battle ${out.battle}.`);

const c1 = {};
r = await L.step('While automation runs, take a manual action: select Scout #1 and press End turn; read the automation status and the Latest event; then switch cyan control to Human and press Run automation; read the status as it continues', 'The manual action pauses automation; Run then resumes from the new state', async () => {
  await selectActive('^Scout #1 ');
  c1.before = { status: await status(), battle: await battle() };
  c1.end = await press(cc().locator('button', { hasText: /^End turn$/ }));
  await P.waitForTimeout(1500);
  c1.after = { status: await status(), battle: await battle(), latest: (await bstate()).latest?.summary, details: (await bstate()).latest?.details };
  await P.waitForTimeout(2000); c1.afterWait = await status();
  await chooseV(P.locator('[aria-label="cyan control"]'), 'human');
  c1.run = await press(AP().locator('button', { hasText: /^Run automation$/ }));
  const trail = []; for (let i = 0; i < 6; i++) { await P.waitForTimeout(1000); trail.push(await status()); }
  c1.trail = trail; c1.battleAfter = await battle();
  c1.pause = await press(AP().locator('button', { hasText: /^Pause automation$/ }));
});
L.observe(`Before ${JSON.stringify(c1.before)}. End turn ${c1.end} -> ${JSON.stringify(c1.after)}; 2 s later "${c1.afterWait}". Cyan -> Human; Run ${c1.run}: ${JSON.stringify(c1.trail)}; battle ${c1.battleAfter}. Pause ${c1.pause}.`);

const c2 = {};
r = await L.step('Press Save; reload the page; open the Battle panel, "Demos and saved battles", "Load saved battle"; read the Automated players status', 'Automation is restored paused with "Saved automation restored paused. Resume explicitly."', async () => {
  c2.save = await press(cc().locator('button', { hasText: /^Save$/ })); c2.saveMsgs = await msgs();
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  await openSummaryIn(bp(), 'Demos and saved battles');
  c2.load = await press(bp().locator('button', { hasText: /^Load saved battle$/ })); await P.waitForTimeout(1500);
  await openAP();
  c2.status = await status(); c2.controls = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] select[aria-label$=" control"]')].map(e => e.getAttribute('aria-label') + '=' + e.selectedOptions[0]?.textContent)); c2.battle = await battle();
});
L.observe(`Save ${c2.save} ${JSON.stringify(c2.saveMsgs)}. Load saved battle ${c2.load}: status "${c2.status}"; ${JSON.stringify(c2.controls)}; battle ${c2.battle}.`);

const c3 = {};
r = await L.step('Load the Summed roll-over reference battle again with "Configure both teams for automation" ticked (both teams automated and pre-bound), speed 1 second; Run automation; once running, close the Battle panel for 3 seconds, then reopen it and read the status; Run again and switch to the Camera panel for 3 seconds, then return to the Battle panel and read the status', 'Record whether closing or switching away from the Battle panel pauses running automation', async () => {
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && !(await box.isChecked())) { await L.click(box); await P.waitForTimeout(200); }
  c3.load = await press(bp().locator('button', { hasText: /^Load Summed roll-over$/ })); await P.waitForTimeout(1500);
  await openAP(); await chooseV(P.locator('[aria-label="Automation speed"]'), '1000'); await fill(P.locator('input[aria-label="Automation step limit"]'), 500);
  c3.reasons = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] p.hint')].map(p => p.textContent).filter(s => /before automation/.test(s)));
  c3.run1 = await press(AP().locator('button', { hasText: /^Run automation$/ }));
  c3.running1 = await waitRunning(1);
  await h.ensurePanelClosed('Battle panel'); const closedAt = Date.now(); await P.waitForTimeout(3000);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800); await openAP();
  c3.afterClose = await status(); c3.closedMs = Date.now() - closedAt;
  await P.waitForTimeout(2000); c3.afterClose2 = await status();
  c3.run2 = await press(AP().locator('button', { hasText: /^Run automation$/ }));
  c3.running2 = await waitRunning(1);
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(3000);
  c3.cameraOpen = await P.evaluate(() => document.querySelector('aside[id^="workspace-panel-"]')?.getAttribute('aria-label') ?? null);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800); await openAP();
  c3.afterSwitch = await status();
  await P.waitForTimeout(2000); c3.afterSwitch2 = await status();
  c3.pause = await press(AP().locator('button', { hasText: /^Pause automation$/ }));
});
L.observe(`Reasons ${JSON.stringify(c3.reasons)}. Run ${c3.run1}: "${c3.running1}". Battle panel closed about ${c3.closedMs} ms; on reopening "${c3.afterClose}", 2 s later "${c3.afterClose2}". Run ${c3.run2}: "${c3.running2}". Switched to "${c3.cameraOpen}" for 3 s; back on the Battle panel "${c3.afterSwitch}", 2 s later "${c3.afterSwitch2}". Pause ${c3.pause}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
