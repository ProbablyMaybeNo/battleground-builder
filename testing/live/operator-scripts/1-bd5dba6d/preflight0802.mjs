// Read-only locator pre-flight for M08-02 (multi-select actions).
// Starts no mission, places nothing, commits nothing: it only selects existing
// structures and reads what the Objects panel and the footer offer.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const report = { checks: [], notes: [] };

const probe = async (label, locator) => {
  let r;
  try {
    const n = await locator.count();
    r = { label, count: n, visible: n >= 1 ? await locator.first().isVisible() : false,
      disabled: n >= 1 ? await locator.first().isDisabled().catch(() => null) : null,
      text: n >= 1 ? ((await locator.first().textContent().catch(() => '')) || '').trim().slice(0, 60) : null };
  } catch (e) { r = { label, error: String(e && e.message ? e.message : e) }; }
  report.checks.push(r);
  return r;
};
const click = async (locator, opts = {}) => { try { await locator.first().click({ timeout: 4000, ...opts }); await P.waitForTimeout(350); return true; } catch (e) { report.notes.push('click failed: ' + String(e && e.message ? e.message : e)); return false; } };
const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();

// 1. The Objects panel: what marker types exist, and how are they chosen?
try { await h.ensurePanel('Objects panel'); report.notes.push('ensurePanel("Objects panel") ok'); }
catch (e) { report.notes.push('ensurePanel objects failed: ' + String(e && e.message ? e.message : e)); }
await P.waitForTimeout(500);
report.objectsPanel = await P.evaluate(() => {
  const aside = document.querySelector('aside[id^="workspace-panel-"]');
  return {
    id: aside?.id ?? null,
    heading: aside?.querySelector('h2')?.textContent ?? null,
    buttons: [...(aside?.querySelectorAll('button') ?? [])].map(b => ({ text: (b.textContent || '').trim().slice(0, 40), pressed: b.getAttribute('aria-pressed') })).slice(0, 20),
    fields: [...(aside?.querySelectorAll('input') ?? [])].map(i => i.getAttribute('aria-label')).filter(Boolean),
  };
});
report.modeAfterObjects = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());

// Leaving PLACE mode armed silently created stray markers earlier in this
// campaign, so return to SELECT before anything else.
await click(P.getByRole('button', { name: 'Select', exact: false }).first());
await P.waitForTimeout(400);
report.modeAfterReset = await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim());

// 2. The footer actions for a multi-selection.
await h.ensurePanel('Structures panel');
await P.waitForTimeout(300);
const onBoard = panelButton('On board');
if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') await click(onBoard);
await click(panelButton('Building 02'));
await P.waitForTimeout(350);
await click(panelButton('Woods 01'), { modifiers: ['Shift'] });
await P.waitForTimeout(500);

await probe('footer Duplicate', P.locator('.inspector button').filter({ hasText: 'Duplicate' }));
await probe('footer Delete N', P.locator('.inspector button').filter({ hasText: /^Delete \d+/ }));
await probe('Group floor count', P.getByLabel('Group floor count'));
await probe('Set N structures button', P.locator('.inspector button').filter({ hasText: /^Set \d+ structures/ }));
report.mixed = await P.evaluate(() => ({
  hint: document.querySelector('.inspector .hint')?.textContent ?? null,
  hazard: document.querySelector('.inspector .hazard-note')?.textContent ?? null,
  rows: [...document.querySelectorAll('aside[id^="workspace-panel-"] .entity-list button[aria-pressed="true"]')].map(b => (b.textContent || '').trim()),
  buttons: [...document.querySelectorAll('.inspector button')].map(b => (b.textContent || '').trim()).filter(Boolean),
}));

// 3. Elements that setFloors would clamp: Building 01's children sit on floor 2.
report.board = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  return {
    structures: b.structures.length, markers: b.markers.length,
    elements: b.elements.map(e => ({ name: e.name, parent: byId[e.parentId] ?? null, floor: e.floor })),
    multiFloor: b.structures.filter(s => s.floors > 1).map(s => s.name + ':' + s.floors),
  };
});
report.missionState = { active: L.active ? L.active.id : null };
const required = ['footer Duplicate', 'footer Delete N', 'Group floor count', 'Set N structures button'];
report.ok = required.every(l => { const c = report.checks.find(x => x.label === l); return c && c.count === 1 && c.visible; })
  && report.mixed.rows.length === 2 && report.modeAfterReset.startsWith('SELECT');
return report;
