// Read-only locator pre-flight for M07-06 and its element setup.
// Starts no mission and records no interaction. It DOES place nothing: the
// element buttons are probed but never pressed, so the board is unchanged.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const report = { checks: [], notes: [] };

const probe = async (label, locator) => {
  let r;
  try {
    const n = await locator.count();
    r = { label, count: n, visible: n >= 1 ? await locator.first().isVisible() : false };
  } catch (e) { r = { label, error: String(e && e.message ? e.message : e) }; }
  report.checks.push(r);
  return r;
};
const click = async (locator) => { try { await locator.first().click({ timeout: 4000 }); await P.waitForTimeout(350); return true; } catch (e) { report.notes.push('click failed: ' + String(e && e.message ? e.message : e)); return false; } };
const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();

try { await h.ensurePanel('Structures panel'); report.notes.push('ensurePanel("Structures panel") ok'); }
catch (e) { report.notes.push('ensurePanel failed: ' + String(e && e.message ? e.message : e)); }
await P.waitForTimeout(400);
const onBoard = panelButton('On board');
if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') await click(onBoard);

// Select the host building and confirm the element controls.
await click(panelButton('Building 03'));
await P.waitForTimeout(400);
await probe('element button: Doorway', P.locator('.inspector button').filter({ hasText: 'Doorway' }));
await probe('element button: Window', P.locator('.inspector button').filter({ hasText: 'Window' }));
await probe('element button: Access point', P.locator('.inspector button').filter({ hasText: 'Access point' }));
await probe('Exterior edges tab', P.locator('.inspector button').filter({ hasText: 'Exterior edges' }));
await probe('floor tab 1', P.getByRole('button', { name: 'Select floor 1' }));
await probe('Total floors field', P.getByLabel('Total floors'));

// The leader line: one structure is selected, so it must be drawn and visible.
report.leader = await P.evaluate(() => {
  const svg = document.querySelector('svg.inspector-leader');
  const path = svg?.querySelector('path');
  const dot = svg?.querySelector('circle');
  return {
    svgPresent: !!svg,
    d: path?.getAttribute('d') ?? null,
    pathVisibility: path?.style.visibility ?? null,
    dotVisibility: dot?.style.visibility ?? null,
    cx: dot?.getAttribute('cx') ?? null,
    cy: dot?.getAttribute('cy') ?? null,
  };
});
report.summary = await P.evaluate(() => ({
  name: document.querySelector('.inspector .popup-name')?.textContent ?? null,
  summary: document.querySelector('.inspector .popup-summary')?.textContent ?? null,
  attachmentTarget: document.querySelector('.inspector .attachment-target')?.textContent ?? null,
  modeBadge: document.querySelector('.mode-badge')?.textContent ?? null,
  hasAttachedElements: [...document.querySelectorAll('.inspector summary')].some(s => /Attached elements/.test(s.textContent || '')),
}));
report.board = await P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return { elements: b.elements.length, structures: b.structures.length, snap: b.grid.snap };
});

const required = ['element button: Doorway', 'element button: Window', 'Exterior edges tab', 'Total floors field'];
report.ok = required.every(l => { const c = report.checks.find(x => x.label === l); return c && c.count === 1 && c.visible; })
  && report.leader.svgPresent && !!report.leader.d && report.leader.pathVisibility !== 'hidden';
report.missionState = { active: L.active ? L.active.id : null };
return report;
