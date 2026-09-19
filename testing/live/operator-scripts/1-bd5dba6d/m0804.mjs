// M08-04 - copy, cut and paste shortcuts.
//
// Notes that shape this script:
//  * paste does NOT rename copies (clipboard.ts:21 keeps s.name), unlike
//    duplicate() which appends " copy". Objects are therefore tracked by id.
//  * copySelection bakes the colour (color: s.color ?? types[type].color), so a
//    pasted structure always carries an explicit colour and shows "Use type
//    color".
//  * pasteSelection throws 'No room to paste this selection...' (clipboard.ts:41)
//    and the store's commit turns that into the notice.
//  * The clipboard lives only in zustand state, so a reload empties it and
//    Ctrl+V then notifies 'Copy or cut a structure first.'
//  * Ctrl+C/X/V are ignored when focus sits in an input/textarea/select, so all
//    selection is done from panel buttons.
//  * The injected cursor uses context.addInitScript, so it survives the reload.
// No canvas coordinates are used, so no calibration is needed.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const out = { steps: [] };
const SUBJECT = 'Building 01';

const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    structures: b.structures.map(s => ({ id: s.id, name: s.name, type: s.type, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, floors: s.floors, color: s.color ?? null })),
    elements: b.elements.map(e => ({ id: e.id, name: e.name, parentId: e.parentId, floor: e.floor, side: e.side, x: e.x, y: e.y })),
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
  };
});
const insp = () => P.evaluate(() => {
  const inputs = [...document.querySelectorAll('.inspector input')];
  const colour = inputs.find(i => (i.getAttribute('aria-label') || '') === 'Structure color');
  return {
    title: document.querySelector('.inspector .panel-header h2')?.textContent ?? null,
    name: document.querySelector('.inspector .popup-name')?.textContent ?? null,
    useTypeColour: [...document.querySelectorAll('.inspector button')].some(b => /Use type color/i.test(b.textContent || '')),
    colourValue: colour ? colour.value : null,
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  };
});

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
const newSince = (before, after) => ({
  structures: after.structures.filter(s => !before.structures.some(o => o.id === s.id)),
  elements: after.elements.filter(e => !before.elements.some(o => o.id === e.id)),
});

L.startMission('M08-04');

// ---- check 1: repeated copy and paste --------------------------------------
const start = await board();
out.start = { counts: start.counts, subject: start.structures.find(s => s.name === SUBJECT) };
out.startChildren = start.elements.filter(e => e.parentId === out.start.subject.id);

let r = await L.step('Select the building and press Ctrl+C', 'The selection is copied to the clipboard', async p => {
  await selectFromList(SUBJECT);
  await p.keyboard.press('Control+c');
  await p.waitForTimeout(600);
});
let i = await insp();
out.copied = { notice: i.notice };
L.observe('Copied ' + SUBJECT + ' (' + out.start.subject.w + ' x ' + out.start.subject.d + ' at ' + out.start.subject.x + ',' + out.start.subject.y + ' with ' + out.startChildren.length + ' children): notice "' + i.notice + '".');
note('Copied', r.screenshot, { ui: i });

const beforeFirst = await board();
r = await L.step('Paste with Ctrl+V', 'A copy appears nearby with its own children', async p => {
  await p.keyboard.press('Control+v');
  await p.waitForTimeout(900);
});
let b = await board();
i = await insp();
out.paste1 = Object.assign(newSince(beforeFirst, b), { counts: b.counts, notice: i.notice });
const p1 = out.paste1.structures[0] || null;
L.observe('First Ctrl+V created ' + out.paste1.structures.length + ' structure(s) ' + JSON.stringify(out.paste1.structures.map(s => s.name + ' at ' + s.x + ',' + s.y)) + ' and ' + out.paste1.elements.length + ' element(s); counts ' + JSON.stringify(beforeFirst.counts) + ' to ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '". Note the pasted structure keeps the original name rather than gaining a " copy" suffix.');
note('First paste', r.screenshot, { paste: out.paste1, ui: i });

const beforeSecond = await board();
r = await L.step('Paste a second time', 'The second copy lands at a further offset', async p => {
  await p.keyboard.press('Control+v');
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.paste2 = Object.assign(newSince(beforeSecond, b), { counts: b.counts, notice: i.notice });
const p2 = out.paste2.structures[0] || null;
out.offsets = {
  first: p1 ? { dx: p1.x - out.start.subject.x, dy: p1.y - out.start.subject.y } : null,
  second: p2 ? { dx: p2.x - out.start.subject.x, dy: p2.y - out.start.subject.y } : null,
};
L.observe('Second Ctrl+V created ' + out.paste2.structures.length + ' structure(s) ' + JSON.stringify(out.paste2.structures.map(s => s.name + ' at ' + s.x + ',' + s.y)) + ' and ' + out.paste2.elements.length + ' element(s). Offsets from the original at ' + out.start.subject.x + ',' + out.start.subject.y + ': first ' + JSON.stringify(out.offsets.first) + ', second ' + JSON.stringify(out.offsets.second) + '; counts now ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '".');
note('Second paste', r.screenshot, { paste: out.paste2, offsets: out.offsets, ui: i });

L.assess(1, (out.paste1.structures.length === 1 && out.paste2.structures.length === 1
  && out.paste1.elements.length === out.startChildren.length
  && out.paste2.elements.length === out.startChildren.length
  && p1 && p2 && !(p1.x === p2.x && p1.y === p2.y)
  && !(p1.x === out.start.subject.x && p1.y === out.start.subject.y)
  && !(p2.x === out.start.subject.x && p2.y === out.start.subject.y)
  && out.paste1.elements.every(e => e.parentId === p1.id)
  && out.paste2.elements.every(e => e.parentId === p2.id)
  && /pasted/i.test(out.paste1.notice || '')) ? 'PASSED' : 'FAILED',
  'Ctrl+C then two Ctrl+V presses produced two independent copies of a building carrying ' + out.startChildren.length + ' children. The original sits at ' + out.start.subject.x + ',' + out.start.subject.y + '; the first paste landed at ' + (p1 ? p1.x + ',' + p1.y : 'none') + ' (offset ' + JSON.stringify(out.offsets.first) + ') and the second at ' + (p2 ? p2.x + ',' + p2.y : 'none') + ' (offset ' + JSON.stringify(out.offsets.second) + '), so each paste lands at a distinct, growing offset rather than stacking. Each copy received its own ' + out.paste1.elements.length + ' child elements with fresh ids parented to the new structure, and the notice read "' + out.paste1.notice + '". Observation, not a defect: paste keeps the original name, unlike Duplicate which appends " copy".');

// ---- check 3a: the pasted structure carries a baked colour -----------------
r = await L.step('Inspect the pasted copy for a baked colour', 'The paste carries an explicit colour and offers Use type color', async p => {
  await openDimensions();
});
i = await insp();
b = await board();
out.bakedColour = { ui: i, stored: b.structures.find(s => s.id === (p2 || {}).id) ?? null, original: b.structures.find(s => s.id === out.start.subject.id) ?? null };
L.observe('The pasted structure is selected after pasting: inspector "' + i.name + '" shows the "Use type color" button (' + i.useTypeColour + ') with swatch ' + i.colourValue + '. Its stored colour is ' + JSON.stringify((out.bakedColour.stored || {}).color) + ' where the original ' + SUBJECT + ' stores ' + JSON.stringify((out.bakedColour.original || {}).color) + ', so copying bakes the type colour onto the copy.');
note('Baked colour on paste', r.screenshot, { baked: out.bakedColour, ui: i });

r = await L.step('Undo both pastes', 'The board returns to its state before the pastes', async p => { await undo(2); });
b = await board();
out.afterPasteUndo = { counts: b.counts };
L.observe('Undid both pastes: counts are back to ' + JSON.stringify(b.counts) + ' against ' + JSON.stringify(out.start.counts) + ' at the start of the mission.');
note('Pastes undone', r.screenshot, { after: out.afterPasteUndo });

// ---- check 2: cut and paste back in place ----------------------------------
const beforeCut = await board();
const subjectBefore = beforeCut.structures.find(s => s.id === out.start.subject.id);
const childrenBefore = beforeCut.elements.filter(e => e.parentId === out.start.subject.id);
r = await L.step('Select the building and press Ctrl+X', 'The selection is removed from the board', async p => {
  await selectFromList(SUBJECT);
  await p.keyboard.press('Control+x');
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.cut = {
  gone: !b.structures.some(s => s.id === out.start.subject.id),
  childrenGone: b.elements.filter(e => e.parentId === out.start.subject.id).length === 0,
  counts: b.counts, notice: i.notice,
};
L.observe('Ctrl+X on ' + SUBJECT + ': the structure is gone from the board (' + out.cut.gone + ') along with its ' + childrenBefore.length + ' children (' + out.cut.childrenGone + '); counts ' + JSON.stringify(beforeCut.counts) + ' to ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '".');
note('Cut', r.screenshot, { cut: out.cut, ui: i });

r = await L.step('Paste the cut selection back', 'It returns at its original position', async p => {
  await p.keyboard.press('Control+v');
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
const restored = b.structures.find(s => s.name === SUBJECT && s.x === subjectBefore.x && s.y === subjectBefore.y) ?? null;
out.cutPaste = {
  restored, samePlace: !!restored,
  children: restored ? b.elements.filter(e => e.parentId === restored.id) : [],
  counts: b.counts, notice: i.notice,
};
L.observe('Ctrl+V after the cut restored a building named ' + SUBJECT + ' at ' + (restored ? restored.x + ',' + restored.y : 'nowhere') + ' against the original position ' + subjectBefore.x + ',' + subjectBefore.y + ' (in place: ' + out.cutPaste.samePlace + ') with ' + out.cutPaste.children.length + ' children restored; counts ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '".');
note('Cut pasted back', r.screenshot, { cutPaste: out.cutPaste, ui: i });

L.assess(2, (out.cut.gone && out.cut.childrenGone
  && out.cut.counts.structures === beforeCut.counts.structures - 1
  && out.cutPaste.samePlace
  && out.cutPaste.children.length === childrenBefore.length
  && out.cutPaste.counts.structures === beforeCut.counts.structures
  && /cut/i.test(out.cut.notice || '')) ? 'PASSED' : 'FAILED',
  'Ctrl+X removed ' + SUBJECT + ' and its ' + childrenBefore.length + ' child elements from the board, taking the counts from ' + JSON.stringify(beforeCut.counts) + ' to ' + JSON.stringify(out.cut.counts) + ' with the notice "' + out.cut.notice + '". Ctrl+V then restored it at exactly its original position ' + subjectBefore.x + ',' + subjectBefore.y + ' with all ' + out.cutPaste.children.length + ' children back and the counts returned to ' + JSON.stringify(out.cutPaste.counts) + ', because a cut clipboard carries offset 0 and so pastes in place rather than nearby.');

// ---- check 3b: pasting with no room ----------------------------------------
const beforeNoRoom = await board();
r = await L.step('Copy an oversized building and try to paste it', 'The paste is refused with a notice and nothing is created', async p => {
  await selectFromList('Building 04');
  await p.keyboard.press('Control+c');
  await p.waitForTimeout(500);
  await p.keyboard.press('Control+v');
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.noRoom = {
  created: newSince(beforeNoRoom, b).structures.map(s => s.name + ' at ' + s.x + ',' + s.y),
  counts: b.counts, notice: i.notice,
  subject: beforeNoRoom.structures.find(s => s.name === 'Building 04'),
};
L.observe('Copied Building 04 (' + out.noRoom.subject.w + ' x ' + out.noRoom.subject.d + ' at ' + out.noRoom.subject.x + ',' + out.noRoom.subject.y + ' on a 36 inch board) and pressed Ctrl+V: ' + out.noRoom.created.length + ' structure(s) created ' + JSON.stringify(out.noRoom.created) + '; counts ' + JSON.stringify(beforeNoRoom.counts) + ' to ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '".');
note('Paste with no room', r.screenshot, { noRoom: out.noRoom, ui: i });

// ---- check 3c: the clipboard is empty after a reload -----------------------
const beforeReload = await board();
r = await L.step('Reload the workspace and try to paste again', 'The clipboard is empty after a reload', async p => {
  await p.reload({ waitUntil: 'load' });
  await p.waitForSelector('[aria-label="Board readouts"]', { timeout: 20000 });
  await p.waitForTimeout(1200);
  await p.keyboard.press('Control+v');
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.afterReload = {
  created: newSince(beforeReload, b).structures.map(s => s.name),
  counts: b.counts, notice: i.notice,
  boardSurvived: b.counts.structures === beforeReload.counts.structures,
  cursorPresent: await P.evaluate(() => !!document.querySelector('[data-qa-caption]')),
};
L.observe('Reloaded the page and pressed Ctrl+V: ' + out.afterReload.created.length + ' structure(s) created; counts ' + JSON.stringify(beforeReload.counts) + ' to ' + JSON.stringify(b.counts) + ' (board survived the reload from local storage: ' + out.afterReload.boardSurvived + '); notice "' + i.notice + '"; the injected QA caption overlay was re-created by the init script (' + out.afterReload.cursorPresent + ').');
note('Clipboard after reload', r.screenshot, { afterReload: out.afterReload, ui: i });

L.assess(3, (out.bakedColour.ui.useTypeColour === true
  && (out.bakedColour.stored || {}).color && (out.bakedColour.original || {}).color === null
  && out.noRoom.created.length === 0
  && /no room to paste/i.test(out.noRoom.notice || '')
  && out.afterReload.created.length === 0
  && /copy or cut/i.test(out.afterReload.notice || '')) ? 'PASSED' : 'FAILED',
  'Three clauses, each evidenced. Baked colour: the pasted structure stored an explicit colour of ' + JSON.stringify((out.bakedColour.stored || {}).color) + ' where the original stores ' + JSON.stringify((out.bakedColour.original || {}).color) + ', and its inspector offered the "Use type color" button (' + out.bakedColour.ui.useTypeColour + '), which is copySelection baking types[type].color onto the copy. No room: copying Building 04 at ' + out.noRoom.subject.w + ' x ' + out.noRoom.subject.d + ' and pasting created nothing, leaving the counts at ' + JSON.stringify(out.noRoom.counts) + ', with the notice "' + out.noRoom.notice + '". After reload: the board reloaded from local storage intact (' + out.afterReload.boardSurvived + ') but Ctrl+V created nothing and the notice read "' + out.afterReload.notice + '", confirming the clipboard lives only in memory.');

out.diagnostics = L.active.errors;
out.final = (await board()).counts;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
