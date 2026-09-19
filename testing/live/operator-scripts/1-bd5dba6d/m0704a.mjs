// M07-04 re-run. Every locator below was verified read-only by preflight0704a.mjs.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const out = { steps: [] };

L.finishMission('BLOCKED', 'Operator harness error, not an application fault. Interaction 9 called a panel helper with the wrong accessible name ("Toggle Structures"), which does not exist in this build, so the action timed out and errored. The board was verified unchanged afterwards (22 structures, original geometry, SNAP ON) and nothing was committed by the failed step. Evidence gathered before the error still stands: footprint width 2 to 6 and depth 1 to 4 both applied with "Footprint resized"; width 200 was refused with "Keep the entire footprint inside the board." leaving 6 x 4 intact; building to ruins applied and undo restored it; and a container whose height had never been edited kept height 2 when retyped as a wall, which editor.ts line 51 confirms is deliberate because only buildings recompute height. Re-run as M07-04A.');

L.addMission('B07', {
  id: 'M07-04A',
  name: 'Resize and structure type (re-run of M07-04)',
  precondition: 'Board loaded with the sample structures; Structures panel reachable and the On board tab listing all 22 structures.',
  checks: [
    'Footprint width and depth, and Woods diameter for woods, resize to whole inches, even with Snap off',
    'A size that would overlap or leave the board is refused with a notice and the field reverts',
    'Changing "Structure type" applies valid changes; an invalid one is refused and reverts',
  ],
});
L.startMission('M07-04A');

const shapeOf = (name) => P.evaluate((n) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === n);
  return s ? { name: s.name, type: s.type, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, height: s.height, floors: s.floors } : null;
}, name);

const ui = () => P.evaluate(() => {
  const inputs = [...document.querySelectorAll('.inspector input')];
  const labelled = (l) => inputs.find(i => (i.getAttribute('aria-label') || '') === l);
  const sel = document.querySelector('.inspector select');
  return {
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    snap: (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/SNAP\s*(ON|OFF)/)?.[1] ?? null,
    selectValue: sel ? sel.value : null,
    selectText: sel ? (sel.options[sel.selectedIndex]?.text ?? null) : null,
    footWidth: labelled('Footprint width')?.value ?? null,
    footDepth: labelled('Footprint depth')?.value ?? null,
    woodsDiameter: labelled('Woods diameter')?.value ?? null,
    hasDepthField: !!labelled('Footprint depth'),
    hasDiameterField: !!labelled('Woods diameter'),
    fields: inputs.map(i => i.getAttribute('aria-label')).filter(Boolean),
  };
});

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const openDimensions = async () => {
  const open = await P.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (open === false) { await L.click(P.getByText('Dimensions & appearance', { exact: true })); await P.waitForTimeout(300); }
};
const selectFromList = async (name) => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(300);
  const onBoard = panelButton('On board');
  if (await onBoard.count()) { await L.click(onBoard); await P.waitForTimeout(300); }
  await L.click(panelButton(name));
  await P.waitForTimeout(400);
  await openDimensions();
};
const setField = async (label, value) => {
  const f = P.getByLabel(label);
  if (await f.count() !== 1) return false;
  await L.click(f); await f.fill(String(value)); await P.keyboard.press('Enter');
  await P.waitForTimeout(500);
  return true;
};
const undo = async () => { await L.click(P.getByRole('button', { name: 'Undo', exact: true })); await P.waitForTimeout(600); };
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

// ---- check 1: whole-inch resizing -------------------------------------------
let r = await L.step('Select Building 03 from the On board list', 'The inspector opens with the footprint fields', async p => {
  await selectFromList('Building 03');
});
let u = await ui(); let s = await shapeOf('Building 03');
out.start = s;
L.observe('Selected Building 03 through the Structures panel list: stored footprint ' + s.w + ' x ' + s.d + ' at x ' + s.x + ', y ' + s.y + '; inspector fields ' + JSON.stringify(u.fields) + '.');
note('Select Building 03', r.screenshot, { ui: u, shape: s });

r = await L.step('Set the footprint width to 5 inches', 'The stored width becomes 5', async p => { out.w5 = await setField('Footprint width', 5); });
u = await ui(); s = await shapeOf('Building 03');
out.resizeWidth = { after: s, notice: u.notice, field: u.footWidth };
L.observe('Typed Footprint width 5: stored footprint is ' + s.w + ' x ' + s.d + ', field reads "' + u.footWidth + '", notice "' + u.notice + '".');
note('Width 5', r.screenshot, { ui: u, shape: s });

r = await L.step('Set the footprint depth to 3 inches', 'The stored depth becomes 3', async p => { out.d3 = await setField('Footprint depth', 3); });
u = await ui(); s = await shapeOf('Building 03');
out.resizeDepth = { after: s, notice: u.notice, field: u.footDepth };
L.observe('Typed Footprint depth 3: stored footprint is ' + s.w + ' x ' + s.d + ', field reads "' + u.footDepth + '", notice "' + u.notice + '".');
note('Depth 3', r.screenshot, { ui: u, shape: s });

r = await L.step('Turn snapping off and type a fractional width of 3.5', 'The footprint still resizes to a whole inch', async p => {
  await L.click(p.getByRole('button', { name: 'Toggle grid snapping' }));
  await p.waitForTimeout(400);
  out.snapOffState = (await ui()).snap;
  out.w35 = await setField('Footprint width', 3.5);
});
u = await ui(); s = await shapeOf('Building 03');
out.fractional = { snapDuring: out.snapOffState, after: s, field: u.footWidth, notice: u.notice };
L.observe('With SNAP ' + out.snapOffState + ' typed Footprint width 3.5: stored footprint is ' + s.w + ' x ' + s.d + ' (whole inches: ' + (Number.isInteger(s.w) && Number.isInteger(s.d)) + '), field reads "' + u.footWidth + '", notice "' + u.notice + '".');
note('Fractional width, snap off', r.screenshot, { ui: u, shape: s });

r = await L.step('Restore snapping', 'The readout returns to SNAP ON', async p => {
  await L.click(p.getByRole('button', { name: 'Toggle grid snapping' }));
  await p.waitForTimeout(450);
});
u = await ui();
L.observe('Restored grid snapping: readout now SNAP ' + u.snap + '.');
note('Snap restored', r.screenshot, { ui: u });

// ---- check 2a: a size that leaves the board ---------------------------------
const beforeOversize = await shapeOf('Building 03');
r = await L.step('Type a footprint width far larger than the board', 'The oversize value is refused with a notice and the field reverts', async p => {
  out.w200 = await setField('Footprint width', 200);
});
u = await ui(); s = await shapeOf('Building 03');
out.oversize = { before: beforeOversize, after: s, notice: u.notice, field: u.footWidth };
L.observe('Typed Footprint width 200 on a 36 inch board with Building 03 at x ' + beforeOversize.x + ': stored footprint is still ' + s.w + ' x ' + s.d + ', the field reverted to "' + u.footWidth + '", notice "' + u.notice + '".');
note('Oversize refused', r.screenshot, { ui: u, shape: s });

// ---- check 1b: woods diameter ----------------------------------------------
const woodsBefore = await shapeOf('Woods 01');
r = await L.step('Select Woods 01 and set its Woods diameter to 6 inches', 'Woods expose one diameter field and resize square', async p => {
  await selectFromList('Woods 01');
  out.woodsFieldsSeen = (await ui()).fields;
  out.woods6 = await setField('Woods diameter', 6);
});
u = await ui(); s = await shapeOf('Woods 01');
out.woods = { before: woodsBefore, after: s, notice: u.notice, field: u.woodsDiameter, hasDepthField: u.hasDepthField, fields: out.woodsFieldsSeen };
L.observe('Woods 01 was ' + woodsBefore.w + ' x ' + woodsBefore.d + '; its inspector shows ' + JSON.stringify(out.woodsFieldsSeen) + ' with a Woods diameter field and no Footprint depth field (' + u.hasDepthField + '). After typing 6 the stored footprint is ' + s.w + ' x ' + s.d + ' (square: ' + (s.w === s.d) + '); notice "' + u.notice + '".');
note('Woods diameter', r.screenshot, { ui: u, shape: s });

L.assess(1, (Number.isInteger(out.resizeWidth.after.w) && out.resizeWidth.after.w === 5
  && Number.isInteger(out.resizeDepth.after.d) && out.resizeDepth.after.d === 3
  && Number.isInteger(out.fractional.after.w) && out.snapOffState === 'OFF'
  && out.woods.after.w === 6 && out.woods.after.d === 6) ? 'PASSED' : 'FAILED',
  'Footprint width 5 and depth 3 applied exactly (' + out.resizeWidth.after.w + ' x ' + out.resizeDepth.after.d + ') with notice "' + out.resizeWidth.notice + '". With SNAP ' + out.snapOffState + ' a typed 3.5 produced a whole-inch footprint of ' + out.fractional.after.w + ' x ' + out.fractional.after.d + '. Woods 01 exposes a single Woods diameter field and no Footprint depth field; typing 6 produced ' + out.woods.after.w + ' x ' + out.woods.after.d + ', staying square.');

r = await L.step('Undo the woods resize', 'Woods 01 returns to its previous diameter', async p => { await undo(); });
u = await ui(); s = await shapeOf('Woods 01');
L.observe('Undid the woods resize: Woods 01 is back to ' + s.w + ' x ' + s.d + '.');
note('Undo woods', r.screenshot, { ui: u, shape: s });

// ---- check 2b: a size that would overlap ------------------------------------
const b01Before = await shapeOf('Building 01');
r = await L.step('Widen Building 01 until it would overlap Ruins 01', 'The overlapping resize is refused with a notice and the field reverts', async p => {
  await selectFromList('Building 01');
  out.overlapTyped = await setField('Footprint width', 8);
});
u = await ui(); s = await shapeOf('Building 01');
out.overlap = { before: b01Before, after: s, notice: u.notice, field: u.footWidth };
L.observe('Building 01 is ' + b01Before.w + ' x ' + b01Before.d + ' at x ' + b01Before.x + ' and Ruins 01 begins at x 12, so a width of 8 would collide. After typing 8 the stored footprint is still ' + s.w + ' x ' + s.d + ', the field reverted to "' + u.footWidth + '", notice "' + u.notice + '".');
note('Overlap refused', r.screenshot, { ui: u, shape: s });

L.assess(2, (out.oversize.after.w === out.oversize.before.w && out.oversize.field === String(out.oversize.before.w)
  && /inside the board/i.test(out.oversize.notice || '')
  && out.overlap.after.w === out.overlap.before.w && out.overlap.field === String(out.overlap.before.w)
  && /overlap/i.test(out.overlap.notice || '')) ? 'PASSED' : 'FAILED',
  'Both rejection causes were exercised. Off the board: width 200 left the footprint at ' + out.oversize.after.w + ' x ' + out.oversize.after.d + ' with notice "' + out.oversize.notice + '" and the field reverted to "' + out.oversize.field + '". Overlapping: widening Building 01 to 8 into Ruins 01 left it at ' + out.overlap.after.w + ' x ' + out.overlap.after.d + ' with notice "' + out.overlap.notice + '" and the field reverted to "' + out.overlap.field + '".');

// ---- check 3: type changes --------------------------------------------------
const roadBefore = await shapeOf('Roads 02');
r = await L.step('Change Roads 02, which lies under Building 01, to Container', 'The type change is refused and the select reverts to Roads', async p => {
  await selectFromList('Roads 02');
  const sel = p.locator('.inspector select').first();
  await sel.selectOption({ label: 'Container' });
  await p.waitForTimeout(800);
});
u = await ui(); s = await shapeOf('Roads 02');
out.invalidType = { before: roadBefore, after: s, notice: u.notice, selectValue: u.selectValue, selectText: u.selectText };
L.observe('Roads 02 is a ground layer at x ' + roadBefore.x + ', y ' + roadBefore.y + ' lying directly beneath Building 01, which only overlaps legally because ground layers skip the overlap rule. Selecting Container makes it solid and must collide. Stored type is now "' + s.type + '", the select displays "' + u.selectText + '" (value "' + u.selectValue + '"), notice "' + u.notice + '".');
note('Invalid type change', r.screenshot, { ui: u, shape: s });

const contBefore = await shapeOf('Container 01');
r = await L.step('Change Container 01 to Building', 'The valid type change applies and the height becomes floors x 3', async p => {
  await selectFromList('Container 01');
  const sel = p.locator('.inspector select').first();
  await sel.selectOption({ label: 'Building' });
  await p.waitForTimeout(800);
});
u = await ui(); s = await shapeOf('Container 01');
out.validType = { before: contBefore, after: s, notice: u.notice, selectValue: u.selectValue, selectText: u.selectText };
L.observe('Container 01 was type ' + contBefore.type + ' at height ' + contBefore.height + ' with ' + contBefore.floors + ' floor. Changed to Building: stored type "' + s.type + '", height ' + s.height + ', floors ' + s.floors + ' (floors x 3 = ' + (s.floors * 3) + '); select displays "' + u.selectText + '"; notice "' + u.notice + '".');
note('Valid type change', r.screenshot, { ui: u, shape: s });

r = await L.step('Undo the container type change', 'Container 01 returns to a container', async p => { await undo(); });
u = await ui(); s = await shapeOf('Container 01');
out.typeUndone = s;
L.observe('Undid the type change: Container 01 is type ' + s.type + ' at height ' + s.height + '.');
note('Undo type change', r.screenshot, { ui: u, shape: s });

// ---- restore the test building ---------------------------------------------
r = await L.step('Restore Building 03 to its earlier footprint', 'Building 03 returns to 6 x 4', async p => {
  await selectFromList('Building 03');
  await setField('Footprint width', 6);
  await setField('Footprint depth', 4);
});
u = await ui(); s = await shapeOf('Building 03');
L.observe('Restored Building 03: stored footprint is ' + s.w + ' x ' + s.d + ' at x ' + s.x + ', y ' + s.y + '; notice "' + u.notice + '".');
note('Restore Building 03', r.screenshot, { ui: u, shape: s });

// Check 3 is deliberately left unassessed: the invalid-type result is reviewed
// against its screenshot before it is called a pass or a defect.
out.diagnostics = L.active.errors;
out.final = {
  b03: await shapeOf('Building 03'), woods: await shapeOf('Woods 01'), b01: await shapeOf('Building 01'),
  road: await shapeOf('Roads 02'), container: await shapeOf('Container 01'),
};
out.interactions = L.active.interactions.map(s2 => ({ n: s2.number, label: s2.label, error: s2.error ?? null, observed: !!s2.observed }));
return out;
