// Read-only locator pre-flight for the M07-04 re-run.
// Starts no mission and records no interaction, so a wrong guess here cannot
// burn a mission ID the way ensurePanel('Structures') just did.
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
const openDimensions = async () => {
  const open = await P.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  report.notes.push('Dimensions details open: ' + open);
  if (open === false) await click(P.getByText('Dimensions & appearance', { exact: true }));
};

// 1. Open the Structures panel using the name that worked in an earlier mission.
try { await h.ensurePanel('Structures panel'); report.notes.push('ensurePanel("Structures panel") ok'); }
catch (e) { report.notes.push('ensurePanel failed: ' + String(e && e.message ? e.message : e)); }
await P.waitForTimeout(400);
await probe('panel aside', P.locator('aside[id^="workspace-panel-"]'));

// 2. Switch to the On board tab and confirm every row I intend to click.
const onBoard = panelButton('On board');
await probe('On board tab', onBoard);
await click(onBoard);
for (const name of ['Building 03', 'Woods 01', 'Building 01', 'Roads 02', 'Container 01']) {
  await probe('row: ' + name, panelButton(name));
}

// 3. Select a building and confirm the inspector fields.
await click(panelButton('Building 03'));
await openDimensions();
await probe('field Footprint width', P.getByLabel('Footprint width'));
await probe('field Footprint depth', P.getByLabel('Footprint depth'));
await probe('inspector select', P.locator('.inspector select'));
report.buildingFields = await P.evaluate(() => [...document.querySelectorAll('.inspector input')].map(i => i.getAttribute('aria-label')).filter(Boolean));

// 4. Select the woods and confirm the diameter field replaces the depth field.
await click(panelButton('Woods 01'));
await openDimensions();
await probe('field Woods diameter', P.getByLabel('Woods diameter'));
await probe('field Footprint depth on woods (expect 0)', P.getByLabel('Footprint depth'));
report.woodsFields = await P.evaluate(() => [...document.querySelectorAll('.inspector input')].map(i => i.getAttribute('aria-label')).filter(Boolean));

// 5. Controls used by the run.
await probe('Toggle grid snapping', P.getByRole('button', { name: 'Toggle grid snapping' }));
await probe('Undo', P.getByRole('button', { name: 'Undo', exact: true }));

// 6. Selecting Roads 02 must reach the road, not Building 01 sitting on top of it.
await click(panelButton('Roads 02'));
await openDimensions();
report.roadSelection = await P.evaluate(() => {
  const sel = document.querySelector('.inspector select');
  const name = document.querySelector('.inspector .popup-name')?.textContent ?? null;
  return { name, selectValue: sel ? sel.value : null, selectText: sel ? sel.options[sel.selectedIndex]?.text : null };
});

const required = ['panel aside', 'On board tab', 'row: Building 03', 'row: Woods 01', 'row: Building 01', 'row: Roads 02', 'row: Container 01',
  'field Footprint width', 'inspector select', 'field Woods diameter', 'Toggle grid snapping', 'Undo'];
report.ok = required.every(l => { const c = report.checks.find(x => x.label === l); return c && c.count === 1 && c.visible; })
  && (report.checks.find(x => x.label === 'field Footprint depth on woods (expect 0)')?.count === 0)
  && report.roadSelection?.selectValue === 'road';
report.missionState = { active: L.active ? L.active.id : null, interactions: L.active ? L.active.interactions.length : 0, errored: L.active ? L.active.interactions.filter(s => s.error).map(s => ({ number: s.number, label: s.label, error: s.error, after: s.after ?? null })) : [] };
return report;
