if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const water = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.structures.filter(s => s.type === 'water').map(s => s.name + '@' + s.x + ',' + s.y + ' ' + s.parts.map(p => p.w + 'x' + p.d).join(';')); });
const scoutBase = () => P.evaluate(() => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); const p = g.result.document.profiles.find(x => x.name === 'Alpha Scout'); resolve(p ? p.baseDiameter : null); }; }; }));
L.startMission('M23-02');
await L.step('Recorded setup: press "Back to board editor" to leave the live battle', 'The board editor is shown', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.brand = await P.evaluate(() => document.querySelector('header small')?.textContent);
});
L.observe(`After leaving: brand "${out.brand}".`);
await L.step('Recorded setup: Library > Units > Edit Alpha Scout, set Base diameter 1.4 (so base radius 0.7 + 0.06 clearance exceeds the 0.707 in corner distance) and Save', 'Alpha Scout has a 1.4 in base, as in the original D5 case', async () => {
  await h.ensurePanel('Library panel'); await P.waitForTimeout(700);
  const u = P.locator('nav[aria-label="Library categories"] button').filter({ hasText: /^Units/ }); if ((await u.count()) === 1) await press(u);
  await press(P.locator('button[aria-label="Edit Alpha Scout"]')); await P.waitForTimeout(800);
  const d = dlg().locator('details').filter({ has: P.locator('summary', { hasText: /^Token appearance$/ }) });
  if ((await d.count()) === 1 && !(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); }
  const f = dlg().locator('input[aria-label="Base diameter"]');
  if ((await f.count()) === 1 && await f.isVisible()) { await L.click(f); await P.keyboard.press('Control+A'); await P.keyboard.type('1.4', { delay: 60 }); await P.keyboard.press('Tab'); await P.waitForTimeout(300); }
  out.saveDlg = await press(dlg().locator('.button-pair button', { hasText: /^Save$/ })); await P.waitForTimeout(900);
  out.base = await scoutBase();
  await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(300);
});
L.observe(`Alpha Scout base diameter is now ${JSON.stringify(out.base)} (Save ${out.saveDlg}).`);
await L.step('Recorded setup: Structures > On board, select "Test Rivers / lakes", open "Dimensions & appearance" and set Position X 31, Y 23', 'The 2 × 2 water feature sits at 31,23, in view beside the Battle panel', async () => {
  await h.ensurePanel('Structures panel'); await P.waitForTimeout(700);
  await press(bp().locator('button', { hasText: /^On board/ }));
  await press(bp().locator('button', { hasText: /^Test Rivers \/ lakes/ })); await P.waitForTimeout(700);
  await openSummaryIn(P.locator('body'), 'Dimensions & appearance');
  const x = P.locator('input[aria-label="Position X"]'), y = P.locator('input[aria-label="Position Y"]');
  out.fields = { x: await h.probe(x), y: await h.probe(y) };
  if (out.fields.x.visible) await setValue(x, 31);
  if (out.fields.y.visible) await setValue(y, 23);
  out.water = await water();
  await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(300);
});
L.observe(`Position fields ${JSON.stringify(out.fields)}; water now ${JSON.stringify(out.water)}.`);
out.errors = L.active.errors;
return out;
