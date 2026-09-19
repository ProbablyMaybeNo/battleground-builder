// M07-05 - floors, opacity and colour.
// Locator names come from Inspector.tsx lines 17 and 23; Opacity, Total floors
// and Structure color were also seen live by preflight0704a.mjs.
// Colour and range inputs are filled rather than clicked: clicking an
// input[type=color] opens the operating system picker and would hang the run.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const out = { steps: [] };
L.startMission('M07-05');

const stateOf = (name) => P.evaluate((n) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === n);
  return s ? { name: s.name, type: s.type, floors: s.floors, height: s.height, opacity: s.opacity, color: s.color ?? null } : null;
}, name);

const insp = () => P.evaluate(() => {
  const q = (sel) => document.querySelector(sel);
  const inputs = [...document.querySelectorAll('.inspector input')];
  const byLabel = (l) => inputs.find(i => (i.getAttribute('aria-label') || '') === l);
  const dec = q('.inspector button[aria-label="Decrease floors"]');
  const inc = q('.inspector button[aria-label="Increase floors"]');
  const total = byLabel('Total floors'), op = byLabel('Opacity'), col = byLabel('Structure color');
  const useType = [...document.querySelectorAll('.inspector button')].find(b => /Use type color/i.test(b.textContent || ''));
  return {
    notice: q('.status-notice')?.textContent ?? null,
    decDisabled: dec ? dec.disabled : null,
    incDisabled: inc ? inc.disabled : null,
    tabs: [...document.querySelectorAll('.inspector [aria-label^="Select floor"]')].map(b => ({ label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed') })),
    totalValue: total ? total.value : null,
    totalMax: total ? total.getAttribute('max') : null,
    opacity: op ? op.value : null,
    opacityMin: op ? op.getAttribute('min') : null,
    opacityMax: op ? op.getAttribute('max') : null,
    opacityStep: op ? op.getAttribute('step') : null,
    colour: col ? col.value : null,
    useTypeColour: !!useType,
    summary: q('.inspector .popup-summary')?.textContent ?? null,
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
// Moves the cursor onto the control so the run stays watchable, then fills.
const setWithoutClicking = async (label, value) => {
  const f = P.locator('.inspector input[aria-label="' + label + '"]').first();
  if (await f.count() !== 1) return { ok: false, reason: 'not present' };
  try {
    const box = await f.boundingBox();
    if (box) await P.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
    await f.fill(String(value));
    await f.dispatchEvent('change');
    await P.waitForTimeout(500);
    return { ok: true, method: 'fill' };
  } catch (e) {
    try {
      await f.evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, String(value));
      await P.waitForTimeout(500);
      return { ok: true, method: 'dispatch', fillError: String(e && e.message ? e.message : e) };
    } catch (e2) { return { ok: false, reason: String(e2 && e2.message ? e2.message : e2) }; }
  }
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const subject = 'Building 03';

// ---- floors -----------------------------------------------------------------
let r = await L.step('Select Building 03 and read its floor controls', 'One floor, height 3, and Decrease disabled at the lower limit', async p => {
  await selectFromList(subject);
});
let u = await insp(); let s = await stateOf(subject);
out.start = { state: s, ui: u };
L.observe('Selected ' + subject + ': ' + s.floors + ' floor at height ' + s.height + '", opacity ' + s.opacity + ', custom colour ' + s.color + '. Decrease floors disabled: ' + u.decDisabled + '; Increase floors disabled: ' + u.incDisabled + '; floor tabs ' + JSON.stringify(u.tabs) + '; summary "' + u.summary + '".');
note('Floor controls at one floor', r.screenshot, { ui: u, state: s });

r = await L.step('Press Increase floors twice', 'Floors rise to 3 and the height follows at floors x 3', async p => {
  await L.click(p.getByRole('button', { name: 'Increase floors' }));
  await p.waitForTimeout(450);
  await L.click(p.getByRole('button', { name: 'Increase floors' }));
  await p.waitForTimeout(450);
});
u = await insp(); s = await stateOf(subject);
out.increase = { state: s, ui: u };
L.observe('After two presses of Increase floors: ' + s.floors + ' floors at height ' + s.height + '" (floors x 3 = ' + (s.floors * 3) + '); floor tabs ' + JSON.stringify(u.tabs) + '; notice "' + u.notice + '".');
note('Increase floors', r.screenshot, { ui: u, state: s });

r = await L.step('Select floor 2 in the floor tabs', 'The chosen floor tab reports aria-pressed true', async p => {
  await L.click(p.getByRole('button', { name: 'Select floor 2' }));
  await p.waitForTimeout(450);
});
u = await insp(); s = await stateOf(subject);
out.floorTab = { tabs: u.tabs, state: s };
L.observe('Clicked Select floor 2: floor tabs now ' + JSON.stringify(u.tabs) + ', so exactly the chosen floor reports aria-pressed true; stored floors unchanged at ' + s.floors + '.');
note('Active floor tab', r.screenshot, { ui: u, state: s });

r = await L.step('Press Decrease floors once', 'Floors fall to 2 and the height follows', async p => {
  await L.click(p.getByRole('button', { name: 'Decrease floors' }));
  await p.waitForTimeout(500);
});
u = await insp(); s = await stateOf(subject);
out.decrease = { state: s, ui: u };
L.observe('After Decrease floors: ' + s.floors + ' floors at height ' + s.height + '" (floors x 3 = ' + (s.floors * 3) + '); notice "' + u.notice + '".');
note('Decrease floors', r.screenshot, { ui: u, state: s });

r = await L.step('Type 20 into Total floors, above the 12 floor maximum', 'The value is capped at 12 and Increase disables at the limit', async p => {
  out.typed20 = await setField('Total floors', 20);
});
u = await insp(); s = await stateOf(subject);
out.cap = { state: s, ui: u };
L.observe('Typed Total floors 20 against a field maximum of ' + u.totalMax + ': stored floors ' + s.floors + ' at height ' + s.height + '" (floors x 3 = ' + (s.floors * 3) + '); Increase floors disabled: ' + u.incDisabled + '; Decrease floors disabled: ' + u.decDisabled + '; field reads "' + u.totalValue + '".');
note('Floor maximum', r.screenshot, { ui: u, state: s });

r = await L.step('Set Total floors back to 1', 'Floors return to 1, height to 3, and Decrease disables', async p => {
  out.typed1 = await setField('Total floors', 1);
});
u = await insp(); s = await stateOf(subject);
out.floorMin = { state: s, ui: u };
L.observe('Typed Total floors 1: stored floors ' + s.floors + ' at height ' + s.height + '"; Decrease floors disabled: ' + u.decDisabled + '; Increase floors disabled: ' + u.incDisabled + '; floor tabs ' + JSON.stringify(u.tabs) + '.');
note('Floor minimum', r.screenshot, { ui: u, state: s });

L.assess(1, (out.increase.state.floors === 3 && out.increase.state.height === 9
  && out.decrease.state.floors === 2 && out.decrease.state.height === 6
  && out.cap.state.floors === 12 && out.cap.state.height === 36 && out.cap.ui.incDisabled === true
  && out.floorMin.state.floors === 1 && out.floorMin.state.height === 3 && out.floorMin.ui.decDisabled === true
  && out.start.ui.decDisabled === true) ? 'PASSED' : 'FAILED',
  'Increase floors took Building 03 from 1 to 3 floors with the height tracking at ' + out.increase.state.height + '" (floors x 3), and Decrease returned it to ' + out.decrease.state.floors + ' floors at ' + out.decrease.state.height + '". Typing 20 into Total floors was capped by the field maximum of ' + out.cap.ui.totalMax + ' to ' + out.cap.state.floors + ' floors at ' + out.cap.state.height + '", where Increase floors was disabled (' + out.cap.ui.incDisabled + '). Back at 1 floor and ' + out.floorMin.state.height + '" the Decrease button was disabled (' + out.floorMin.ui.decDisabled + '), as it also was on entry.');

// ---- opacity and colour -----------------------------------------------------
r = await L.step('Set the opacity slider to 50 percent', 'Opacity moves in steps of 5 within 10 to 100 percent', async p => {
  out.op50 = await setWithoutClicking('Opacity', 50);
});
u = await insp(); s = await stateOf(subject);
out.opacity50 = { state: s, ui: u };
L.observe('Set Opacity to 50 (range min ' + u.opacityMin + ', max ' + u.opacityMax + ', step ' + u.opacityStep + '): stored opacity ' + s.opacity + ', slider reads ' + u.opacity + '; notice "' + u.notice + '".');
note('Opacity 50', r.screenshot, { ui: u, state: s });

r = await L.step('Try to drive the opacity below its minimum', 'The slider clamps at 10 percent', async p => {
  out.op0 = await setWithoutClicking('Opacity', 0);
});
u = await insp(); s = await stateOf(subject);
out.opacityMinTest = { state: s, ui: u };
L.observe('Attempted Opacity 0 against a minimum of ' + u.opacityMin + ': stored opacity ' + s.opacity + ', slider reads ' + u.opacity + '.');
note('Opacity clamped', r.screenshot, { ui: u, state: s });

r = await L.step('Give the structure a custom colour', 'The colour applies and a Use type color button appears', async p => {
  out.colourSet = await setWithoutClicking('Structure color', '#ff8800');
});
u = await insp(); s = await stateOf(subject);
out.colour = { state: s, ui: u };
L.observe('Set Structure color to #ff8800: stored colour ' + s.color + ', swatch reads ' + u.colour + ', Use type color button present: ' + u.useTypeColour + '; notice "' + u.notice + '".');
note('Custom colour', r.screenshot, { ui: u, state: s });

r = await L.step('Press Use type color', 'The custom colour is cleared and the type colour returns', async p => {
  const btn = P.locator('.inspector button').filter({ hasText: 'Use type color' }).first();
  if (await btn.count()) { await L.click(btn); await p.waitForTimeout(600); }
});
u = await insp(); s = await stateOf(subject);
out.colourCleared = { state: s, ui: u };
L.observe('Pressed Use type color: stored colour is now ' + s.color + ', swatch reads ' + u.colour + ', Use type color button still present: ' + u.useTypeColour + '.');
note('Colour cleared', r.screenshot, { ui: u, state: s });

r = await L.step('Restore the opacity to 100 percent', 'The structure returns to full opacity', async p => {
  out.op100 = await setWithoutClicking('Opacity', 100);
});
u = await insp(); s = await stateOf(subject);
out.opacityRestored = { state: s, ui: u };
L.observe('Restored Opacity to 100: stored opacity ' + s.opacity + ', slider reads ' + u.opacity + '.');
note('Opacity restored', r.screenshot, { ui: u, state: s });

L.assess(3, (out.opacity50.state.opacity === 0.5 && out.opacityMinTest.state.opacity === 0.1
  && out.colour.state.color === '#ff8800' && out.colour.ui.useTypeColour === true
  && out.colourCleared.state.color === null && out.colourCleared.ui.useTypeColour === false
  && out.floorTab.tabs.filter(t => t.pressed === 'true').length === 1
  && out.opacity50.ui.opacityMin === '10' && out.opacity50.ui.opacityMax === '100' && out.opacity50.ui.opacityStep === '5') ? 'PASSED' : 'FAILED',
  'The Opacity range is declared min ' + out.opacity50.ui.opacityMin + ', max ' + out.opacity50.ui.opacityMax + ', step ' + out.opacity50.ui.opacityStep + '. Setting 50 stored ' + out.opacity50.state.opacity + ' and driving it to 0 clamped at ' + out.opacityMinTest.state.opacity + '. Structure color stored ' + out.colour.state.color + ' and raised the Use type color button (' + out.colour.ui.useTypeColour + '); pressing it cleared the custom colour back to ' + out.colourCleared.state.color + ' and removed the button (' + out.colourCleared.ui.useTypeColour + '). Selecting floor 2 left exactly one tab with aria-pressed true: ' + JSON.stringify(out.floorTab.tabs) + '.');

// ---- ground layers ----------------------------------------------------------
r = await L.step('Select the ground layer Roads 02 and read its floor controls', 'Floor controls are disabled or limited to one floor', async p => {
  await selectFromList('Roads 02');
});
u = await insp(); s = await stateOf('Roads 02');
out.ground = { state: s, ui: u };
L.observe('Roads 02 is a ground layer with ' + s.floors + ' floor at height ' + s.height + '": Decrease floors disabled ' + u.decDisabled + ', Increase floors disabled ' + u.incDisabled + ', Total floors field maximum ' + u.totalMax + ' reading "' + u.totalValue + '", floor tabs ' + JSON.stringify(u.tabs) + '.');
note('Ground layer floors', r.screenshot, { ui: u, state: s });

L.assess(2, (out.ground.ui.decDisabled === true && out.ground.ui.incDisabled === true
  && out.ground.ui.totalMax === '1' && out.ground.state.floors === 1) ? 'PASSED' : 'FAILED',
  'On the ground layer Roads 02 both floor buttons were disabled (decrease ' + out.ground.ui.decDisabled + ', increase ' + out.ground.ui.incDisabled + ') and the Total floors field was capped at a maximum of ' + out.ground.ui.totalMax + ' with the structure held at ' + out.ground.state.floors + ' floor.');

out.diagnostics = L.active.errors;
out.final = { b03: await stateOf(subject), road: await stateOf('Roads 02') };
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
