// M14-02 - Ground deployment of Team Alpha + Team Bravo (8 x 1" round bases), top-down camera,
// verified board<->screen mapping ctx.vars.cal14 (17.5 px/inch, exact on all targets).
// Source (DeploymentLayer.tsx, deployment.ts, App.tsx): Arm placement sets placingId; hovering
// shows a ghost token with a label (name + error or "CLICK TO DEPLOY"); a click calls place();
// errors: off board "Keep the entire model base inside the board.", solid structure "Models
// cannot be placed on solid structures.", overlap "Model bases cannot overlap at the same
// elevation."; Escape (outside inputs) calls arm(null). The status bar shows battle.message.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14;
if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
const roster = () => bp().locator('.deployment-roster button');
const state = () => P.evaluate(() => {
  const a = document.querySelector('aside[id^="workspace-panel-"]');
  return {
    nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()) : null,
    readiness: a?.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() ?? null,
    readinessItems: a ? [...a.querySelectorAll('details[aria-label="Deployment readiness"] li')].map(l => l.textContent.trim()) : null,
    roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => (b.classList.contains('selected') ? '*' : '') + b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent + ' / ' + b.querySelector('small')?.textContent) : null,
    selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null,
    ghost: document.querySelector('[data-testid="unit-placement-preview"]')?.textContent ?? null,
    badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(), hint: document.querySelector('.mode-hint')?.textContent ?? null,
    status: document.querySelector('.status-notice')?.textContent ?? null,
    camera: (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null,
    panelRight: a ? Math.round(a.getBoundingClientRect().right) : null,
  };
});
const setupUnits = () => P.evaluate(() => null);
const hover = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(350); return s; };
const clickAt = async (x, y) => { const s = await hover(x, y); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); return s; };
const arm = async (i) => { await L.click(roster().nth(i)); await P.waitForTimeout(300); await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(300); };
const TARGETS = [[10, 22], [12, 22], [14, 22], [16, 22], [10, 25], [12, 25], [14, 25], [16, 25]];
if (Math.min(...TARGETS.map(([x, y]) => scr(x, y).sx)) < 600) return { aborted: 'targets too far left' };

await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
const pre = await state();
if (pre.camera !== 'TOP' || pre.nav?.length) return { aborted: 'unexpected state', pre, readouts: await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent) };
if (await teamBtn('Team Bravo').count() !== 1 || await teamBtn('Faction team').count() !== 1) return { aborted: 'team locators' };

L.startMission('M14-02');

// ---- recorded setup -------------------------------------------------------------------
let r = await L.step('Recorded setup: in the Battle panel deselect Faction team, select Team Bravo, name the battle "QA Battle One" and press Begin setup', 'A Team Alpha + Team Bravo setup with 8 units in reserve', async () => {
  const sel = async (n, want) => { const b = teamBtn(n); if (((await b.getAttribute('aria-pressed')) === 'true') !== want) { await L.click(b); await P.waitForTimeout(250); } };
  await sel('Faction team', false); await sel('Team Alpha', true); await sel('Team Bravo', true);
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Battle One');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1200);
  out.begun = await state();
});
L.observe(`After Begin setup: ${JSON.stringify(out.begun)}.`);
if (!out.begun.nav || !/0\/8/.test(out.begun.nav[0]) || out.begun.panelRight > 590) { return { stop: 'setup not as expected; mission left IN PROGRESS for review', begun: out.begun }; }

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
r = await L.step('Select the first roster entry (Team Alpha / Alpha Leader), press "Arm placement", hover board cell 10,22 and click it', 'A ghost token labelled CLICK TO DEPLOY follows the pointer and the click deploys the unit', async () => {
  await arm(0);
  c1.armed = await state();
  await hover(10, 22);
  c1.hovering = await state();
  await clickAt(10, 22);
  c1.placed = await state();
});
L.observe(`Armed: hint "${c1.armed.hint}", status "${c1.armed.status}". Hovering 10,22: ghost "${c1.hovering.ghost}". After the click: roster ${JSON.stringify(c1.placed.roster?.slice(0, 2))}, nav ${JSON.stringify(c1.placed.nav)}, status "${c1.placed.status}", ghost ${JSON.stringify(c1.placed.ghost)}.`);
L.assess(1, (/Preview then click to deploy/.test(c1.armed.hint) && c1.hovering.ghost === 'Alpha LeaderCLICK TO DEPLOY' && /Alpha Leader · Placed · 10.5, 22.5″/.test(c1.placed.roster[0]) && /1\/8/.test(c1.placed.nav[0]) && c1.placed.ghost === null) ? 'PASSED' : 'FAILED',
  `Selecting "Team Alpha / Alpha Leader" and pressing Arm placement set the hint to "${c1.armed.hint}" and the status to "${c1.armed.status}". Hovering board cell 10,22 showed the ghost token labelled "${c1.hovering.ghost}", which is the unit name plus CLICK TO DEPLOY. The click deployed it: the roster now reads "${c1.placed.roster[0]}", at the snapped cell centre, the tab reads "${c1.placed.nav[0]}", and the ghost cleared.`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
r = await L.step('Select Team Alpha / Alpha Trooper and arm it; hover and click off the board (37,12), on Building 08 (26,10), and on the placed Alpha Leader (10,22); then click the status line and press Escape', 'Each invalid spot shows its placement error and deploys nothing; Esc cancels the armed placement', async () => {
  await arm(1);
  for (const [k, x, y] of [['off', 37, 12], ['building', 26, 10], ['overlap', 10, 22]]) {
    await hover(x, y); const g = await state();
    await clickAt(x, y); const after = await state();
    c2[k] = { ghost: g.ghost, status: after.status, roster1: after.roster?.[1], nav: after.nav?.[0], hint: after.hint };
  }
  await L.click(P.locator('.status-notice')); await P.waitForTimeout(250);
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);
  await hover(12, 22);
  c2.esc = await state();
});
L.observe(`Off board: ${JSON.stringify(c2.off)}. On Building 08: ${JSON.stringify(c2.building)}. On the placed leader: ${JSON.stringify(c2.overlap)}. After Escape (hovering a free cell): hint "${c2.esc.hint}", ghost ${JSON.stringify(c2.esc.ghost)}, roster ${JSON.stringify(c2.esc.roster?.[1])}, nav ${JSON.stringify(c2.esc.nav?.[0])}.`);
const E = { off: 'Keep the entire model base inside the board.', building: 'Models cannot be placed on solid structures.', overlap: 'Model bases cannot overlap at the same elevation.' };
const errOk = (k) => (c2[k].status === E[k] || (c2[k].ghost || '').includes(E[k])) && /Reserve/.test(c2[k].roster1) && /1\/8/.test(c2[k].nav);
L.assess(2, (errOk('off') && errOk('building') && errOk('overlap') && /Select a unit/.test(c2.esc.hint) && c2.esc.ghost === null && /Reserve/.test(c2.esc.roster[1])) ? 'PASSED' : 'FAILED',
  `Invalid positions show their placement errors and deploy nothing. Off board at 37,12: ghost ${JSON.stringify(c2.off.ghost)}, and the click left the status "${c2.off.status}". On Building 08 at 26,10: ghost ${JSON.stringify(c2.building.ghost)}, status "${c2.building.status}". On the placed Alpha Leader at 10,22: ghost ${JSON.stringify(c2.overlap.ghost)}, status "${c2.overlap.status}". After each click the Trooper stayed "${c2.overlap.roster1}" and the tab stayed "${c2.overlap.nav}". Esc cancels: after focus left the panel (a click on the status line), Escape returned the hint to "${c2.esc.hint}", and hovering a free cell showed no ghost (${JSON.stringify(c2.esc.ghost)}).`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = { steps: [] };
r = await L.step('With nothing armed, click the placed Alpha Leader token on the board', 'Clicking a placed token selects that unit', async () => {
  await clickAt(10, 22);
  c3.select = await state();
});
L.observe(`After clicking the token: selected unit "${c3.select.selectedUnit}", roster ${JSON.stringify(c3.select.roster?.slice(0, 2))}, readiness "${c3.select.readiness}".`);
r = await L.step('Deploy the remaining seven units one by one to cells 12,22 14,22 16,22 10,25 12,25 14,25 16,25, reading the readiness summary after each', 'Readiness counts down to Ready', async () => {
  for (let i = 1; i < 8; i++) {
    await arm(i);
    const [x, y] = TARGETS[i];
    await clickAt(x, y);
    const s = await state();
    c3.steps.push({ unit: s.roster?.[i], nav: s.nav?.[0], readiness: s.readiness });
  }
  c3.final = await state();
});
L.observe(`Per placement: ${JSON.stringify(c3.steps)}. Final: nav ${JSON.stringify(c3.final.nav)}, readiness "${c3.final.readiness}", items ${JSON.stringify(c3.final.readinessItems)}.`);
const counts = [c1.placed.readiness, ...c3.steps.map(s => s.readiness)];
L.assess(3, (c3.select.selectedUnit === 'Alpha Leader' && /^\*Team Alpha/.test(c3.select.roster[0]) && c3.steps.every(s => /Placed/.test(s.unit)) && /8\/8/.test(c3.final.nav[0]) && /Ready$/.test(c3.final.readiness)) ? 'PASSED' : 'FAILED',
  `Clicking the placed Alpha Leader token selected it: the Selected unit panel showed "${c3.select.selectedUnit}" and its roster row was marked selected. The readiness list counted down as units deployed: ${JSON.stringify(counts)}. It ended "${c3.final.readiness}" with "${c3.final.nav[0]}", after each of the seven placements landed on its cell (${JSON.stringify(c3.steps.map(s => (s.unit || '').replace(/^.*?\/ /, '')))}).`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
