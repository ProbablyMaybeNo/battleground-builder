const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [], attempts: [] };
const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    structures: b.structures.length,
    latest: b.structures.length ? (() => { const s = b.structures[b.structures.length - 1]; return { name: s.name, x: s.x, y: s.y, parts: JSON.stringify(s.parts) }; })() : null,
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    readouts: document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null,
  };
});
const pickType = async (name) => {
  await h.typesTab();
  const loc = P.locator('aside[id^="workspace-panel-"] button[aria-pressed]').filter({ hasText: name }).first();
  const pf = await h.probe(loc);
  if (pf.count === 1 && pf.visible) await L.click(loc);
  return pf;
};

const cal = await coords.calibrate(P);
out.calibration = cal ? await coords.verify(P, cal, 18, 18) : null;
await pickType('Building');

// The previous attempt was clamped to the board edge and therefore placed a valid
// 2 x 2 structure. Start and finish the drag beyond the board so clamping cannot
// rescue it into a legal placement.
const before = await board();
let r = await L.step('Right-drag entirely beyond the board edge, starting and ending off the board', 'A placement that cannot be clamped into the board is refused', async p => {
  await p.mouse.move(1150, 200, { steps: 10 });
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(1210, 250, { steps: 12 });
  await p.waitForTimeout(350);
  await p.mouse.up({ button: 'right' });
  await p.waitForTimeout(600);
});
let after = await board();
out.attempts.push({ case: 'wholly off board', before: before.structures, after: after.structures, notice: after.notice, latest: after.latest });
L.observe('CORRECTION to interaction 2: that attempt was clamped to the board edge and placed a valid 2 x 2 Building 08 at x 34, y 34 on a 36 x 36 board, so it never tested an out-of-bounds placement. Starting and ending the drag beyond the board: structures ' + before.structures + ' before, ' + after.structures + ' after; newest "' + (after.latest ? after.latest.name : 'none') + '"; notice "' + after.notice + '"; readouts "' + after.readouts + '".');
out.steps.push({ label: 'Wholly off-board drag', shot: r.screenshot, before: before.structures, after: after.structures, notice: after.notice });

// Remove the clamped Building 08 so the board returns to its pre-bounds-test state.
const beforeCleanup = await board();
r = await L.step('Select the clamped Building 08 and delete it', 'The board returns to the state before the bounds test', async p => {
  await h.ensurePanel('Structures panel');
  const onBoard = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'On board' }).first();
  if (await onBoard.count()) { await L.click(onBoard); await p.waitForTimeout(300); }
  const row = p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'Building 08' }).first();
  const pf = await h.probe(row);
  if (pf.count === 1 && pf.visible) {
    await L.click(row);
    await p.waitForTimeout(350);
    const del = p.getByRole('button', { name: 'Delete', exact: true });
    if (await del.count()) { await del.click(); await p.waitForTimeout(500); }
  }
});
after = await board();
L.observe('After removing the clamped Building 08: structures ' + beforeCleanup.structures + ' before, ' + after.structures + ' after; notice "' + after.notice + '"; readouts "' + after.readouts + '".');
out.steps.push({ label: 'Remove clamped building', shot: r.screenshot, after: after.structures, notice: after.notice });

out.final = after;
out.diagnostics = L.active.errors;
return out;
