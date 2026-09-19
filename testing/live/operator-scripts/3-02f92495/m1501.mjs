// M15-01 - Live battle locks, leaving and resuming.
// Source: combat.start -> open() backs up the editor board (nexus.battle.editor-backup.v1) and
// loads the battle board; App keydown in battle only cancels placement on Escape and
// preventDefaults Ctrl+S/Z/Y/X/C/V/A/D; returnToBoardEditor -> combat.leave() pauses, restores the
// backup and sets "Battle paused. Original editor board restored." (read in the reopened panel's
// SAVED BATTLE READY section); combat.resume() reopens the same runtime.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const locks = () => P.evaluate(() => { const st = (el) => el ? (el.disabled ? 'disabled' : 'enabled') : 'absent'; return { select: st(document.querySelector('button[title="Select (V)"]')), build: st(document.querySelector('button[title="Build (B)"]')), place: st(document.querySelector('button[title="Place object (P)"]')), undo: st(document.querySelector('button[aria-label="Undo"]')), redo: st(document.querySelector('button[aria-label="Redo"]')), grid: st(document.querySelector('button[aria-label="Toggle grid visibility"]')), snap: st(document.querySelector('button[aria-label="Toggle grid snapping"]')), rail: Object.fromEntries([...document.querySelectorAll('.rail button')].map(b => [b.getAttribute('aria-label').replace(/^Toggle | panel$/g, ''), b.disabled ? 'disabled' : 'enabled'])), inspector: !!document.querySelector('.inspector') }; });
const leaveBtn = () => P.locator('button', { hasText: /^Back to board editor$/ }).first();
const pre = await bstate();
if (pre.brand !== 'BATTLE SETUP') return { aborted: 'expected BATTLE SETUP', pre };

L.startMission('M15-01');

// ---- recorded setup: fresh live battle -----------------------------------------------------
let r = await L.step('Recorded setup: close and reopen the Battle panel (fresh rules), open Rules & play, set Armor stat Armor, Ranged range 24, Attack mechanic "Summed roll-over", Seed 7, keep Whole team, then Start battle', 'A fresh whole-team live battle starts', async () => {
  await h.ensurePanelClosed('Battle panel'); await P.waitForTimeout(500);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  out.turnDefault = await cs().locator('select[aria-label="Turn structure"]').evaluate(s => s.selectedOptions[0].textContent);
  await cs().locator('select[aria-label="Armor stat"]').selectOption({ label: 'Armor' }); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Ranged range"]'), 24);
  const d = cs().locator('details').filter({ has: P.locator('summary', { hasText: /^Checks and objective$/ }) });
  if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); }
  await cs().locator('select[aria-label="Attack mechanic"]').selectOption({ label: 'Summed roll-over' }); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  out.preBoard = await boardHash();
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  out.started = await bstate();
});
L.observe(`Turn structure default "${out.turnDefault}". Board before start ${out.preBoard}. Started: ${JSON.stringify({ brand: out.started.brand, badge: out.started.badge, header: out.started.header, liveStatus: out.started.liveStatus, messages: out.started.messages, latest: out.started.latest?.summary })}.`);

// ---- check 1 -------------------------------------------------------------------------
const c1 = {};
r = await L.step('Check the locks, then click the status line and press Escape, Ctrl+Z, Ctrl+Shift+Z, Ctrl+A, Ctrl+D, Ctrl+X, Ctrl+V, Delete, V, B and P', 'LIVE BATTLE stays, editing controls stay locked and no key edits the board', async () => {
  c1.locks = await locks(); c1.hash0 = await boardHash(); c1.before = await bstate();
  await L.click(P.locator('.status-notice')); await P.waitForTimeout(200);
  c1.keys = ['Escape', 'Control+z', 'Control+Shift+z', 'Control+a', 'Control+d', 'Control+x', 'Control+v', 'Delete', 'v', 'b', 'p'];
  for (const k of c1.keys) { await P.keyboard.press(k); await P.waitForTimeout(150); }
  await P.waitForTimeout(500);
  c1.hash1 = await boardHash(); c1.after = await bstate(); c1.locksAfter = await locks();
  c1.selection = await P.evaluate(() => window.getSelection()?.toString().length ?? 0);
});
L.observe(`Locks ${JSON.stringify(c1.locks)}. Board ${c1.hash0} -> ${c1.hash1} after ${JSON.stringify(c1.keys)}; brand "${c1.after.brand}", badge "${c1.after.badge}", panel "${c1.after.panel}", header "${c1.after.header}", text selection length ${c1.selection}; locks after ${JSON.stringify(c1.locksAfter)}.`);
const lockedOk = (l) => ['select', 'build', 'place', 'undo', 'redo', 'grid', 'snap'].every(k => l[k] === 'disabled') && ['Board', 'Structures', 'Objects'].every(k => l.rail[k] === 'disabled') && !l.inspector;
L.assess(1, (out.started.brand === 'LIVE BATTLE' && /LIVE BATTLE/.test(out.started.badge) && lockedOk(c1.locks) && lockedOk(c1.locksAfter) && c1.hash0 === c1.hash1 && c1.after.brand === 'LIVE BATTLE' && c1.after.header === c1.before.header) ? 'PASSED' : 'FAILED',
  `The badge and toolbar read "${out.started.badge}" / "${out.started.brand}". The editing controls stay locked: ${JSON.stringify(c1.locks)}. With focus outside the panel, Escape, Ctrl+Z, Ctrl+Shift+Z, Ctrl+A, Ctrl+D, Ctrl+X, Ctrl+V, Delete and the V/B/P mode keys left the board draft byte-identical (${c1.hash0} -> ${c1.hash1}). The app stayed in "${c1.after.brand}" on "${c1.after.header}", and the controls stayed locked.`);

// ---- one action so the state is non-trivial ---------------------------------------------------
const act = {};
r = await L.step('Take one action for the active team: a ranged attack across the short gap near 12,25 (Team Alpha: Alpha Leader #1 on Bravo Trooper #6; Team Bravo: the reverse)', 'The attack resolves and appears as the Latest event', async () => {
  act.team = (await bstate()).liveStatus?.[0];
  if (/Alpha/.test(act.team)) { await selectActive('^Alpha Leader #1 '); act.targetSet = await selectTarget('^Bravo Trooper #6 '); }
  else { await selectActive('^Bravo Trooper #6 '); act.targetSet = await selectTarget('^Alpha Leader #1 '); }
  act.before = await bstate();
  await L.click(cbtn('Ranged attack')); await actWait();
  act.after = await bstate();
});
L.observe(`Active team "${act.team}". Before: ${act.before.unitHint}; target ${act.before.target?.label}. After: latest ${JSON.stringify(act.after.latest)}, unit ${act.after.unitHint}, messages ${JSON.stringify(act.after.messages)}.`);

// ---- check 2 (in-panel exit) + check 3 ----------------------------------------------------------
const c2 = {}, c3 = {};
c2.snapshot = act.after;
r = await L.step('Press "Back to board editor", compare the editor board with the pre-battle board, reopen the Battle panel and read the saved-battle section, then press "Resume battle"', 'The original board returns with the pause message; SAVED BATTLE READY resumes the same round and state', async () => {
  await L.click(leaveBtn()); await P.waitForTimeout(1000);
  c2.leftA = await bstate(); c2.hashA = await boardHash(); c2.backup = await P.evaluate(() => !!localStorage.getItem('nexus.battle.editor-backup.v1'));
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  c3.panelA = await bstate();
  await L.click(bp().locator('section[aria-label="Resume battle"] button', { hasText: /Resume battle/ })); await P.waitForTimeout(1200);
  c3.resumedA = await bstate();
});
L.observe(`After Back to board editor: brand "${c2.leftA.brand}", board ${c2.hashA} (pre-battle ${out.preBoard}), backup key left ${c2.backup}, status bar "${c2.leftA.status}". Reopened panel: ${JSON.stringify(c3.panelA.resumeSection)}. Resumed: brand "${c3.resumedA.brand}", header "${c3.resumedA.header}", team/status ${JSON.stringify(c3.resumedA.liveStatus)}, latest "${c3.resumedA.latest?.summary}", unit "${c3.resumedA.unitHint}", messages ${JSON.stringify(c3.resumedA.messages)}.`);

r = await L.step('Close the Battle panel, press the floating "Return to board editing", reopen the Battle panel, then Resume battle again', 'The floating exit also restores the board with the pause message and the battle resumes unchanged', async () => {
  await h.ensurePanelClosed('Battle panel'); await P.waitForTimeout(600);
  c2.floatingShown = (await bstate()).floating;
  await L.click(P.locator('button.board-exit-floating')); await P.waitForTimeout(1000);
  c2.leftB = await bstate(); c2.hashB = await boardHash();
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  c3.panelB = await bstate();
  await L.click(bp().locator('section[aria-label="Resume battle"] button', { hasText: /Resume battle/ })); await P.waitForTimeout(1200);
  c3.resumedB = await bstate();
});
L.observe(`Floating button shown with the panel closed: ${c2.floatingShown}. After it: brand "${c2.leftB.brand}", board ${c2.hashB}. Reopened panel: ${JSON.stringify(c3.panelB.resumeSection)}. Resumed: brand "${c3.resumedB.brand}", header "${c3.resumedB.header}", latest "${c3.resumedB.latest?.summary}", unit "${c3.resumedB.unitHint}".`);
const PAUSE = 'Battle paused. Original editor board restored.';
L.assess(2, (c2.leftA.brand === 'BOARD EDITOR' && c2.hashA === out.preBoard && (c3.panelA.resumeSection?.messages || []).includes(PAUSE) && c2.floatingShown && c2.leftB.brand === 'BOARD EDITOR' && c2.hashB === out.preBoard && (c3.panelB.resumeSection?.messages || []).includes(PAUSE)) ? 'PASSED' : 'FAILED',
  `"Back to board editor" returned to "${c2.leftA.brand}" with the editor board byte-identical to the pre-battle board (${c2.hashA} = ${out.preBoard}). The reopened Battle panel read ${JSON.stringify(c3.panelA.resumeSection?.messages)}. With the Battle panel closed, the floating "Return to board editing" button appeared (${c2.floatingShown}). Pressing it also restored the board (${c2.hashB}), and the panel then showed ${JSON.stringify(c3.panelB.resumeSection?.messages)}. Observation, related to D4: the message appears only inside the reopened Battle panel. The panel closes on exit, and the status bar showed "${c2.leftA.status}".`);
const same = (x) => x.header === c2.snapshot.header && x.latest?.summary === c2.snapshot.latest?.summary && JSON.stringify(x.liveStatus?.[0]) === JSON.stringify(c2.snapshot.liveStatus?.[0]);
L.assess(3, (c3.panelA.resumeSection?.label === 'SAVED BATTLE READY' && /^Round \d+ \/ paused \/ seed 7$/.test(c3.panelA.resumeSection?.hint || '') && c3.resumedA.brand === 'LIVE BATTLE' && same(c3.resumedA) && c3.resumedB.brand === 'LIVE BATTLE' && same(c3.resumedB)) ? 'PASSED' : 'FAILED',
  `After leaving, the Battle panel shows "${c3.panelA.resumeSection?.label}" with "${c3.panelA.resumeSection?.hint}". "Resume battle" returned to "${c3.resumedA.brand}" on "${c3.resumedA.header}", with the same active team (${JSON.stringify(c3.resumedA.liveStatus)}), the same Latest event ("${c3.resumedA.latest?.summary}") and the same unit readout ("${c3.resumedA.unitHint}"). This matches the state before leaving: "${c2.snapshot.header}", "${c2.snapshot.latest?.summary}", "${c2.snapshot.unitHint}". The second leave and resume, via the floating button, returned to the same state again ("${c3.resumedB.header}", "${c3.resumedB.latest?.summary}").`);

out.c1 = { locks: c1.locks, hash: [c1.hash0, c1.hash1], after: [c1.after.brand, c1.after.header] }; out.act = { team: act.team, target: act.targetSet, latest: act.after.latest, unit: act.after.unitHint, messages: act.after.messages };
out.c2 = { leftA: [c2.leftA.brand, c2.hashA, c2.leftA.status, c2.backup], leftB: [c2.leftB.brand, c2.hashB], floating: c2.floatingShown, pre: out.preBoard }; out.c3 = { panelA: c3.panelA.resumeSection, resumedA: [c3.resumedA.brand, c3.resumedA.header, c3.resumedA.liveStatus, c3.resumedA.latest?.summary, c3.resumedA.unitHint], panelB: c3.panelB.resumeSection, resumedB: [c3.resumedB.brand, c3.resumedB.header, c3.resumedB.latest?.summary] };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
