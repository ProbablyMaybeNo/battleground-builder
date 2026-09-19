// M13-01 - Mechanics lab entry points: board check, empty state + dialog views, Resume draft.
// Source (MechanicsPanel.tsx): "Check current board" posts validate-board to the Python bridge and
// shows "Board connected: N structures, N elements, N board objects."; the empty state renders only
// when no mechanics are saved. Four reference mechanics are saved and there is no delete control, so
// the empty state is observed on http://localhost:5231 - the same preview build on a separate origin,
// whose IndexedDB holds no mechanics (it was pre-visited once, read-only, to confirm it loads).
// Closing the dialog sets draftAvailable, and "Resume draft" reopens the in-memory draft.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const boardCounts = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length }; });
const fields = () => mdlg().evaluate(d => ({ name: d.querySelector('textarea[aria-label="Mechanic name"]')?.value, sides: d.querySelector('input[aria-label="Die sides"]')?.value, count: d.querySelector('input[aria-label="Dice count"]')?.value }));
const visibleControls = () => mdlg().evaluate(d => [...d.querySelectorAll('input,select,textarea,button')].filter(e => e.getClientRects().length > 0 && !e.closest('[hidden]') && !e.closest('nav') && !e.closest('header') && !e.closest('.authoring-actions')).map(e => e.getAttribute('aria-label') || e.textContent.trim()).filter(Boolean).slice(0, 14));
out.board = await boardCounts();
out.mech0 = (await mechanics()).map(m => m.name);
await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);
if ((await mechState()).library?.resume) return { aborted: 'Resume draft already visible before the mission' };

L.startMission('M13-01');

// ---- check 1 -----------------------------------------------------------------------
let r = await L.step('Open BOARD CHECK UTILITIES and press "Check current board"', 'A status line reports the board\'s structure, element and board-object counts', async () => {
  const det = mechPanel().locator('details.mechanics-utilities');
  if (!(await det.evaluate(e => e.open))) { await L.click(det.locator('summary')); await P.waitForTimeout(300); }
  await L.click(mechPanel().locator('button', { hasText: /^Check current board$/ })); await P.waitForTimeout(2500);
});
out.s1 = await mechState();
const expected = `Board connected: ${out.board.structures} structures, ${out.board.elements} elements, ${out.board.markers} board objects.`;
L.observe(`Status after the check: ${JSON.stringify(out.s1.library?.status)}; alerts ${JSON.stringify(out.s1.library?.alert)}. The stored board holds ${JSON.stringify(out.board)}.`);
L.assess(1, (out.s1.library?.status || []).includes(expected) ? 'PASSED' : 'FAILED',
  `"Check current board" returned ${JSON.stringify(out.s1.library?.status)}, which matches the stored board draft exactly: ${out.board.structures} structures, ${out.board.elements} elements and ${out.board.markers} markers ("board objects"). The counts come from the Python bridge's validate-board endpoint, not from the UI.`);

// ---- check 2 (dialog views) + check 3 ---------------------------------------------------
r = await L.step('Press "+ New mechanic" and visit the Definition, Advanced and Test views', 'A New mechanic dialog opens with three views, each showing its own controls', async () => {
  await L.click(mechPanel().locator('button', { hasText: /New mechanic/ })); await P.waitForTimeout(900);
  out.opened = await mechState();
  out.views = {};
  for (const v of ['Advanced', 'Test', 'Definition']) { await L.click(mview(v)); await P.waitForTimeout(400); out.views[v] = { nav: (await mechState()).dialog?.views, controls: await visibleControls() }; }
});
L.observe(`Dialog "${out.opened.dialog?.title}" with views ${JSON.stringify(out.opened.dialog?.views)}. Advanced shows ${JSON.stringify(out.views.Advanced.controls)}; Test shows ${JSON.stringify(out.views.Test.controls)}; Definition shows ${JSON.stringify(out.views.Definition.controls)}.`);

r = await L.step('In Definition set name "QA draft check", Die sides 8 and Dice count 2, then close the dialog with the header X', 'The dialog closes and the library offers "Resume draft"', async () => {
  await setValue(mdlg().locator('textarea[aria-label="Mechanic name"]'), 'QA draft check');
  await setValue(mdlg().locator('input[aria-label="Die sides"]'), 8);
  await setValue(mdlg().locator('input[aria-label="Dice count"]'), 2);
  out.typed = await fields();
  await L.click(mdlg().locator('button[aria-label="Close New mechanic"]')); await P.waitForTimeout(700);
});
out.s3 = await mechState();
out.mechAfterClose = (await mechanics()).map(m => m.name);
L.observe(`Typed ${JSON.stringify(out.typed)}. After closing: dialog ${JSON.stringify(out.s3.dialog)}, Resume draft offered ${out.s3.library?.resume}, saved mechanics ${JSON.stringify(out.mechAfterClose)} (the draft was not saved).`);

r = await L.step('Press "Resume draft"', 'The dialog reopens with the unsaved name, die sides and dice count restored', async () => {
  await L.click(mechPanel().locator('button', { hasText: /^Resume draft$/ })); await P.waitForTimeout(900);
  out.resumed = { state: await mechState(), fields: await fields() };
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(600);
});
L.observe(`Resume draft opened "${out.resumed.state.dialog?.title}" on view ${JSON.stringify(out.resumed.state.dialog?.views)} with ${JSON.stringify(out.resumed.fields)}. Closed again; Resume draft still offered: ${(await mechState()).library?.resume}.`);

L.assess(3, (out.s3.dialog === null && out.s3.library?.resume === true && JSON.stringify(out.mechAfterClose) === JSON.stringify(out.mech0)
  && out.resumed.fields.name === 'QA draft check' && out.resumed.fields.sides === '8' && out.resumed.fields.count === '2') ? 'PASSED' : 'FAILED',
  `Closing the dialog with unsaved work offers "Resume draft", which restores it. After typing ${JSON.stringify(out.typed)} and closing with the header X, the library showed "Resume draft" (${out.s3.library?.resume}) and nothing had been saved (${JSON.stringify(out.mechAfterClose)}). Pressing it reopened the dialog with ${JSON.stringify(out.resumed.fields)}. Observations, not failures: the resumed dialog is titled "${out.resumed.state.dialog?.title}" rather than "New mechanic"; "Resume draft" is also offered after closing an untouched New mechanic dialog (seen in pre-flight), because opening New sets the draft flag; and the draft is held in memory only, so it is gone after the panel unmounts (also seen in pre-flight).`);

// ---- check 2 (empty state on a fresh origin) --------------------------------------------
r = await L.step('Fault-free fresh origin: open http://localhost:5231 (same preview build, separate empty storage) and open the Mechanics panel', 'With no saved mechanics the panel shows the explanatory empty state', async () => {
  await P.goto('http://localhost:5231/'); await P.waitForTimeout(2500);
  await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(1000);
  out.empty = await mechState();
  out.emptyMech = (await mechanics()).length;
});
L.observe(`On localhost:5231 the Mechanics library listed ${out.empty.library?.entries.length} mechanics (IndexedDB holds ${out.emptyMech}) and showed the empty state ${JSON.stringify(out.empty.library?.empty)}.`);

r = await L.step('Return to http://127.0.0.1:5231 (the campaign origin)', 'The carried-forward board and saved mechanics are unchanged', async () => {
  await P.goto('http://127.0.0.1:5231/'); await P.waitForTimeout(2500);
});
out.back = { board: await boardCounts(), mech: (await mechanics()).map(m => m.name), url: P.url() };
L.observe(`Back on ${out.back.url}: board ${JSON.stringify(out.back.board)}, saved mechanics ${JSON.stringify(out.back.mech)}.`);

const v = out.views;
L.assess(2, (out.empty.library?.entries.length === 0 && out.emptyMech === 0 && /No mechanics yet\. Create a check, test it, then use it in battle rules\./.test(out.empty.library?.empty || '') && /Example: 2d6 \+ Strength ≥ 8/.test(out.empty.library?.empty || '')
  && out.opened.dialog?.title === 'New mechanic' && JSON.stringify(out.opened.dialog?.views) === '["Definition*","Advanced","Test"]'
  && v.Advanced.controls.includes('Advanced mechanics enabled') && v.Test.controls.includes('Random seed') && v.Definition.controls.includes('Mechanic name')
  && JSON.stringify(out.back.board) === JSON.stringify(out.board) && JSON.stringify(out.back.mech) === JSON.stringify(out.mech0)) ? 'PASSED' : 'FAILED',
  `The empty state explains mechanics. There is no delete control and four reference mechanics are saved, so the empty state was observed on http://localhost:5231: the same preview build on a separate origin, whose IndexedDB held ${out.emptyMech} mechanics. It read ${JSON.stringify(out.empty.library?.empty)}. "+ New mechanic" opens a dialog titled "${out.opened.dialog?.title}" with the views ${JSON.stringify(out.opened.dialog?.views)}, and each view shows its own controls: Definition ${JSON.stringify(v.Definition.controls.slice(0, 6))}, Advanced ${JSON.stringify(v.Advanced.controls)}, and Test ${JSON.stringify(v.Test.controls)}. Returning to 127.0.0.1:5231 found the board ${JSON.stringify(out.back.board)} and the mechanics ${JSON.stringify(out.back.mech)} unchanged.`);

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
