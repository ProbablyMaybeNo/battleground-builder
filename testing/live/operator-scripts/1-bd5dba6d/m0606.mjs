ctx.live.startMission('M06-06');
// M06-06 type colours, prepared ahead of the queue.
// Shared type colour vs per-object override, and undo of each change.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [] };
const btn = (name) => P.getByRole('button', { name, exact: true });

const colours = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    typeColour: b.types && b.types.barrier ? b.types.barrier.color : null,
    barriers: b.structures.filter(s => s.type === 'barrier').map(s => ({ name: s.name, colour: s.color ?? null })),
    structures: b.structures.length,
    notice: document.querySelector('.status-notice')?.textContent ?? null,
  };
});
const freeBlock = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const cells = new Set();
  for (const s of b.structures) for (const part of s.parts || []) {
    for (let x = Math.floor(s.x + part.x); x < Math.ceil(s.x + part.x + part.w); x++)
      for (let y = Math.floor(s.y + part.y); y < Math.ceil(s.y + part.y + part.d); y++) cells.add(x + ',' + y);
  }
  for (let x = 1; x <= b.width - 6; x++) for (let y = 1; y <= b.depth - 5; y++) {
    let ok = true;
    for (let dx = -1; dx <= 5 && ok; dx++) for (let dy = -1; dy <= 4 && ok; dy++) if (cells.has((x + dx) + ',' + (y + dy))) ok = false;
    if (ok) return { x, y };
  }
  return null;
});
const pickType = async (name) => {
  await h.typesTab();
  const loc = P.locator('aside[id^="workspace-panel-"] button[aria-pressed]').filter({ hasText: name }).first();
  const pf = await h.probe(loc);
  if (pf.count === 1 && pf.visible) await L.click(loc);
  return pf;
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot, colours: extra }, {}));

const cal = await coords.calibrate(P);
out.calibration = cal ? await coords.verify(P, cal, 20, 20) : null;

// Ensure a second barrier exists so a shared-colour change can be seen on one
// while the other carries a custom colour.
await pickType('Barrier');
let spot = await freeBlock();
let start = cal && spot ? coords.screenFor(cal, spot.x, spot.y) : null;
let end = cal && spot ? coords.screenFor(cal, spot.x + 4, spot.y + 1) : null;

let r = await L.step('Draw a second barrier so two share the type colour', 'Two barriers exist on the board', async p => {
  if (!start || !end) return;
  await p.mouse.move(start.sx, start.sy, { steps: 8 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(end.sx, end.sy, { steps: 12 });
  await p.waitForTimeout(300);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(600);
});
let c = await colours();
L.observe('Barriers on the board: ' + JSON.stringify(c.barriers) + '; shared barrier type colour ' + c.typeColour + '; notice "' + c.notice + '".');
note('Second barrier', r.screenshot, c);

// Give the first barrier a custom colour through the inspector.
const firstBarrier = c.barriers[0];
r = await L.step('Give the first barrier a custom colour in the inspector', 'That barrier gets its own colour', async p => {
  await h.ensurePanel('Structures panel');
  const onBoard = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'On board' }).first();
  if (await onBoard.count()) { await L.click(onBoard); await p.waitForTimeout(300); }
  const row = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: firstBarrier.name }).first();
  await L.click(row);
  await p.waitForTimeout(350);
  const summary = p.getByText('Dimensions & appearance', { exact: true });
  const open = await p.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (!open && await summary.count()) { await L.click(summary); await p.waitForTimeout(250); }
  const colourInput = p.locator('.inspector input[type=color]').first();
  await colourInput.fill('#ff33aa');
  await p.waitForTimeout(500);
});
c = await colours();
L.observe('After setting a custom colour on ' + firstBarrier.name + ': ' + JSON.stringify(c.barriers) + '; shared type colour still ' + c.typeColour + '.');
note('Custom colour set', r.screenshot, c);

// Change the shared barrier type colour from the catalogue.
r = await L.step('Change the Barrier type colour in the catalogue', 'Barriers without a custom colour follow the shared colour', async p => {
  await h.typesTab();
  const swatch = p.locator('aside[id^="workspace-panel-"] input[type=color]').filter({ has: p.locator('xpath=.') });
  const barrierSwatch = p.locator('aside[id^="workspace-panel-"] input[type=color]').last();
  await barrierSwatch.fill('#33ddff');
  await p.waitForTimeout(600);
});
c = await colours();
L.observe('After changing the shared barrier colour: type colour ' + c.typeColour + '; barriers ' + JSON.stringify(c.barriers) + '; notice "' + c.notice + '".');
note('Shared colour changed', r.screenshot, c);

r = await L.step('Undo the shared colour change', 'The previous shared colour returns', p => L.click(btn('Undo')));
c = await colours();
L.observe('After undo: type colour ' + c.typeColour + '; barriers ' + JSON.stringify(c.barriers) + '; notice "' + c.notice + '".');
note('Undo shared colour', r.screenshot, c);

r = await L.step('Use the Use type color control on the custom barrier', 'The custom override is dropped', async p => {
  await h.ensurePanel('Structures panel');
  const onBoard = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'On board' }).first();
  if (await onBoard.count()) { await L.click(onBoard); await p.waitForTimeout(300); }
  const row = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: firstBarrier.name }).first();
  await L.click(row);
  await p.waitForTimeout(350);
  const useType = p.getByRole('button', { name: 'Use type color', exact: true });
  const pf = await h.probe(useType);
  if (pf.count === 1 && pf.visible) { await L.click(useType); await p.waitForTimeout(500); }
});
c = await colours();
L.observe('After Use type color: barriers ' + JSON.stringify(c.barriers) + '; shared type colour ' + c.typeColour + '; notice "' + c.notice + '".');
note('Use type colour', r.screenshot, c);

out.final = c;
out.diagnostics = L.active.errors;
return out;
