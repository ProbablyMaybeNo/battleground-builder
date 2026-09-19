// Read-only locator pre-flight for M08-05 (delete).
// Starts no mission and commits nothing. It arms interior element mode only to
// read the controls, then presses Escape to cancel without placing anything.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const report = { checks: [], notes: [] };

const probe = async (label, locator) => {
  let r;
  try {
    const n = await locator.count();
    r = { label, count: n, visible: n >= 1 ? await locator.first().isVisible() : false,
      text: n >= 1 ? ((await locator.first().textContent().catch(() => '')) || '').trim().slice(0, 40) : null };
  } catch (e) { r = { label, error: String(e && e.message ? e.message : e) }; }
  report.checks.push(r);
  return r;
};
const click = async (locator, opts = {}) => { try { await locator.first().click({ timeout: 4000, ...opts }); await P.waitForTimeout(350); return true; } catch (e) { report.notes.push('click failed: ' + String(e && e.message ? e.message : e)); return false; } };
const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const state = () => P.evaluate(() => ({
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  camera: (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null,
  inspector: document.querySelector('.inspector') ? (document.querySelector('.inspector .panel-header h2')?.textContent ?? 'open') : 'none',
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  hint: document.querySelector('.inspector .hint')?.textContent ?? null,
}));

// The reload at the end of M08-04 left the camera in ISO; coordinate work needs TOP.
report.cameraBefore = (await state()).camera;
if (report.cameraBefore !== 'TOP') {
  try { await h.ensurePanel('Camera panel'); await P.waitForTimeout(400); } catch (e) { report.notes.push('camera panel: ' + String(e && e.message ? e.message : e)); }
  await click(P.getByRole('button', { name: 'Top down', exact: true }));
  await P.waitForTimeout(700);
}
report.cameraAfter = (await state()).camera;

// Calibration only matters if the camera is top-down.
if (report.cameraAfter === 'TOP') {
  const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
  report.calibration = check;
  report.canCalibrate = !!cal;
} else { report.calibration = { ok: false, reason: 'camera is ' + report.cameraAfter }; report.canCalibrate = false; }

// Select a building and read the element controls, including interior placement.
await h.ensurePanel('Structures panel');
await P.waitForTimeout(300);
const onBoard = panelButton('On board');
if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') await click(onBoard);
await click(panelButton('Building 01'));
await P.waitForTimeout(400);

await probe('Exterior edges tab', P.locator('.inspector button').filter({ hasText: 'Exterior edges' }));
await probe('Inside building tab', P.locator('.inspector button').filter({ hasText: 'Inside building' }));
await probe('element button: Wall', P.locator('.inspector button').filter({ hasText: /^\+?\s*Wall$/ }));
await probe('inspector Delete', P.locator('.inspector button').filter({ hasText: /^Delete/ }));
await probe('Attached elements disclosure', P.locator('.inspector summary').filter({ hasText: 'Attached elements' }));

// Arm interior wall placement, read its controls, then cancel with Escape.
await click(P.locator('.inspector button').filter({ hasText: 'Inside building' }).first());
await P.waitForTimeout(400);
report.afterInsideTab = await state();
await click(P.locator('.inspector button').filter({ hasText: /^\+?\s*Wall$/ }).first());
await P.waitForTimeout(500);
report.armed = await state();
await probe('Rotate 90 control', P.locator('.inspector button').filter({ hasText: 'Rotate 90' }));
await probe('Element length field', P.getByLabel('Element length'));
await P.keyboard.press('Escape');
await P.waitForTimeout(500);
report.afterEscape = await state();

// Put the placement mode back to exterior edges so later missions start clean.
await click(P.locator('.inspector button').filter({ hasText: 'Exterior edges' }).first());
await P.waitForTimeout(300);
report.restored = await state();

report.board = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  return {
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
    elements: b.elements.map(e => ({ name: e.name, parent: byId[e.parentId] ?? null, placement: e.placement ?? 'edge', wallId: e.wallId ?? null, floor: e.floor })),
    building01: (() => { const s = b.structures.find(x => x.name === 'Building 01'); return s ? { x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, floors: s.floors } : null; })(),
    deletable: b.structures.filter(s => s.type === 'building' && !b.elements.some(e => e.parentId === s.id)).map(s => s.name).slice(0, 6),
  };
});
report.missionState = { active: L.active ? L.active.id : null };
const required = ['Exterior edges tab', 'Inside building tab', 'element button: Wall', 'inspector Delete', 'Rotate 90 control', 'Element length field'];
report.ok = required.every(l => { const c = report.checks.find(x => x.label === l); return c && c.count === 1 && c.visible; })
  && report.canCalibrate && report.afterEscape.modeBadge.startsWith('SELECT');
return report;
