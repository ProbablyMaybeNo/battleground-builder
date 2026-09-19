const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [] };
const shapeOf = (name) => P.evaluate((n) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === n);
  return s ? { name: s.name, type: s.type, height: s.height, floors: s.floors, w: s.parts[0].w, d: s.parts[0].d, x: s.x, y: s.y } : null;
}, name);
const typeDefaults = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return Object.fromEntries(Object.entries(b.types || {}).map(([k, v]) => [k, v.height]));
});
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  heightField: [...document.querySelectorAll('.inspector input')].find(i => (i.getAttribute('aria-label') || '') === 'Height')?.value ?? null,
}));

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) { out.aborted = 'calibration not verified'; return out; }
out.typeDefaults = await typeDefaults();

// Does changing type carry the stored height, or adopt the new type default?
// Test on a structure whose height has never been edited: Container 01 (default 2").
const subject = 'Container 01';
const before = await shapeOf(subject);
out.before = before;

let r = await L.step('Select an unedited structure and change its type to Wall', 'Record whether the height adopts the new type default', async p => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  const pt = coords.screenFor(cal, Math.floor(before.x + before.w / 2), Math.floor(before.y + before.d / 2));
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.waitForTimeout(400);
  const open = await p.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (open === false) { await L.click(p.locator('.inspector summary').filter({ hasText: 'Dimensions' }).first()); await p.waitForTimeout(300); }
  const sel = p.locator('.inspector select').first();
  if (await sel.count()) { await sel.selectOption({ label: 'Wall' }); await p.waitForTimeout(700); }
});
const after = await shapeOf(subject);
const u = await ui();
L.observe('Type-change height rule: ' + subject + ' was type ' + before.type + ' height ' + before.height + ' and is now type ' + after.type + ' height ' + after.height + '. Board type defaults are ' + JSON.stringify(out.typeDefaults) + ', so the wall default is ' + out.typeDefaults.wall + '. Height field shows "' + u.heightField + '"; notice "' + u.notice + '".');
out.steps.push({ label: 'Type change on unedited structure', shot: r.screenshot, before, after, heightField: u.heightField });

r = await L.step('Undo the type change', 'The structure returns to its original type and height', async p => {
  await L.click(p.getByRole('button', { name: 'Undo', exact: true }));
  await p.waitForTimeout(600);
});
const restored = await shapeOf(subject);
L.observe('After undo: type ' + restored.type + ', height ' + restored.height + ' (was ' + before.type + ', ' + before.height + ' before the change).');
out.steps.push({ label: 'Undo', shot: r.screenshot, restored });

out.final = restored;
out.diagnostics = L.active.errors;
return out;
