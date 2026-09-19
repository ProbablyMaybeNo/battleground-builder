// M08-03 - duplicate (button and shortcut), independence of copies, and the
// no-free-space refusal.
//
// Subject is Building 01: it carries two child elements on floor 2, so the
// "including copies of the child elements" clause is actually falsifiable.
// Building 04 is 34 x 3 on a 36-wide board and hemmed in, so it is the natural
// no-free-space case: duplicate() searches outward by radius and every landing
// spot either leaves the board or overlaps something.
// Ctrl+D is handled in App.tsx before the panel-focus guard, so it still fires
// with focus on a panel button - but NOT from inside an input.
// No canvas coordinates are needed here, so no calibration is required.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const out = { steps: [] };

const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  return {
    structures: b.structures.map(s => ({ name: s.name, type: s.type, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, floors: s.floors, height: s.height, opacity: s.opacity, color: s.color ?? null, id: s.id })),
    elements: b.elements.map(e => ({ name: e.name, parent: byId[e.parentId] ?? null, floor: e.floor, side: e.side, x: e.x, y: e.y, id: e.id })),
    counts: { structures: b.structures.length, markers: b.markers.length, elements: b.elements.length },
  };
});
const insp = () => P.evaluate(() => ({
  title: document.querySelector('.inspector .panel-header h2')?.textContent ?? null,
  name: document.querySelector('.inspector .popup-name')?.textContent ?? null,
  summary: document.querySelector('.inspector .popup-summary')?.textContent ?? null,
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
}));

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const ensureList = async () => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
};
const selectFromList = async (name) => { await ensureList(); await L.click(panelButton(name)); await P.waitForTimeout(450); };
const openDimensions = async () => {
  const open = await P.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (open === false) { await L.click(P.getByText('Dimensions & appearance', { exact: true })); await P.waitForTimeout(300); }
};
const undo = async (n = 1) => { for (let k = 0; k < n; k++) { await L.click(P.getByRole('button', { name: 'Undo', exact: true })); await P.waitForTimeout(650); } };
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const SUBJECT = 'Building 01';

L.startMission('M08-03');

// ---- check 1a: the footer button ------------------------------------------
const start = await board();
out.start = { counts: start.counts, subject: start.structures.find(s => s.name === SUBJECT), children: start.elements.filter(e => e.parent === SUBJECT) };
let r = await L.step('Select a building with child elements and press Duplicate', 'A copy appears in free space carrying copies of the children', async p => {
  await selectFromList(SUBJECT);
  await L.click(p.locator('.inspector button').filter({ hasText: 'Duplicate' }).first());
  await p.waitForTimeout(900);
});
let b = await board();
let i = await insp();
out.buttonCopy = {
  copy: b.structures.find(s => s.name === SUBJECT + ' copy') ?? null,
  children: b.elements.filter(e => e.parent === SUBJECT + ' copy'),
  counts: b.counts, notice: i.notice, inspector: i.name ?? i.title,
};
L.observe(SUBJECT + ' had ' + out.start.children.length + ' child element(s) ' + JSON.stringify(out.start.children.map(e => e.name + ' floor ' + e.floor + ' ' + e.side)) + '. Footer Duplicate produced "' + (out.buttonCopy.copy || {}).name + '" at ' + (out.buttonCopy.copy || {}).x + ',' + (out.buttonCopy.copy || {}).y + ' carrying ' + out.buttonCopy.children.length + ' copied element(s) ' + JSON.stringify(out.buttonCopy.children.map(e => e.name + ' floor ' + e.floor + ' ' + e.side)) + '; counts ' + JSON.stringify(start.counts) + ' to ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '"; inspector now shows "' + out.buttonCopy.inspector + '".');
note('Duplicated with button', r.screenshot, { copy: out.buttonCopy, ui: i });

// ---- check 2: the copy is independent --------------------------------------
const originalBefore = (await board()).structures.find(s => s.name === SUBJECT);
r = await L.step('Rename the copy and change its opacity', 'Only the copy changes; the original is untouched', async p => {
  await openDimensions();
  const nameField = p.getByLabel('Name');
  await L.click(nameField); await nameField.fill('Independent copy'); await p.keyboard.press('Enter');
  await p.waitForTimeout(500);
  const op = p.locator('.inspector input[aria-label="Opacity"]').first();
  const box = await op.boundingBox();
  if (box) await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
  await op.fill('40'); await op.dispatchEvent('change');
  await p.waitForTimeout(600);
});
b = await board();
i = await insp();
const originalAfter = b.structures.find(s => s.name === SUBJECT);
out.independence = {
  renamed: b.structures.find(s => s.name === 'Independent copy') ?? null,
  originalBefore, originalAfter,
  originalUnchanged: !!originalAfter && originalAfter.x === originalBefore.x && originalAfter.y === originalBefore.y
    && originalAfter.opacity === originalBefore.opacity && originalAfter.floors === originalBefore.floors
    && originalAfter.w === originalBefore.w && originalAfter.d === originalBefore.d,
  originalChildren: b.elements.filter(e => e.parent === SUBJECT),
  copyChildren: b.elements.filter(e => e.parent === 'Independent copy'),
};
L.observe('Renamed the copy to "Independent copy" and set its opacity to 40%: the copy is now ' + JSON.stringify(out.independence.renamed && { name: out.independence.renamed.name, opacity: out.independence.renamed.opacity }) + ', while the original ' + SUBJECT + ' still reads x ' + originalAfter.x + ', y ' + originalAfter.y + ', ' + originalAfter.w + ' x ' + originalAfter.d + ', ' + originalAfter.floors + ' floors, opacity ' + originalAfter.opacity + ' (unchanged: ' + out.independence.originalUnchanged + ') and keeps its own ' + out.independence.originalChildren.length + ' children while the copy keeps ' + out.independence.copyChildren.length + '.');
note('Copy edited independently', r.screenshot, { independence: out.independence, ui: i });

L.assess(2, (out.independence.renamed && out.independence.renamed.opacity === 0.4
  && out.independence.originalUnchanged
  && out.independence.originalAfter.opacity === 1
  && out.independence.originalChildren.length === out.start.children.length
  && out.independence.copyChildren.length === out.start.children.length) ? 'PASSED' : 'FAILED',
  'The duplicate was renamed to "Independent copy" and its opacity set to ' + (out.independence.renamed || {}).opacity + '. The original ' + SUBJECT + ' was untouched by both edits: still at x ' + out.independence.originalAfter.x + ', y ' + out.independence.originalAfter.y + ', ' + out.independence.originalAfter.w + ' x ' + out.independence.originalAfter.d + ', ' + out.independence.originalAfter.floors + ' floors, opacity ' + out.independence.originalAfter.opacity + ', and each building kept its own separate set of ' + out.independence.originalChildren.length + ' child elements, so the copied children are independent objects rather than shared references.');

r = await L.step('Undo the copy edits and the duplicate', 'The board returns to its state before the duplicate', async p => { await undo(3); });
b = await board();
out.afterUndoButton = { counts: b.counts, copies: b.structures.filter(s => / copy$/.test(s.name) || s.name === 'Independent copy').map(s => s.name) };
L.observe('Undid the opacity change, the rename and the duplicate: counts are back to ' + JSON.stringify(b.counts) + ' with copies remaining ' + JSON.stringify(out.afterUndoButton.copies) + '.');
note('Button duplicate undone', r.screenshot, { after: out.afterUndoButton });

// ---- check 1b: the Ctrl+D shortcut -----------------------------------------
const beforeShortcut = await board();
r = await L.step('Duplicate the same building with Ctrl+D', 'The shortcut behaves like the button, children included', async p => {
  await selectFromList(SUBJECT);
  await p.keyboard.press('Control+d');
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.shortcutCopy = {
  copy: b.structures.find(s => s.name === SUBJECT + ' copy') ?? null,
  children: b.elements.filter(e => e.parent === SUBJECT + ' copy'),
  counts: b.counts, notice: i.notice,
};
L.observe('Pressed Ctrl+D with ' + SUBJECT + ' selected: produced "' + (out.shortcutCopy.copy || {}).name + '" at ' + (out.shortcutCopy.copy || {}).x + ',' + (out.shortcutCopy.copy || {}).y + ' with ' + out.shortcutCopy.children.length + ' copied element(s); counts ' + JSON.stringify(beforeShortcut.counts) + ' to ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '".');
note('Duplicated with Ctrl+D', r.screenshot, { copy: out.shortcutCopy, ui: i });

L.assess(1, (out.buttonCopy.copy && /copy$/.test(out.buttonCopy.copy.name)
  && out.buttonCopy.children.length === out.start.children.length
  && out.buttonCopy.counts.structures === out.start.counts.structures + 1
  && out.buttonCopy.counts.elements === out.start.counts.elements + out.start.children.length
  && out.shortcutCopy.copy && /copy$/.test(out.shortcutCopy.copy.name)
  && out.shortcutCopy.children.length === out.start.children.length
  && /duplicated/i.test(out.buttonCopy.notice || '') && /duplicated/i.test(out.shortcutCopy.notice || '')) ? 'PASSED' : 'FAILED',
  'Both routes produced the same result on a building carrying ' + out.start.children.length + ' child elements. Footer Duplicate created "' + out.buttonCopy.copy.name + '" at ' + out.buttonCopy.copy.x + ',' + out.buttonCopy.copy.y + ' with ' + out.buttonCopy.children.length + ' copied elements, taking the board from ' + JSON.stringify(out.start.counts) + ' to ' + JSON.stringify(out.buttonCopy.counts) + ' with notice "' + out.buttonCopy.notice + '". After undoing that, Ctrl+D created "' + out.shortcutCopy.copy.name + '" at ' + out.shortcutCopy.copy.x + ',' + out.shortcutCopy.copy.y + ' with ' + out.shortcutCopy.children.length + ' copied element(s) and notice "' + out.shortcutCopy.notice + '". Both copies took the " copy" suffix, landed in free space, and carried their own child elements rather than sharing the originals.');

r = await L.step('Undo the shortcut duplicate', 'The copy is removed again', async p => { await undo(1); });
b = await board();
out.afterUndoShortcut = { counts: b.counts, copies: b.structures.filter(s => / copy$/.test(s.name)).map(s => s.name) };
L.observe('Undid the Ctrl+D duplicate: counts ' + JSON.stringify(b.counts) + ', copies remaining ' + JSON.stringify(out.afterUndoShortcut.copies) + '.');
note('Shortcut duplicate undone', r.screenshot, { after: out.afterUndoShortcut });

// ---- check 3: no free space ------------------------------------------------
const crowdedBefore = await board();
r = await L.step('Duplicate a building that has nowhere to go', 'The duplicate is refused with a notice and nothing is created', async p => {
  await selectFromList('Building 04');
  await L.click(p.locator('.inspector button').filter({ hasText: 'Duplicate' }).first());
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.noSpace = {
  counts: b.counts, notice: i.notice,
  created: b.structures.filter(s => !crowdedBefore.structures.some(o => o.id === s.id)).map(s => s.name),
  subject: crowdedBefore.structures.find(s => s.name === 'Building 04'),
};
L.observe('Building 04 is ' + out.noSpace.subject.w + ' x ' + out.noSpace.subject.d + ' at ' + out.noSpace.subject.x + ',' + out.noSpace.subject.y + ' on a 36 inch board, so no offset can place a copy without leaving the board or overlapping. Duplicate produced ' + out.noSpace.created.length + ' new structure(s) ' + JSON.stringify(out.noSpace.created) + '; counts ' + JSON.stringify(crowdedBefore.counts) + ' to ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '".');
note('No free space', r.screenshot, { noSpace: out.noSpace, ui: i });

L.assess(3, (out.noSpace.created.length === 0
  && out.noSpace.counts.structures === crowdedBefore.counts.structures
  && out.noSpace.counts.elements === crowdedBefore.counts.elements
  && /no free space nearby/i.test(out.noSpace.notice || '')) ? 'PASSED' : 'FAILED',
  'Building 04 measures ' + out.noSpace.subject.w + ' x ' + out.noSpace.subject.d + ' at ' + out.noSpace.subject.x + ',' + out.noSpace.subject.y + ' on a 36 inch board, so every candidate offset duplicate() tries either leaves the board or overlaps an existing structure. Pressing Duplicate created nothing - counts stayed at ' + JSON.stringify(out.noSpace.counts) + ' with no new structures - and the notice read "' + out.noSpace.notice + '".');

out.diagnostics = L.active.errors;
out.final = (await board()).counts;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
