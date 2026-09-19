// Read-only locator pre-flight for M08-01 (join buildings).
// Starts no mission, builds nothing, commits nothing. It only selects existing
// structures and reads what the inspector offers for a multi-selection.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const report = { checks: [], notes: [] };

const probe = async (label, locator) => {
  let r;
  try {
    const n = await locator.count();
    r = { label, count: n, visible: n >= 1 ? await locator.first().isVisible() : false,
      disabled: n >= 1 ? await locator.first().isDisabled().catch(() => null) : null };
  } catch (e) { r = { label, error: String(e && e.message ? e.message : e) }; }
  report.checks.push(r);
  return r;
};
const click = async (locator, opts = {}) => { try { await locator.first().click({ timeout: 4000, ...opts }); await P.waitForTimeout(350); return true; } catch (e) { report.notes.push('click failed: ' + String(e && e.message ? e.message : e)); return false; } };
const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();

try { await h.ensurePanel('Structures panel'); report.notes.push('ensurePanel ok'); }
catch (e) { report.notes.push('ensurePanel failed: ' + String(e && e.message ? e.message : e)); }
await P.waitForTimeout(400);
const onBoard = panelButton('On board');
if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') await click(onBoard);

// Single building: Join must not be offered at all (MultiProperties only renders
// for a multi-selection), and the type buttons live on the other tab.
await click(panelButton('Building 02'));
await P.waitForTimeout(400);
report.single = await P.evaluate(() => ({
  name: document.querySelector('.inspector .popup-name')?.textContent ?? null,
  hasJoin: [...document.querySelectorAll('.inspector button')].some(b => /Join buildings/.test(b.textContent || '')),
  hazard: document.querySelector('.inspector .hazard-note')?.textContent ?? null,
}));

// Shift-click a second building in the panel list to build a multi-selection.
await click(panelButton('Building 03'), { modifiers: ['Shift'] });
await P.waitForTimeout(500);
await probe('Join buildings button', P.locator('.inspector button').filter({ hasText: 'Join buildings' }));
await probe('Apply movement', P.locator('.inspector button').filter({ hasText: 'Apply movement' }));
await probe('Offset X', P.getByLabel('Offset X'));
await probe('Group floor count', P.getByLabel('Group floor count'));
report.multi = await P.evaluate(() => ({
  hint: document.querySelector('.inspector .hint')?.textContent ?? null,
  hazard: document.querySelector('.inspector .hazard-note')?.textContent ?? null,
  joinTitle: [...document.querySelectorAll('.inspector button')].find(b => /Join buildings/.test(b.textContent || ''))?.getAttribute('title') ?? null,
  joinDisabled: [...document.querySelectorAll('.inspector button')].find(b => /Join buildings/.test(b.textContent || ''))?.disabled ?? null,
  setFloorsLabel: [...document.querySelectorAll('.inspector button')].find(b => /Set \d+ structures/.test(b.textContent || ''))?.textContent ?? null,
  // Scope to the entity list: the "On board" tab button also carries
  // aria-pressed="true", which inflated this count on the first run.
  pressedRows: [...document.querySelectorAll('aside[id^="workspace-panel-"] .entity-list button[aria-pressed="true"]')].map(b => (b.textContent || '').trim()),
}));

// Build-mode controls needed to construct the join layouts.
await probe('Build mode button', P.getByRole('button', { name: 'Build', exact: false }).first());
await probe('Structure types tab', panelButton('Structure types'));
report.modeBadge = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());

report.board = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return { structures: b.structures.length, elements: b.elements.length, snap: b.grid.snap,
    camera: (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').replace(/\s+/g, ' ').trim() };
});
report.missionState = { active: L.active ? L.active.id : null };
const required = ['Join buildings button', 'Apply movement', 'Offset X', 'Group floor count', 'Structure types tab'];
report.ok = required.every(l => { const c = report.checks.find(x => x.label === l); return c && c.count === 1 && c.visible; })
  && report.single.hasJoin === false && report.multi.pressedRows.length === 2;
return report;
