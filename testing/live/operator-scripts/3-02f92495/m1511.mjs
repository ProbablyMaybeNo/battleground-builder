// M15-11 - Round limit and points to win (S2). Source: battleRuntime finish(): when runtime.phase2 exists
// (UI-started battles carry a Phase 2 scenario package, seen in M15-08A) only phase2Victory decides the finish;
// rules.roundLimit is checked only in the non-phase2 branch.
// Deployment: QA Ranger #5 14.5,33.5; #6 12.5,33.5; #7 9.5,34.5 (0.8 inch from the Objective); QA Ranger Copy
// 10.5,22.5; Team Bravo on y 25.5. No attacks, so "Resume current setup" carries no casualties.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; if (!cal) return { aborted: 'no calibration' };
const cam = await P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
if (cam !== 'TOP') return { aborted: 'camera is ' + cam };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const OBJ = 'a943e2a9-1bf1-4dad-9aaa-e42094539dc7';
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const scen = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); return s ? s.innerText.replace(/\s+/g, ' ').slice(0, 600) : null; });
const snap = async () => { const s = await bstate(); return { header: s.header, live: s.liveStatus, outcome: s.outcome, scores: s.scores?.[0], latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs() }; };
const endTurn = async () => { const b = cc().locator('button', { hasText: /^End turn$/ }); if ((await b.count()) === 1 && await b.isEnabled()) { await L.click(b); await actWait(); return true; } return false; };
const openChecks = async () => { const chk = cs().locator('summary', { hasText: /^Checks and objective$/ }); if ((await chk.count()) === 1 && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(300); } };
const rulesAndStart = async ({ objective, points, roundLimit }) => {
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  const armor = cs().locator('select[aria-label="Armor stat"]');
  if ((await armor.evaluate(e => [...e.options].some(o => o.value === ''))) && (await armor.inputValue()) !== '') { await armor.selectOption(''); await P.waitForTimeout(150); }
  await setValue(cs().locator('input[aria-label="Damage"]'), 1);
  await setValue(cs().locator('input[aria-label="Round limit"]'), roundLimit);
  await openChecks();
  const obj = cs().locator('select[aria-label="Objective"]'); if ((await obj.inputValue()) !== objective) { await obj.selectOption(objective); await P.waitForTimeout(200); }
  await setValue(cs().locator('input[aria-label="Points to win"]'), points);
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  const rules = await cs().evaluate(s => Object.fromEntries(['Turn structure', 'Damage', 'Round limit', 'Objective', 'Points to win', 'Seed'].map(l => { const e = s.querySelector(`[aria-label="${l}"]`); return [l, e?.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e?.value]; })));
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  const s = await bstate(); const startMsgs = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent));
  let bravoFirst = false; if (s.brand === 'LIVE BATTLE' && /Bravo/.test(s.liveStatus?.[0] || '')) { await endTurn(); bravoFirst = true; }
  return { rules, start: [s.brand, s.header, ...(s.liveStatus || [])].join(' / '), startMsgs, bravoFirst };
};
const resumeSetup = async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const resume = bp().locator('button', { hasText: /^Resume current setup$/ });
  if ((await resume.count()) !== 1 || !(await resume.isVisible())) return false;
  await L.click(resume); await P.waitForTimeout(1200); return true;
};
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M15-11');

// ---- battle A: round limit 2, no objective -------------------------------------------------------
const A = {};
let r = await L.step('Recorded setup: begin a fresh "QA Limit Battle" (Team Bravo + QA Squad Team); deploy QA Ranger #5 at 14,33, #6 at 12,33, #7 at 9,34 and QA Ranger Copy at 10,22, and Team Bravo at 10,25 / 12,25 / 14,25 / 16,25; Rules & play: Whole team, no armor, Damage 1, Round limit 2, no Objective, Points to win 1, Seed 7; Start battle', 'A small whole-team battle is live with Round limit 2', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
  for (const [n, want] of [['Faction team', false], ['Team Alpha', false], ['Team Bravo', true], ['QA Squad Team', true], ['QA Squad Team Copy', false]]) { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } }
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Limit Battle');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  const roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent));
  const qaCells = [[14, 33], [12, 33], [9, 34], [10, 22]], bravoCells = [[10, 25], [12, 25], [14, 25], [16, 25]];
  const qa = roster.map((t, i) => [t, i]).filter(([t]) => t === 'QA Squad Team').map(([, i]) => i), bravo = roster.map((t, i) => [t, i]).filter(([t]) => t === 'Team Bravo').map(([, i]) => i);
  const want = new Map([...qa.map((i, k) => [i, qaCells[k]]), ...bravo.map((i, k) => [i, bravoCells[k]])]);
  for (const [i, [x, y]] of want) { await L.click(bp().locator('.deployment-roster button').nth(i)); await P.waitForTimeout(250); await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(250); await clickAt(x, y); }
  A.roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  A.misplaced = A.roster.map((t, i) => { const w = want.get(i); const m = /Placed · ([\d.]+), ([\d.]+)/.exec(t); return w && !(m && Number(m[1]) === w[0] + 0.5 && Number(m[2]) === w[1] + 0.5) ? t : null; }).filter(Boolean);
  if (A.misplaced.length) return;
  A.start = await rulesAndStart({ objective: '', points: 1, roundLimit: 2 });
});
if (A.misplaced?.length || !/^LIVE BATTLE/.test(A.start?.start || '')) return { stop: 'setup incomplete; mission left IN PROGRESS', A };
L.observe(`Roster ${JSON.stringify(A.roster)}. Rules ${JSON.stringify(A.start.rules)}. Start "${A.start.start}" ${JSON.stringify(A.start.startMsgs)}${A.start.bravoFirst ? ' (Bravo first, ended)' : ''}.`);

r = await L.step('Battle A: press End turn for each team until the battle finishes or round 8 is reached, reading the header after each; then read the Scenario panel', 'Record whether the battle ends at Round limit 2 (after round 2)', async () => {
  A.trail = [];
  for (let i = 0; i < 16; i++) {
    const s0 = await bstate(); if (s0.liveStatus?.[1] !== 'playing' || /ROUND 8/.test(s0.header || '')) break;
    const ok = await endTurn(); const s1 = await bstate();
    A.trail.push(`${s1.header} / ${(s1.liveStatus || []).join(' / ')}${s1.outcome ? ' / ' + s1.outcome : ''}`);
    if (!ok) break;
  }
  A.final = await snap(); A.scenario = await scen();
});
L.observe(`Trail ${JSON.stringify(A.trail)}. Final ${JSON.stringify(A.final)}. Scenario panel "${A.scenario}".`);

// ---- battle B: objective chosen -----------------------------------------------------------------
const B = {};
r = await L.step('Battle B: Back to board editor; "Resume current setup"; Rules & play: Whole team, Round limit 2, Objective "Objective", Points to win 1, Seed 7; Start battle; QA Ranger #7 presses Capture', 'Reaching Points to win ends the battle with that team winning', async () => {
  B.resumed = await resumeSetup(); if (!B.resumed) return;
  B.roster = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  B.start = await rulesAndStart({ objective: OBJ, points: 1, roundLimit: 2 });
  if (!/^LIVE BATTLE/.test(B.start.start)) return;
  await selectActive('^QA Ranger #7 ');
  const s0 = await snap();
  const cap = cc().locator('button', { hasText: /^Capture( \d+ AP)?$/ }); B.capState = (await cap.isEnabled()) ? 'enabled' : 'disabled';
  if (B.capState === 'enabled') { await L.click(cap); await actWait(); await P.waitForTimeout(400); }
  B.before = s0; B.after = await snap(); B.scenario = await scen();
});
L.observe(`Resumed ${B.resumed}; roster ${JSON.stringify(B.roster)}. Rules ${JSON.stringify(B.start?.rules)}; start "${B.start?.start}" ${JSON.stringify(B.start?.startMsgs)}. Capture ${B.capState}: before ${JSON.stringify(B.before)} -> after ${JSON.stringify(B.after)}. Scenario "${B.scenario}".`);

// ---- battle C: no objective, points to win -------------------------------------------------------
const C = {};
r = await L.step('Battle C: Back to board editor; "Resume current setup"; Rules & play: no Objective, Points to win 1, Round limit 2, Seed 7; Start battle; QA Ranger #7 presses Capture, then the Scenario panel\'s "capture objective"', 'Record what Points to win does without an Objective chosen', async () => {
  C.resumed = await resumeSetup(); if (!C.resumed) return;
  C.start = await rulesAndStart({ objective: '', points: 1, roundLimit: 2 });
  if (!/^LIVE BATTLE/.test(C.start.start)) return;
  await selectActive('^QA Ranger #7 ');
  const cap = cc().locator('button', { hasText: /^Capture( \d+ AP)?$/ }); C.capState = (await cap.isEnabled()) ? 'enabled' : 'disabled';
  if (C.capState === 'enabled') { await L.click(cap); await actWait(); await P.waitForTimeout(300); }
  C.afterCapture = await snap();
  const sc = P.locator('section[aria-label="Scenario, terrain and objectives"] button', { hasText: /^capture objective$/ });
  C.scenButton = (await sc.count()) === 1 ? ((await sc.isVisible()) ? ((await sc.isEnabled()) ? 'enabled' : 'disabled [' + (await sc.getAttribute('title')) + ']') : 'hidden') : 'count ' + (await sc.count());
  if (C.scenButton === 'enabled') { await L.click(sc); await actWait(); await P.waitForTimeout(400); }
  C.after = await snap(); C.scenario = await scen();
});
L.observe(`Resumed ${C.resumed}. Rules ${JSON.stringify(C.start?.rules)}; start "${C.start?.start}". Capture ${C.capState}: ${JSON.stringify(C.afterCapture)}. Scenario capture objective ${C.scenButton}; after ${JSON.stringify(C.after)}. Scenario "${C.scenario}".`);

out.A = A; out.B = B; out.C = C;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
