const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (!L.active || L.active.id !== 'M22-02') return { aborted: 'M22-02 not active' };
const out = {};
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const btn = (t) => dlg().locator('.button-pair button', { hasText: new RegExp('^' + t + '$') });
const name = dlg().getByRole('textbox', { name: 'Item name', exact: true });
const notes = dlg().locator('input[aria-label="Item point cost"]');
out.pre = { name: await name.count(), notes: await notes.count(), save: await btn('Save').count() };
if (out.pre.name !== 1 || out.pre.notes !== 1 || out.pre.save !== 1) return { aborted: 'locators', out };
const stored = () => P.evaluate(async () => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); const e = g.result.document.equipment.find(x => x.id === 'example.kit'); resolve({ name: e.name, cost: e.cost }); }; }; }));
const measure = () => P.evaluate(() => {
  const d = document.querySelector('dialog.authoring-dialog[open]'); if (!d) return { dialog: false };
  const a = d.querySelector('[role="alert"]');
  const dr = d.getBoundingClientRect();
  const scrollers = [...d.querySelectorAll('*')].filter(e => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1; }).map(e => ({ cls: e.className, sw: e.scrollWidth, cw: e.clientWidth }));
  const dialogScroll = d.scrollWidth > d.clientWidth + 1 ? { sw: d.scrollWidth, cw: d.clientWidth } : null;
  if (!a) return { dialog: true, alert: null, scrollers, dialogScroll };
  const r = a.getBoundingClientRect(); const cs = getComputedStyle(a);
  return { dialog: true, alert: { text: a.textContent, clientWidth: a.clientWidth, scrollWidth: a.scrollWidth, clientHeight: a.clientHeight, scrollHeight: a.scrollHeight, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], whiteSpace: cs.whiteSpace, focused: document.activeElement === a, insideDialog: r.left >= dr.left && r.right <= dr.right }, dialogRect: [Math.round(dr.left), Math.round(dr.right)], scrollers, dialogScroll, active: document.activeElement?.tagName + ':' + (document.activeElement?.textContent ?? '').slice(0, 50) };
});
out.before = await stored();
await L.step('Edit Field kit: change Item point cost from 5 to 7, clear Item name, then press Save', 'A focused alert shows the whole validation message; the dialog body does not scroll horizontally; the draft is kept', async () => {
  await L.click(notes); await P.keyboard.press('Control+A'); await P.keyboard.type('7'); await P.keyboard.press('Tab');
  await L.click(name); await P.keyboard.press('Control+A'); await P.keyboard.press('Delete'); await P.waitForTimeout(200);
  await L.click(btn('Save')); await P.waitForTimeout(1000);
});
out.eq = await measure();
out.eqDraft = { name: await name.inputValue(), cost: await notes.inputValue() };
out.eqStored = await stored();
L.observe(`Equipment alert: ${JSON.stringify(out.eq.alert)}; dialog ${JSON.stringify(out.eq.dialogRect)}; horizontally scrolling elements inside the dialog ${JSON.stringify(out.eq.scrollers)}; dialog itself ${JSON.stringify(out.eq.dialogScroll)}; active element ${out.eq.active}. Draft kept: name ${JSON.stringify(out.eqDraft.name)}, cost ${JSON.stringify(out.eqDraft.cost)}. Stored item unchanged: ${JSON.stringify(out.eqStored)} (before ${JSON.stringify(out.before)}).`);
await L.step('Type the name "Field kit" back into Item name, then press Close', 'The dialog closes without saving; the stored cost stays 5', async () => {
  await L.click(name); await P.keyboard.type('Field kit', { delay: 30 }); await P.waitForTimeout(200);
  await L.click(btn('Close')); await P.waitForTimeout(700);
});
out.afterClose = { open: await dlg().count(), stored: await stored() };
L.observe(`Closed: open dialogs ${out.afterClose.open}; stored item ${JSON.stringify(out.afterClose.stored)}.`);
out.errors = L.active.errors;
return out;
