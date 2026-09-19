const L = ctx.live, P = ctx.live.page, h = ctx.h;
const out = { steps: [] };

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
    inspector: document.querySelector('.inspector') ? 'open' : 'none',
  };
});

const safeClick = async (locator) => {
  const p = await h.probe(locator);
  if (p.count !== 1 || !p.visible) return false;
  await L.click(locator);
  return true;
};
const openDimensions = async () => {
  const open = await P.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (open === false) { await safeClick(P.locator('.inspector summary').filter({ hasText: 'Dimensions' }).first()); await P.waitForTimeout(300); }
};
// Reaches structures the canvas cannot: Roads 02 lies exactly under Building 01.
const selectFromList = async (name) => {
  await h.ensurePanel('Structures');
  await P.waitForTimeout(250);
  const onBoard = P.getByRole('button', { name: /^On board/ });
  if ((await h.probe(onBoard)).count === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') {
    await L.click(onBoard); await P.waitForTimeout(300);
  }
  const entry = P.locator('.panel-content .entity-list button').filter({ hasText: name }).first();
  const ok = await safeClick(entry);
  await P.waitForTimeout(400);
  await openDimensions();
  return ok;
};
const setField = async (label, value) => {
  const f = P.getByLabel(label);
  const pf = await h.probe(f);
  if (pf.count !== 1 || !pf.visible) return false;
  await L.click(f); await f.fill(String(value)); await P.keyboard.press('Enter');
  await P.waitForTimeout(500);
  return true;
};
const undo = async () => { await safeClick(P.getByRole('button', { name: 'Undo', exact: true })); await P.waitForTimeout(600); };
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

// --- whole-inch resize with snapping OFF -------------------------------------
let r = await L.step('Select Building 03 from the On board list and turn snapping off', 'The inspector opens and the readout shows SNAP OFF', async p => {
  out.selected1 = await selectFromList('Building 03');
  await safeClick(p.getByRole('button', { name: 'Toggle grid snapping' }));
  await p.waitForTimeout(400);
});
let u = await ui(); let s = await shapeOf('Building 03');
L.observe('Selected Building 03 via the panel list (inspector ' + u.inspector + ', footprint ' + s.w + ' x ' + s.d + ') and toggled snapping: readout now SNAP ' + u.snap + '.');
note('Snap off, Building 03 selected', r.screenshot, { ui: u, shape: s });

r = await L.step('Type a fractional footprint width of 3.5 with snapping off', 'The footprint resizes to a whole inch', async p => {
  out.typed35 = await setField('Footprint width', 3.5);
});
u = await ui(); s = await shapeOf('Building 03');
L.observe('Typed Footprint width 3.5 with SNAP ' + u.snap + ': stored footprint is ' + s.w + ' x ' + s.d + ' and the field reads "' + u.footWidth + '"; notice "' + u.notice + '".');
note('Fractional width with snap off', r.screenshot, { ui: u, shape: s });

r = await L.step('Restore snapping and undo the resize', 'Snapping returns to ON and Building 03 returns to 6 x 4', async p => {
  await safeClick(p.getByRole('button', { name: 'Toggle grid snapping' }));
  await p.waitForTimeout(350);
  await undo();
});
u = await ui(); s = await shapeOf('Building 03');
L.observe('Restored snapping (SNAP ' + u.snap + ') and undid the resize: Building 03 is back to ' + s.w + ' x ' + s.d + '.');
note('Restore snap and undo', r.screenshot, { ui: u, shape: s });

// --- woods diameter ----------------------------------------------------------
r = await L.step('Select Woods 01 and inspect its footprint fields', 'Woods show a single Woods diameter field and no Footprint depth', async p => {
  out.selectedWoods = await selectFromList('Woods 01');
});
u = await ui(); s = await shapeOf('Woods 01');
L.observe('Woods 01 selected (' + s.w + ' x ' + s.d + '): Woods diameter field present: ' + u.hasDiameterField + ' (value "' + u.woodsDiameter + '"); Footprint depth field present: ' + u.hasDepthField + '.');
note('Woods fields', r.screenshot, { ui: u, shape: s });

r = await L.step('Set the Woods diameter to 6 inches', 'Both width and depth become 6', async p => {
  out.typedWoods = await setField('Woods diameter', 6);
});
u = await ui(); s = await shapeOf('Woods 01');
L.observe('Typed Woods diameter 6: stored footprint is ' + s.w + ' x ' + s.d + ' (square: ' + (s.w === s.d) + '); field reads "' + u.woodsDiameter + '"; notice "' + u.notice + '".');
note('Woods diameter resize', r.screenshot, { ui: u, shape: s });

r = await L.step('Undo the woods resize', 'Woods 01 returns to 4 x 4', async p => { await undo(); });
u = await ui(); s = await shapeOf('Woods 01');
L.observe('Undid the woods resize: Woods 01 is back to ' + s.w + ' x ' + s.d + '.');
note('Undo woods resize', r.screenshot, { ui: u, shape: s });

// --- overlapping resize refused ---------------------------------------------
const b01Before = await shapeOf('Building 01');
r = await L.step('Widen Building 01 until it would overlap Ruins 01', 'The resize is refused with a notice and the field reverts', async p => {
  out.selectedB01 = await selectFromList('Building 01');
  out.typedOverlap = await setField('Footprint width', 8);
});
u = await ui(); s = await shapeOf('Building 01');
out.overlap = { before: b01Before, after: s, notice: u.notice, field: u.footWidth };
L.observe('Building 01 (' + b01Before.w + ' x ' + b01Before.d + ' at x ' + b01Before.x + ', abutting Ruins 01 at x 12) widened to 8: stored footprint is now ' + s.w + ' x ' + s.d + ', the field reads "' + u.footWidth + '", notice "' + u.notice + '".');
note('Overlapping resize refused', r.screenshot, { ui: u, shape: s });

// --- invalid type change -----------------------------------------------------
const roadBefore = await shapeOf('Roads 02');
r = await L.step('Change Roads 02, which lies under Building 01, to Container', 'The type change is refused and the select reverts to Road', async p => {
  out.selectedRoad = await selectFromList('Roads 02');
  const sel = p.locator('.inspector select').first();
  if ((await h.probe(sel)).count === 1) { await sel.selectOption({ label: 'Container' }); await p.waitForTimeout(700); }
});
u = await ui(); s = await shapeOf('Roads 02');
out.invalidType = { before: roadBefore, after: s, notice: u.notice, selectValue: u.selectValue, selectText: u.selectText };
L.observe('Roads 02 (ground layer at x ' + roadBefore.x + ', y ' + roadBefore.y + ', directly beneath Building 01) set to Container: stored type is "' + s.type + '", the select displays "' + u.selectText + '" (value "' + u.selectValue + '"), notice "' + u.notice + '".');
note('Invalid type change', r.screenshot, { ui: u, shape: s });

// --- valid type change that must recompute height ---------------------------
const contBefore = await shapeOf('Container 01');
r = await L.step('Change Container 01 to Building', 'The type applies and the height becomes floors x 3', async p => {
  out.selectedCont = await selectFromList('Container 01');
  const sel = p.locator('.inspector select').first();
  if ((await h.probe(sel)).count === 1) { await sel.selectOption({ label: 'Building' }); await p.waitForTimeout(700); }
});
u = await ui(); s = await shapeOf('Container 01');
out.buildingHeight = { before: contBefore, after: s, notice: u.notice };
L.observe('Container 01 (height ' + contBefore.height + ', floors ' + contBefore.floors + ') changed to Building: stored type "' + s.type + '", height ' + s.height + ', floors ' + s.floors + ' (floors x 3 = ' + (s.floors * 3) + '); notice "' + u.notice + '".');
note('Type change recomputing height', r.screenshot, { ui: u, shape: s });

r = await L.step('Undo the container type change', 'Container 01 returns to a container at height 2', async p => { await undo(); });
u = await ui(); s = await shapeOf('Container 01');
L.observe('Undid the type change: Container 01 is type ' + s.type + ' at height ' + s.height + '.');
note('Undo type change', r.screenshot, { ui: u, shape: s });

out.final = {
  b03: await shapeOf('Building 03'), woods: await shapeOf('Woods 01'),
  b01: await shapeOf('Building 01'), road: await shapeOf('Roads 02'), container: await shapeOf('Container 01'),
};
out.diagnostics = L.active.errors;
return out;
