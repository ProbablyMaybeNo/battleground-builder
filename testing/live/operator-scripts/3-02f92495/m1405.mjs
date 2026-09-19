// M14-05 - Rules and play configuration and Start battle gating.
// Source (CombatPanel.tsx "Battle start" section; battleRuntime.startBattle): Start battle first
// runs deploymentReadiness (unplaced models -> "Place every model before starting the battle.")
// and then requires >= 2 teams (-> "Invalid battle rules or battle readiness."). NumberFields
// clamp to their min/max on blur. The valid start is made on the restored two-team setup.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const roster = () => bp().locator('.deployment-roster button');
const unitSec = () => bp().locator('section[aria-label="Selected unit"]');
const cs = () => bp().locator('section[aria-label="Battle start"]');
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
const st = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); const s = a?.querySelector('section[aria-label="Battle start"]'); return {
  brand: document.querySelector('header small')?.textContent ?? null, badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0] ?? null : null,
  readiness: a?.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() ?? null,
  roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent) : null,
  startMsg: s ? [...s.querySelectorAll('[role="alert"],[role="status"]')].map(p => p.textContent.trim()) : null,
  combat: a?.querySelector('section[aria-label="Combat controls"] .section-label')?.textContent ?? null,
  combatMsg: a ? [...a.querySelectorAll('section[aria-label="Combat controls"] [role="status"], section[aria-label="Combat controls"] [role="alert"]')].map(p => p.textContent.trim()).slice(0, 3) : null,
  panelStatus: a ? [...a.querySelectorAll(':scope [role="status"]')].map(p => p.textContent.trim()).filter(Boolean).slice(0, 4) : null,
  status: document.querySelector('.status-notice')?.textContent ?? null }; });
const fields = () => cs().evaluate(s => ({
  selects: Object.fromEntries([...s.querySelectorAll('select')].map(e => [e.getAttribute('aria-label'), e.selectedOptions[0]?.textContent + ' | options: ' + [...e.options].map(o => o.textContent).join(' / ')])),
  numbers: Object.fromEntries([...s.querySelectorAll('input[type=number]')].map(i => [i.getAttribute('aria-label'), i.value + ' [' + i.min + '..' + i.max + ']'])),
  startDisabled: [...s.querySelectorAll('button')].find(b => b.textContent.trim() === 'Start battle')?.disabled ?? null,
  initiativeEditor: [...s.querySelectorAll('button')].some(b => /initiative/i.test(b.textContent)) }));
const hover = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); };
const clickAt = async (x, y) => { await hover(x, y); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); };
const arm = async (i) => { await L.click(roster().nth(i)); await P.waitForTimeout(300); await L.click(unitSec().locator('button', { hasText: /Arm placement/ })); await P.waitForTimeout(300); };
const rulesTab = async () => { await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500); };
const deployTab = async () => { await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /^Deploy/ })); await P.waitForTimeout(400); };
const start = async () => { await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1500); };
const leave = async () => { await L.click(P.locator('button', { hasText: /^Back to board editor$/ }).first()); await P.waitForTimeout(800); };
const openBattle = async () => { await h.ensurePanel('Battle panel'); await P.waitForTimeout(700); };
const num = async (label, v) => { await setValue(cs().locator(`input[aria-label="${label}"]`), v); return cs().locator(`input[aria-label="${label}"]`).inputValue(); };
await openBattle();
const pre = await st();
if (pre.nav !== 'Deploy · 7/8' || !/Bravo Leader · Reserve/.test(pre.roster[4]) || !(await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.battle.setups.v1') || '[]').some(s => s.name === 'Imported battle')))) return { aborted: 'precondition', pre };

L.startMission('M14-05');

// ---- check 3a: undeployed units ---------------------------------------------------------
const c3 = {};
let r = await L.step('With Bravo Leader still in reserve (7/8), open Rules & play and press Start battle', 'Start is refused with a readable message and the setup stays in BATTLE SETUP', async () => {
  await rulesTab(); c3.defaults = await fields();
  await start(); c3.undeployed = await st();
});
L.observe(`Rules & play defaults ${JSON.stringify(c3.defaults)}. Start with 7/8: brand "${c3.undeployed.brand}", messages ${JSON.stringify(c3.undeployed.startMsg)}, combat ${JSON.stringify(c3.undeployed.combat)}.`);

// ---- check 3b: one team -----------------------------------------------------------------
r = await L.step('Back to board editor; begin a setup with only Team Alpha, deploy its four units at 10,22 / 12,22 / 14,22 / 16,22, then press Start battle on Rules & play', 'A one-team battle is refused with a readable message', async () => {
  await leave(); await openBattle();
  const sel = async (n, want) => { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } };
  await sel('Faction team', false); await sel('Team Alpha', true); await sel('Team Bravo', false);
  c3.oneTeamSel = await bp().evaluate(a => [...a.querySelectorAll('.entity-list button[aria-pressed="true"]')].map(b => b.querySelector('span')?.childNodes[0]?.textContent.trim()));
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  for (const [i, x, y] of [[0, 10, 22], [1, 12, 22], [2, 14, 22], [3, 16, 22]]) { await arm(i); await clickAt(x, y); }
  c3.oneDeployed = await st();
  await rulesTab(); await start(); c3.oneTeam = await st();
});
L.observe(`Selected ${JSON.stringify(c3.oneTeamSel)}; deployed ${c3.oneDeployed.nav}, readiness "${c3.oneDeployed.readiness}". Start: brand "${c3.oneTeam.brand}", messages ${JSON.stringify(c3.oneTeam.startMsg)}, combat ${JSON.stringify(c3.oneTeam.combat)}.`);

// ---- restore the two-team setup and finish deployment ----------------------------------------
r = await L.step('Recorded setup: Back to board editor, restore the saved "Imported battle" (Team Alpha vs Team Bravo, 7/8), and deploy Bravo Leader on the road at 10,5', 'The two-team setup is fully deployed (8/8, Ready)', async () => {
  await leave(); await openBattle();
  const d = bp().locator('details').filter({ has: P.locator('summary', { hasText: /^Saved setups/ }) });
  if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(250); }
  await d.locator('select[aria-label="Saved battle"]').selectOption({ label: 'Imported battle' }); await P.waitForTimeout(200);
  await L.click(d.locator('button', { hasText: /Restore saved setup/ })); await P.waitForTimeout(1000);
  await deployTab(); await arm(4); await clickAt(10, 5);
  c3.full = await st();
});
L.observe(`Restored and completed: ${c3.full.nav}, readiness "${c3.full.readiness}", Bravo Leader "${c3.full.roster?.[4]}".`);

// ---- check 1 ---------------------------------------------------------------------------
const c1 = {};
r = await L.step('Rules & play: set Health stat Health, Armor stat Armor, Movement stat Move; cycle Turn structure through all four options and back to Whole team; set Move allowance 6, Ranged range 24, Melee range 150 (then 1.5), Interaction range 1, Damage 1, Dangerous terrain damage 1, Penetration 0, Round limit 8', 'Every select and numeric rule field accepts values within its limits', async () => {
  await rulesTab();
  c1.before = await fields();
  for (const [l, v] of [['Health stat', 'Health'], ['Armor stat', 'Armor'], ['Movement stat', 'Move']]) { await cs().locator(`select[aria-label="${l}"]`).selectOption({ label: v }); await P.waitForTimeout(200); }
  c1.turn = [];
  for (const v of ['alternating-unit', 'alternating-squad', 'initiative-unit', 'team']) { await cs().locator('select[aria-label="Turn structure"]').selectOption(v); await P.waitForTimeout(300); const f = await fields(); c1.turn.push({ v, shown: f.selects['Turn structure']?.split(' | ')[0], initiativeEditor: f.initiativeEditor, startDisabled: f.startDisabled }); }
  c1.nums = {};
  for (const [l, v] of [['Move allowance', 6], ['Ranged range', 24], ['Melee range', 150], ['Interaction range', 1], ['Damage', 1], ['Dangerous terrain damage', 1], ['Penetration', 0], ['Round limit', 8]]) c1.nums[l] = await num(l, v);
  c1.meleeClamp = c1.nums['Melee range'];
  c1.nums['Melee range (second)'] = await num('Melee range', 1.5);
  c1.after = await fields();
});
L.observe(`Before ${JSON.stringify(c1.before.selects)}. Turn structure cycle ${JSON.stringify(c1.turn)}. Numeric read-backs ${JSON.stringify(c1.nums)}. After ${JSON.stringify({ selects: Object.fromEntries(Object.entries(c1.after.selects).map(([k, v]) => [k, v.split(' | ')[0]])), numbers: c1.after.numbers })}.`);
const sv = (f, l) => f.selects[l]?.split(' | ')[0];
L.assess(1, (sv(c1.after, 'Health stat') === 'Health' && sv(c1.after, 'Armor stat') === 'Armor' && sv(c1.after, 'Movement stat') === 'Move' && sv(c1.after, 'Turn structure') === 'Whole team'
  && JSON.stringify(c1.turn.map(t => t.shown)) === '["Alternating units","Alternating squads","Initiative units","Whole team"]'
  && c1.nums['Move allowance'] === '6' && c1.nums['Ranged range'] === '24' && c1.meleeClamp === '100' && c1.nums['Melee range (second)'] === '1.5' && c1.nums['Interaction range'] === '1' && c1.nums['Damage'] === '1' && c1.nums['Dangerous terrain damage'] === '1' && c1.nums['Penetration'] === '0' && c1.nums['Round limit'] === '8') ? 'PASSED' : 'FAILED',
  `The Health, Armor and Movement stat selects list the library stats (${c1.before.selects['Health stat']?.split(' | ')[1]}) and took Health, Armor and Move, from defaults ${JSON.stringify(['Health stat', 'Armor stat', 'Movement stat'].map(l => sv(c1.before, l)))}. Turn structure offers ${c1.before.selects['Turn structure']?.split(' | ')[1]}, and each could be chosen (${JSON.stringify(c1.turn.map(t => t.shown + (t.initiativeEditor ? ' (+initiative editor)' : '') + (t.startDisabled ? ' [Start disabled]' : '')))}). It was left on Whole team. The numeric rule fields accept values within their limits: ${JSON.stringify(c1.nums)}. Melee range is limited to 0..100, so typing 150 clamped to ${c1.meleeClamp} before 1.5 was entered. The fields and their declared limits read ${JSON.stringify(c1.after.numbers)}.`);

// ---- check 2 ---------------------------------------------------------------------------
const c2 = {};
r = await L.step('Open "Checks and objective": Attack mechanic "Summed roll-over", Hacking mechanic "Roll-under check", Objective "Objective", Points to win 3; then Seed 7', 'The mechanic selects, objective, points to win and seed accept values', async () => {
  const d = cs().locator('details').filter({ has: P.locator('summary', { hasText: /^Checks and objective$/ }) });
  if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); }
  c2.options = await fields();
  await cs().locator('select[aria-label="Attack mechanic"]').selectOption({ label: 'Summed roll-over' }); await P.waitForTimeout(200);
  await cs().locator('select[aria-label="Hacking mechanic"]').selectOption({ label: 'Roll-under check' }); await P.waitForTimeout(200);
  await cs().locator('select[aria-label="Objective"]').selectOption({ label: 'Objective' }); await P.waitForTimeout(200);
  c2.points = await num('Points to win', 3);
  c2.seed = await num('Seed', 7);
  c2.after = await fields();
});
L.observe(`Options ${JSON.stringify(Object.fromEntries(['Attack mechanic', 'Hacking mechanic', 'Objective'].map(l => [l, c2.options.selects[l]])))}. After: ${JSON.stringify(Object.fromEntries(['Attack mechanic', 'Hacking mechanic', 'Objective'].map(l => [l, sv(c2.after, l)])))}, Points to win ${c2.points}, Seed ${c2.seed}.`);
L.assess(2, (sv(c2.after, 'Attack mechanic') === 'Summed roll-over' && sv(c2.after, 'Hacking mechanic') === 'Roll-under check' && sv(c2.after, 'Objective') === 'Objective' && c2.points === '3' && c2.seed === '7') ? 'PASSED' : 'FAILED',
  `The Attack and Hacking mechanic selects offer "Use default attack/hack" plus every saved mechanic (${c2.options.selects['Attack mechanic']?.split(' | ')[1]}) and took "Summed roll-over" and "Roll-under check". Objective offers ${c2.options.selects['Objective']?.split(' | ')[1]} (the board's objective marker) and took "Objective". Points to win accepted ${c2.points} and Seed accepted ${c2.seed}.`);

// ---- check 3c: valid start --------------------------------------------------------------
r = await L.step('Press Start battle with everything valid', 'LIVE BATTLE starts', async () => {
  c3.ready = await fields();
  await start(); c3.live = await st();
});
L.observe(`Start disabled beforehand: ${c3.ready.startDisabled}. After Start: brand "${c3.live.brand}", badge "${c3.live.badge}", combat header ${JSON.stringify(c3.live.combat)}, messages ${JSON.stringify(c3.live.combatMsg)}, status "${c3.live.status}".`);
L.assess(3, ((c3.undeployed.startMsg || []).some(m => m === 'Place every model before starting the battle.') && c3.undeployed.brand === 'BATTLE SETUP'
  && (c3.oneTeam.startMsg || []).length > 0 && c3.oneTeam.brand === 'BATTLE SETUP' && c3.oneDeployed.nav === 'Deploy · 4/4'
  && c3.live.brand === 'LIVE BATTLE' && /BATTLE \/ ROUND 1/.test(c3.live.combat || '')) ? 'PASSED' : 'FAILED',
  `Start battle with an undeployed unit (7/8) was refused with ${JSON.stringify(c3.undeployed.startMsg)}, and the app stayed in "${c3.undeployed.brand}". With only one team (Team Alpha alone, deployed 4/4, readiness "${c3.oneDeployed.readiness}") it was refused with ${JSON.stringify(c3.oneTeam.startMsg)}, again staying in "${c3.oneTeam.brand}". With everything valid (Team Alpha vs Team Bravo, 8/8, the rules above) Start battle started "${c3.live.brand}" (badge "${c3.live.badge}") with the combat header "${c3.live.combat}" and ${JSON.stringify(c3.live.combatMsg)}.`);

out.c1 = c1; out.c2 = { after: c2.after.selects, points: c2.points, seed: c2.seed }; out.c3 = { undeployed: c3.undeployed.startMsg, oneTeamSel: c3.oneTeamSel, oneDeployed: [c3.oneDeployed.nav, c3.oneDeployed.readiness], oneTeam: c3.oneTeam.startMsg, full: [c3.full.nav, c3.full.readiness], live: c3.live, defaults: c3.defaults };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
