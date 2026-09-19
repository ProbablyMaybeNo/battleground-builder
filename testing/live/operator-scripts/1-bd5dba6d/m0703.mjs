ctx.live.startMission('M07-03');
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [], moves: [] };
const btn = (name) => P.getByRole('button', { name, exact: true });

const posOf = (name) => P.evaluate((n) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === n);
  return s ? { name: s.name, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d } : null;
}, name);
const allPositions = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return b.structures.map(s => s.name + '@' + s.x + ',' + s.y).sort().join('|');
});
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  snap: (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/SNAP\s+(\w+)/)?.[1] ?? null,
  inspector: document.querySelector('.inspector') ? 'open' : 'none',
  count: (() => { const t = (document.querySelector('.inspector')?.textContent || '').replace(/\s+/g, ' '); const m = t.match(/(\d+)\s+objects selected/); return m ? Number(m[1]) : (document.querySelector('.inspector') ? 1 : 0); })(),
}));
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) { out.aborted = 'calibration not verified; no steps run'; return out; }

// Building 03 is a small 2x1 at 31,8 with clear space around it - safe to drag.
const subject = 'Building 03';
const before = await posOf(subject);
out.subject = before;

let r = await L.step('Select the test structure and drag it to a clear cell', 'The structure moves to the drop position', async p => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  const from = coords.screenFor(cal, Math.floor(before.x + before.w / 2), Math.floor(before.y + before.d / 2));
  await p.mouse.move(from.sx, from.sy, { steps: 10 });
  await p.mouse.click(from.sx, from.sy);
  await p.waitForTimeout(350);
  const to = coords.screenFor(cal, 30, 16);
  await p.mouse.move(from.sx, from.sy, { steps: 6 });
  await p.mouse.down();
  await p.mouse.move(to.sx, to.sy, { steps: 18 });
  await p.waitForTimeout(300);
  await p.mouse.up();
  await p.waitForTimeout(600);
});
let after = await posOf(subject);
let u = await ui();
out.moves.push({ case: 'drag to clear cell', from: before, to: after, notice: u.notice });
L.observe('Dragged ' + subject + ' from x ' + before.x + ', y ' + before.y + ' towards board cell 30,16: it now sits at x ' + after.x + ', y ' + after.y + '; notice "' + u.notice + '"; inspector ' + u.inspector + '.');
note('Drag to clear cell', r.screenshot, { before, after, ui: u });

const beforeInvalid = await posOf(subject);
const allBefore = await allPositions();
r = await L.step('Drag the structure onto an occupied cell', 'The move is refused and the structure stays put', async p => {
  const from = coords.screenFor(cal, Math.floor(beforeInvalid.x + beforeInvalid.w / 2), Math.floor(beforeInvalid.y + beforeInvalid.d / 2));
  const onto = coords.screenFor(cal, 6, 10);
  await p.mouse.move(from.sx, from.sy, { steps: 8 });
  await p.mouse.down();
  await p.mouse.move(onto.sx, onto.sy, { steps: 18 });
  await p.waitForTimeout(400);
  await p.mouse.up();
  await p.waitForTimeout(600);
});
after = await posOf(subject);
u = await ui();
out.moves.push({ case: 'drag onto occupied', from: beforeInvalid, to: after, notice: u.notice, boardUnchanged: (await allPositions()) === allBefore });
L.observe('Dragged ' + subject + ' onto Building 01 at cell 6,10: it is at x ' + after.x + ', y ' + after.y + ' (was x ' + beforeInvalid.x + ', y ' + beforeInvalid.y + '); notice "' + u.notice + '".');
note('Drag onto occupied', r.screenshot, { before: beforeInvalid, after, ui: u });

const beforeNudge = await posOf(subject);
r = await L.step('Nudge the selected structure with the arrow keys, snapping on', 'Each press moves it one inch', async p => {
  await p.mouse.move(760, 500, { steps: 6 });
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(350);
  await p.keyboard.press('ArrowDown');
  await p.waitForTimeout(400);
});
after = await posOf(subject);
u = await ui();
out.moves.push({ case: 'arrow nudge snap on', from: beforeNudge, to: after, snap: u.snap });
L.observe('Arrow nudge with SNAP ' + u.snap + ': ' + subject + ' moved from x ' + beforeNudge.x + ', y ' + beforeNudge.y + ' to x ' + after.x + ', y ' + after.y + ' (expected one inch per press).');
note('Arrow nudge snap on', r.screenshot, { before: beforeNudge, after, ui: u });

const beforeQuarter = await posOf(subject);
r = await L.step('Turn snapping off and nudge again', 'Each press moves it a quarter inch', async p => {
  await L.click(p.getByRole('button', { name: 'Toggle grid snapping' }));
  await p.waitForTimeout(400);
  await p.mouse.move(760, 500, { steps: 6 });
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(350);
});
after = await posOf(subject);
u = await ui();
out.moves.push({ case: 'arrow nudge snap off', from: beforeQuarter, to: after, snap: u.snap });
L.observe('Arrow nudge with SNAP ' + u.snap + ': moved from x ' + beforeQuarter.x + ' to x ' + after.x + ' (delta ' + Math.round((after.x - beforeQuarter.x) * 100) / 100 + ').');
note('Arrow nudge snap off', r.screenshot, { before: beforeQuarter, after, ui: u });

r = await L.step('Restore snapping and set the position with the inspector fields', 'The structure moves to the typed coordinates', async p => {
  await L.click(p.getByRole('button', { name: 'Toggle grid snapping' }));
  await p.waitForTimeout(350);
  const summary = p.getByText('Dimensions & appearance', { exact: true });
  const open = await p.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (open === false && await summary.count()) { await L.click(summary); await p.waitForTimeout(300); }
  const fx = p.getByLabel('Position X');
  await L.click(fx); await fx.fill('29'); await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  const fy = p.getByLabel('Position Y');
  await L.click(fy); await fy.fill('19'); await p.keyboard.press('Enter');
  await p.waitForTimeout(500);
});
after = await posOf(subject);
u = await ui();
out.moves.push({ case: 'position fields', to: after, notice: u.notice });
L.observe('Typed Position X 29 and Y 19: ' + subject + ' is now at x ' + after.x + ', y ' + after.y + '; notice "' + u.notice + '".');
note('Position fields', r.screenshot, { after, ui: u });

const groupBefore = await allPositions();
r = await L.step('Select several structures and apply a group offset', 'Every selected structure moves together', async p => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  const c1 = coords.screenFor(cal, 0, 4);
  const c2 = coords.screenFor(cal, 22, 13);
  await p.mouse.move(c1.sx, c1.sy, { steps: 8 });
  await p.mouse.down();
  await p.mouse.move(c2.sx, c2.sy, { steps: 18 });
  await p.waitForTimeout(300);
  await p.mouse.up();
  await p.waitForTimeout(500);
  const ox = p.getByLabel('Offset X');
  if (await ox.count()) { await L.click(ox); await ox.fill('1'); await p.keyboard.press('Tab'); }
  const oy = p.getByLabel('Offset Y');
  if (await oy.count()) { await L.click(oy); await oy.fill('1'); await p.keyboard.press('Tab'); }
  await p.waitForTimeout(250);
  const apply = p.getByRole('button', { name: 'Apply movement', exact: true });
  if (await apply.count()) { await L.click(apply); await p.waitForTimeout(700); }
});
u = await ui();
const groupAfter = await allPositions();
const moved = await P.evaluate((prev) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const before = Object.fromEntries(prev.split('|').map(s => { const [n, p2] = s.split('@'); return [n, p2]; }));
  return b.structures.filter(s => before[s.name] !== (s.x + ',' + s.y)).map(s => s.name + ': ' + before[s.name] + ' -> ' + s.x + ',' + s.y);
}, groupBefore);
out.groupMove = { selection: u.count, moved };
L.observe('Applied a 1 by 1 inch group offset to a ' + u.count + '-object selection: ' + moved.length + ' structures moved (' + moved.join('; ') + '); notice "' + u.notice + '".');
note('Group offset', r.screenshot, { ui: u, moved });

out.final = { positions: groupAfter === groupBefore ? 'unchanged' : 'changed', subject: await posOf(subject) };
out.diagnostics = L.active.errors;
return out;
