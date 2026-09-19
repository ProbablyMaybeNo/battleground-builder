// M14-01 - Battle panel entry and editor locks (S8 observation).
// Source (BattlePanel.tsx, App.tsx): teams pre-selected = library teams.slice(0, 2); roster
// errors (rosterSummary) disable Begin setup; toolbar Select/Build/Place, Undo/Redo, Grid/Snap
// and the Board/Structures/Objects rail buttons use disabled={battle}; <Inspector/> is not
// rendered while battle.active; "Save board" has no disabled condition.
// Preconditions built as recorded setup: history is not persisted, so grid visibility is toggled
// three times and undone once (grid ends visible, Undo and Redo both enabled), and Building 01 is
// selected so the inspector is visible before setup begins.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\d+ units') });
const teamState = () => bp().evaluate(a => ({ teams: [...a.querySelectorAll('.entity-list button[aria-pressed]')].map(b => (b.querySelector('span')?.childNodes[0]?.textContent ?? '').trim() + (b.getAttribute('aria-pressed') === 'true' ? ' [selected]' : '') + ' · ' + (b.querySelector('small')?.textContent ?? '')), issues: [...a.querySelectorAll('[aria-label="Roster issues"] p')].map(p => p.textContent.trim()), begin: (() => { const b = [...a.querySelectorAll('button')].find(x => x.textContent.trim() === 'Begin setup'); return b ? (b.disabled ? 'disabled' : 'enabled') : 'absent'; })(), hint: [...a.querySelectorAll('p.hint')].map(p => p.textContent.trim()).filter(t => /Resolve|Select at least|Choose or create/.test(t)), name: a.querySelector('textarea[aria-label="Battle name"]')?.value ?? null }));
const locks = () => P.evaluate(() => {
  const st = (el) => el ? (el.disabled ? 'disabled' : 'enabled') : 'absent';
  const byTitle = (t) => st(document.querySelector(`button[title="${t}"]`));
  const byLabel = (t) => st(document.querySelector(`button[aria-label="${t}"]`));
  return { brand: document.querySelector('header small')?.textContent ?? null, badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(), hint: document.querySelector('.mode-hint')?.textContent ?? null,
    select: byTitle('Select (V)'), build: byTitle('Build (B)'), place: byTitle('Place object (P)'), undo: byLabel('Undo'), redo: byLabel('Redo'), grid: byLabel('Toggle grid visibility'), snap: byLabel('Toggle grid snapping'),
    rail: Object.fromEntries([...document.querySelectorAll('.rail button')].map(b => [b.getAttribute('aria-label').replace(/^Toggle | panel$/g, ''), b.disabled ? 'disabled' : 'enabled'])),
    inspector: !!document.querySelector('.inspector'), saveBoard: st([...document.querySelectorAll('button.save-button')][0]), status: document.querySelector('.status-notice')?.textContent ?? null };
});
const storage = () => P.evaluate(() => ({ saved: localStorage.getItem('nexus.board.saved.v1'), draft: localStorage.getItem('nexus.board.draft.v1') }));
const hash = async (s) => s ? (await import('node:crypto')).createHash('sha256').update(s).digest('hex').slice(0, 12) : null;
// pre-flight (read-only)
await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
out.pre = await teamState();
const probes = { alpha: await h.probe(teamBtn('Team Alpha')), bravo: await h.probe(teamBtn('Team Bravo')), faction: await h.probe(teamBtn('Faction team')), qa: await h.probe(teamBtn('QA Squad Team')), name: await h.probe(bp().locator('textarea[aria-label="Battle name"]')), gridT: await h.probe(P.locator('button[aria-label="Toggle grid visibility"]')) };
if (Object.values(probes).some(p => p.count !== 1)) return { aborted: 'pre-flight', probes, pre: out.pre };
if (await P.evaluate(() => !!localStorage.getItem('nexus.battle.setup.v1'))) return { aborted: 'a battle setup already exists' };

L.startMission('M14-01');

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
let r = await L.step('Open the Battle panel and read the team list; select QA Squad Team (over its point limit), then deselect it', 'The first two teams start selected; a roster issue disables Begin setup until it is resolved', async () => {
  c1.initial = await teamState();
  await L.click(teamBtn('QA Squad Team')); await P.waitForTimeout(400);
  c1.withIssue = await teamState();
  await L.click(teamBtn('QA Squad Team')); await P.waitForTimeout(400);
  c1.resolved = await teamState();
});
L.observe(`Initial: ${JSON.stringify(c1.initial)}. With QA Squad Team selected: issues ${JSON.stringify(c1.withIssue.issues)}, Begin setup ${c1.withIssue.begin}, hint ${JSON.stringify(c1.withIssue.hint)}. After deselecting: issues ${JSON.stringify(c1.resolved.issues)}, Begin setup ${c1.resolved.begin}.`);

r = await L.step('Enter Battle name "QA Battle One", deselect Faction team and select Team Bravo', 'The name is kept and Team Alpha + Team Bravo are the selected teams', async () => {
  await setValue(bp().locator('textarea[aria-label="Battle name"]'), 'QA Battle One');
  await L.click(teamBtn('Faction team')); await P.waitForTimeout(300);
  await L.click(teamBtn('Team Bravo')); await P.waitForTimeout(300);
  c1.ready = await teamState();
});
L.observe(`Ready to begin: ${JSON.stringify(c1.ready)}.`);
const sel = (s) => s.teams.filter(t => t.includes('[selected]')).map(t => t.split(' [')[0]);
L.assess(1, (JSON.stringify(sel(c1.initial)) === '["Faction team","Team Alpha"]' && c1.initial.begin === 'enabled'
  && c1.withIssue.issues.includes('QA Squad Team: Roster exceeds point limit (154 > 100).') && c1.withIssue.begin === 'disabled' && c1.withIssue.hint.includes('Resolve the roster issues above to begin.')
  && c1.resolved.issues.length === 0 && c1.resolved.begin === 'enabled' && c1.ready.name === 'QA Battle One' && JSON.stringify(sel(c1.ready)) === '["Team Alpha","Team Bravo"]') ? 'PASSED' : 'FAILED',
  `The first two teams are pre-selected. The library's first two teams are Faction team and Team Alpha, and exactly those opened selected: ${JSON.stringify(c1.initial.teams)}. Roster issues block Begin setup. Selecting QA Squad Team, whose limit is 100, raised "${c1.withIssue.issues.join(' ')}", disabled Begin setup and showed "${c1.withIssue.hint.join(' ')}". Deselecting it cleared the issue and re-enabled the button. A battle name can be entered: "Battle name" kept "${c1.ready.name}". The setup teams were then changed to ${JSON.stringify(sel(c1.ready))}.`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
r = await L.step('Recorded setup: toggle grid visibility three times and undo once (grid stays visible; Undo and Redo both enabled), then select Building 01 in the Structures list so the inspector shows', 'Every control that setup should lock is enabled beforehand, and the inspector is visible', async () => {
  const g = P.locator('button[aria-label="Toggle grid visibility"]');
  for (let i = 0; i < 3; i++) { await L.click(g); await P.waitForTimeout(250); }
  await L.click(P.locator('button[aria-label="Undo"]')); await P.waitForTimeout(300);
  await h.ensurePanel('Structures panel'); await P.waitForTimeout(500);
  const onBoard = P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'On board' }).first();
  if (await onBoard.count() && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
  await L.click(P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: /^Building 01/ }).first()); await P.waitForTimeout(500);
  c2.gridVisible = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).grid.visible);
  c2.before = await locks();
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  c2.beforeBattlePanel = await locks();
});
L.observe(`Grid visible ${c2.gridVisible}. Before setup (Structures panel): ${JSON.stringify(c2.before)}. After reopening the Battle panel: inspector ${c2.beforeBattlePanel.inspector}, undo ${c2.beforeBattlePanel.undo}, redo ${c2.beforeBattlePanel.redo}.`);

c2.store0 = await storage();
r = await L.step('Press "Begin setup"', 'BATTLE SETUP shows; modes, undo/redo, Grid/Snap and the Board, Structures and Objects rail buttons disable, and the inspector hides', async () => {
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1500);
  c2.after = await locks();
  c2.view = await bp().evaluate(a => ({ nav: [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()), hint: a.querySelector('p.hint b')?.textContent ?? null, status: [...a.querySelectorAll('[role="status"]')].map(p => p.textContent.trim()) }));
});
L.observe(`After Begin setup: ${JSON.stringify(c2.after)}; battle view ${JSON.stringify(c2.view)}.`);
const A = c2.after, B = c2.beforeBattlePanel;
const lockedKeys = ['select', 'build', 'place', 'undo', 'redo', 'grid', 'snap'];
L.assess(2, (A.brand === 'BATTLE SETUP' && /BATTLE SETUP/.test(A.badge) && lockedKeys.every(k => B[k] === 'enabled' && A[k] === 'disabled')
  && ['Board', 'Structures', 'Objects'].every(k => B.rail[k] === 'enabled' && A.rail[k] === 'disabled') && ['Camera', 'Mechanics', 'Library', 'Battle'].every(k => A.rail[k] === 'enabled')
  && B.inspector === true && A.inspector === false) ? 'PASSED' : 'FAILED',
  `Begin setup shows BATTLE SETUP in the toolbar ("${A.brand}") and the mode badge ("${A.badge}"), with the hint "${A.hint}". Before, the controls read ${JSON.stringify(Object.fromEntries(lockedKeys.map(k => [k, B[k]])))}; after, ${JSON.stringify(Object.fromEntries(lockedKeys.map(k => [k, A[k]])))}. The rail went from ${JSON.stringify(B.rail)} to ${JSON.stringify(A.rail)}: Board, Structures and Objects are disabled, while Camera, Mechanics, Library, Battle and Field guide stay available. The inspector (visible for Building 01 beforehand: ${B.inspector}) is hidden (${A.inspector}). The setup view opened on ${JSON.stringify(c2.view.nav)} for "${c2.view.hint}".`);

// ---- check 3 (observation, S8) ------------------------------------------------------------
const c3 = {};
r = await L.step('Observation (S8): note whether "Save board" is enabled during setup, press it, and compare the named board save before and after', 'Record what Save board does during a battle setup', async () => {
  c3.enabled = (await locks()).saveBoard;
  await L.click(P.locator('button.save-button')); await P.waitForTimeout(900);
  c3.status = (await locks()).status;
});
c3.store1 = await storage();
c3.hashes = { savedBefore: await hash(c2.store0.saved), savedAfter: await hash(c3.store1.saved), draft: await hash(c3.store1.draft) };
c3.changed = c2.store0.saved !== c3.store1.saved; c3.equalsDraft = c3.store1.saved === c3.store1.draft;
c3.savedKeys = c3.store1.saved ? Object.keys(JSON.parse(c3.store1.saved)) : null;
c3.battleMessage = await P.evaluate(() => document.querySelector('aside[id^="workspace-panel-"]') ? [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint')].map(p => p.textContent.trim()).filter(Boolean).slice(-1)[0] : null);
L.observe(`Save board during setup: ${c3.enabled}. After pressing it the status line read "${c3.status}". Named save (nexus.board.saved.v1) ${c3.hashes.savedBefore} -> ${c3.hashes.savedAfter} (changed ${c3.changed}); equals the editor draft (${c3.hashes.draft}): ${c3.equalsDraft}; saved keys ${JSON.stringify(c3.savedKeys)}.`);
L.assess(3, 'PASSED', `Observation recorded (S8). "Save board" stays ${c3.enabled} during battle setup, while the editing controls above are locked. Pressing it wrote the editor's current board to the named browser save: nexus.board.saved.v1 went ${c3.hashes.savedBefore} -> ${c3.hashes.savedAfter} (changed: ${c3.changed}), and it now equals the editor draft byte for byte (${c3.equalsDraft}). The saved document's keys are ${JSON.stringify(c3.savedKeys)}, a board document with no units or battle state. After the press, the status line read "${c3.status}".`);

out.c1 = c1; out.c2 = { gridVisible: c2.gridVisible, before: c2.beforeBattlePanel, after: c2.after, view: c2.view }; out.c3 = { enabled: c3.enabled, status: c3.status, hashes: c3.hashes, changed: c3.changed, equalsDraft: c3.equalsDraft };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
