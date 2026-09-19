// M08-02 - multi-select actions (group floor count, duplicate, delete).
//
// Design notes:
//  * The board has no markers, so one is placed as setup. A Terminal is used
//    rather than an Objective because it is a single grid cell, avoiding the
//    objective's 3in diameter.
//  * The Objects panel's placed rows call select([id]) with NO shift argument
//    (Panels.tsx:40), so a marker cannot be shift-added there. A mixed
//    selection has to come from a canvas marquee; marqueeIds (selection.ts:23)
//    does include markers.
//  * A marquee must START on an empty cell: pressing on a structure makes it a
//    move-drag instead, which silently dragged a building earlier in B06.
//  * Building 01 is kept OUT of the group floor test: setFloors clamps children
//    with Math.min(e.floor, floors) and its doorway/window sit on floor 2.
// Calibration runs BEFORE startMission so a failed mapping cannot burn the ID.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [] };

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified; mission not started', calibration: check };

const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  return {
    structures: b.structures.map(s => ({ name: s.name, type: s.type, x: s.x, y: s.y, floors: s.floors, height: s.height, id: s.id })),
    markers: b.markers.map(m => ({ name: m.name, type: m.type, x: m.x, y: m.y, w: m.w, d: m.d, id: m.id })),
    elements: b.elements.map(e => ({ name: e.name, parent: byId[e.parentId] ?? null, floor: e.floor })),
    counts: { structures: b.structures.length, markers: b.markers.length, elements: b.elements.length },
  };
});
const insp = () => P.evaluate(() => ({
  title: document.querySelector('.inspector .panel-header h2')?.textContent ?? null,
  hint: document.querySelector('.inspector .hint')?.textContent ?? null,
  setLabel: [...document.querySelectorAll('.inspector button')].find(b => /^Set \d+ structures/.test((b.textContent || '').trim()))?.textContent ?? null,
  deleteLabel: [...document.querySelectorAll('.inspector button')].find(b => /^Delete/.test((b.textContent || '').trim()))?.textContent ?? null,
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  rows: [...document.querySelectorAll('aside[id^="workspace-panel-"] .entity-list button[aria-pressed="true"]')].map(b => (b.textContent || '').trim()),
}));

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const ensureStructureList = async () => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
};
const selectFromList = async (name, shift = false) => {
  await ensureStructureList();
  await L.click(panelButton(name), shift ? { modifiers: ['Shift'] } : {});
  await P.waitForTimeout(400);
};
const setMode = async (name) => { await L.click(P.getByRole('button', { name, exact: false }).first()); await P.waitForTimeout(400); };
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

L.startMission('M08-02');

// ---- setup: place the marker the precondition needs -------------------------
const before = await board();
out.before = before.counts;
let r = await L.step('Place a terminal marker on a clear cell', 'A board object appears and PLACE mode is disarmed afterwards', async p => {
  await h.ensurePanel('Objects panel');
  await p.waitForTimeout(400);
  await L.click(p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'Add' }).first());
  await p.waitForTimeout(300);
  await L.click(p.locator('aside[id^="workspace-panel-"] button.object-row').filter({ hasText: 'Terminal' }).first());
  await p.waitForTimeout(400);
  out.badgeDuringPlace = (await insp()).modeBadge;
  const pt = coords.screenFor(cal, 30, 24);
  await p.mouse.move(pt.sx, pt.sy, { steps: 14 });
  await p.waitForTimeout(150);
  await p.mouse.down(); await p.waitForTimeout(150); await p.mouse.up();
  await p.waitForTimeout(800);
  // Leaving PLACE armed turns later clicks into marker placements.
  await setMode('Select');
});
let b = await board();
let i = await insp();
out.marker = b.markers[0] ?? null;
L.observe('Placed a Terminal at board cell 30,24 (badge during placement "' + out.badgeDuringPlace + '"): the board now holds ' + b.counts.markers + ' marker(s) ' + JSON.stringify(b.markers.map(m => m.name + ' ' + m.type + ' at ' + m.x + ',' + m.y + ' ' + m.w + 'x' + m.d)) + '; mode is back to "' + i.modeBadge + '"; notice "' + i.notice + '".');
note('Marker placed', r.screenshot, { markers: b.markers, ui: i });

// ---- check 1: group floor count, ground layers skipped ----------------------
const groupBefore = await board();
out.groupTargets = groupBefore.structures.filter(s => ['Building 02', 'Building 03', 'Woods 01'].includes(s.name)).map(s => s.name + ':' + s.floors + ':' + s.height);
r = await L.step('Select two buildings and a woods item, then set the group to two floors', 'Both buildings change; the ground layer is skipped', async p => {
  await selectFromList('Building 02');
  await selectFromList('Building 03', true);
  await selectFromList('Woods 01', true);
  out.setLabelBefore = (await insp()).setLabel;
  const field = p.getByLabel('Group floor count');
  await L.click(field); await field.fill('2'); await p.keyboard.press('Tab');
  await p.waitForTimeout(350);
  out.setLabelTyped = (await insp()).setLabel;
  await L.click(p.locator('.inspector button').filter({ hasText: /^Set \d+ structures/ }).first());
  await p.waitForTimeout(800);
});
b = await board();
i = await insp();
const after2 = (n) => b.structures.find(s => s.name === n);
out.groupFloors = {
  b02: after2('Building 02'), b03: after2('Building 03'), woods: after2('Woods 01'),
  label: out.setLabelTyped, notice: i.notice,
};
L.observe('Selected Building 02, Building 03 and Woods 01 (' + i.hint + '). The button read "' + out.setLabelBefore + '" and became "' + out.setLabelTyped + '" after typing 2. After pressing it: Building 02 is ' + after2('Building 02').floors + ' floors at ' + after2('Building 02').height + '", Building 03 is ' + after2('Building 03').floors + ' floors at ' + after2('Building 03').height + '", and the ground layer Woods 01 is still ' + after2('Woods 01').floors + ' floor at ' + after2('Woods 01').height + '" - skipped despite being counted in the label. Notice "' + i.notice + '".');
note('Group floors set', r.screenshot, { state: out.groupFloors, ui: i });

r = await L.step('Set the same group back to one floor', 'The buildings return to a single floor', async p => {
  const field = p.getByLabel('Group floor count');
  await L.click(field); await field.fill('1'); await p.keyboard.press('Tab');
  await p.waitForTimeout(350);
  await L.click(p.locator('.inspector button').filter({ hasText: /^Set \d+ structures/ }).first());
  await p.waitForTimeout(800);
});
b = await board();
i = await insp();
out.groupRestored = { b02: after2('Building 02'), b03: after2('Building 03'), woods: after2('Woods 01'), notice: i.notice };
L.observe('Set the group back to 1 floor: Building 02 is ' + after2('Building 02').floors + ' floor at ' + after2('Building 02').height + '", Building 03 is ' + after2('Building 03').floors + ' floor at ' + after2('Building 03').height + '", Woods 01 unchanged at ' + after2('Woods 01').floors + ' floor / ' + after2('Woods 01').height + '"; notice "' + i.notice + '".');
note('Group floors restored', r.screenshot, { state: out.groupRestored, ui: i });

L.assess(1, (out.groupFloors.b02.floors === 2 && out.groupFloors.b02.height === 6
  && out.groupFloors.b03.floors === 2 && out.groupFloors.b03.height === 6
  && out.groupFloors.woods.floors === 1 && out.groupFloors.woods.height === 0.5
  && /Set 3 structures to 6/.test(out.setLabelTyped || '')
  && out.groupRestored.b02.floors === 1 && out.groupRestored.b03.floors === 1) ? 'PASSED' : 'FAILED',
  'With Building 02, Building 03 and the ground layer Woods 01 selected, the action button read "' + out.setLabelTyped + '". Pressing it set both buildings to 2 floors at 6" (floors x 3) and left Woods 01 untouched at ' + out.groupFloors.woods.floors + ' floor / ' + out.groupFloors.woods.height + '". Observation on the count, as the check anticipates: the label counts all 3 selected structures but only the 2 non-ground-layer ones are updated, which matches setFloors skipping groundLayer(s) in editor.ts line 69. Setting the group back to 1 returned both buildings to a single floor at 3".');

// ---- check 2: duplicate a mixed selection ----------------------------------
const dupBefore = await board();
r = await L.step('Marquee a building together with the marker and duplicate the selection', 'Both the structure and the marker are copied into free space', async p => {
  await setMode('Select');
  // Start on a verified-empty cell, or the press becomes a move-drag.
  const a = coords.screenFor(cal, 31, 26);
  const c = coords.screenFor(cal, 24, 23);
  await p.mouse.move(a.sx, a.sy, { steps: 12 });
  await p.mouse.down();
  await p.mouse.move(c.sx, c.sy, { steps: 18 });
  await p.waitForTimeout(300);
  await p.mouse.up();
  await p.waitForTimeout(700);
  out.marqueeSelection = await insp();
  await L.click(p.locator('.inspector button').filter({ hasText: 'Duplicate' }).first());
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.duplicated = {
  newStructures: b.structures.filter(s => !dupBefore.structures.some(o => o.id === s.id)),
  newMarkers: b.markers.filter(m => !dupBefore.markers.some(o => o.id === m.id)),
  counts: b.counts, notice: i.notice, selectionBefore: out.marqueeSelection.hint, title: i.title,
};
L.observe('Marquee from empty cell 31,26 to 24,23 selected ' + out.marqueeSelection.hint + ' (inspector title "' + out.marqueeSelection.title + '"). Pressing Duplicate created ' + out.duplicated.newStructures.length + ' structure(s) ' + JSON.stringify(out.duplicated.newStructures.map(s => s.name + ' at ' + s.x + ',' + s.y)) + ' and ' + out.duplicated.newMarkers.length + ' marker(s) ' + JSON.stringify(out.duplicated.newMarkers.map(m => m.name + ' at ' + m.x + ',' + m.y)) + '; counts went from ' + JSON.stringify(dupBefore.counts) + ' to ' + JSON.stringify(b.counts) + '; notice "' + i.notice + '".');
note('Mixed selection duplicated', r.screenshot, { duplicated: out.duplicated, ui: i });

L.assess(2, (out.duplicated.newStructures.length >= 1 && out.duplicated.newMarkers.length >= 1
  && out.duplicated.newStructures.every(s => / copy$/.test(s.name))
  && out.duplicated.newMarkers.every(m => / copy$/.test(m.name))
  && /duplicated/i.test(out.duplicated.notice || '')) ? 'PASSED' : 'FAILED',
  'A canvas marquee starting on an empty cell selected a mixed set (' + out.duplicated.selectionBefore + '), proving marquee selection spans structures and markers together. Footer Duplicate copied the whole selection into free space: ' + JSON.stringify(out.duplicated.newStructures.map(s => s.name + ' at ' + s.x + ',' + s.y)) + ' and ' + JSON.stringify(out.duplicated.newMarkers.map(m => m.name + ' at ' + m.x + ',' + m.y)) + ', every copy named with the " copy" suffix, with notice "' + out.duplicated.notice + '". Board counts went from ' + JSON.stringify(dupBefore.counts) + ' to ' + JSON.stringify(out.duplicated.counts) + '.');

// ---- check 3: delete the selection and undo ---------------------------------
const delBefore = await board();
r = await L.step('Delete the duplicated selection', 'The whole selection is removed with a notice', async p => {
  out.deleteLabel = (await insp()).deleteLabel;
  await L.click(p.locator('.inspector button').filter({ hasText: /^Delete/ }).first());
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.deleted = { counts: b.counts, notice: i.notice, label: out.deleteLabel,
  remainingCopies: [...b.structures.filter(s => / copy$/.test(s.name)), ...b.markers.filter(m => / copy$/.test(m.name))].length };
L.observe('Pressed the footer "' + out.deleteLabel + '" button: counts went from ' + JSON.stringify(delBefore.counts) + ' to ' + JSON.stringify(b.counts) + ', leaving ' + out.deleted.remainingCopies + ' copies on the board; notice "' + i.notice + '"; inspector is now ' + (i.title ? '"' + i.title + '"' : 'closed') + '.');
note('Selection deleted', r.screenshot, { deleted: out.deleted, ui: i });

r = await L.step('Undo the delete', 'The deleted objects come back exactly', async p => {
  await L.click(p.getByRole('button', { name: 'Undo', exact: true }));
  await p.waitForTimeout(800);
});
b = await board();
i = await insp();
out.undeleted = { counts: b.counts,
  copies: [...b.structures.filter(s => / copy$/.test(s.name)).map(s => s.name + ' at ' + s.x + ',' + s.y),
    ...b.markers.filter(m => / copy$/.test(m.name)).map(m => m.name + ' at ' + m.x + ',' + m.y)],
  notice: i.notice };
L.observe('Undid the delete: counts are back to ' + JSON.stringify(b.counts) + ' with the copies restored ' + JSON.stringify(out.undeleted.copies) + '; notice "' + i.notice + '".');
note('Delete undone', r.screenshot, { undeleted: out.undeleted, ui: i });

L.assess(3, (out.deleted.remainingCopies === 0
  && out.deleted.counts.structures === delBefore.counts.structures - out.duplicated.newStructures.length
  && out.deleted.counts.markers === delBefore.counts.markers - out.duplicated.newMarkers.length
  && /deleted/i.test(out.deleted.notice || '')
  && out.undeleted.counts.structures === delBefore.counts.structures
  && out.undeleted.counts.markers === delBefore.counts.markers
  && out.undeleted.copies.length === out.duplicated.newStructures.length + out.duplicated.newMarkers.length) ? 'PASSED' : 'FAILED',
  'The footer button read "' + out.deleteLabel + '", naming the selection size. Pressing it removed the whole mixed selection - counts fell from ' + JSON.stringify(delBefore.counts) + ' to ' + JSON.stringify(out.deleted.counts) + ' with no copies left on the board - and the notice read "' + out.deleted.notice + '". Undo restored every object exactly: counts back to ' + JSON.stringify(out.undeleted.counts) + ' with ' + JSON.stringify(out.undeleted.copies) + ' returned.');

// ---- return the board to its pre-mission shape ------------------------------
r = await L.step('Undo the duplicate as well', 'The board returns to its state before this mission', async p => {
  await L.click(p.getByRole('button', { name: 'Undo', exact: true }));
  await p.waitForTimeout(800);
});
b = await board();
i = await insp();
out.final = { counts: b.counts, markers: b.markers, notice: i.notice,
  copiesLeft: [...b.structures.filter(s => / copy$/.test(s.name)), ...b.markers.filter(m => / copy$/.test(m.name))].length };
L.observe('Undid the duplicate: counts are ' + JSON.stringify(b.counts) + ' with ' + out.final.copiesLeft + ' copies remaining, leaving the placed Terminal marker and the original structures; notice "' + i.notice + '".');
note('Duplicate undone', r.screenshot, { final: out.final, ui: i });

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
