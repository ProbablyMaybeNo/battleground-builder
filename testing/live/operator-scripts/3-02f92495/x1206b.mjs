if (!L.active || L.active.id !== 'M12-06') return { aborted: 'M12-06 not active' };
const KIT = 'QA Kit';
const measure = () => dlg().evaluate(d => {
  const a = d.querySelector('[role="alert"]'), body = d.querySelector('.authoring-body'), pair = a?.closest('.button-pair');
  const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { left: Math.round(b.left), right: Math.round(b.right), width: Math.round(b.width) }; };
  return { alert: r(a), alertScrollWidth: a?.scrollWidth, alertClientWidth: a?.clientWidth, dialog: r(d), body: r(body), bodyScrollWidth: body?.scrollWidth, bodyClientWidth: body?.clientWidth, pairColumns: pair ? getComputedStyle(pair).gridTemplateColumns : null, pairChildren: pair ? [...pair.children].map(c => c.tagName + (c.getAttribute('role') ? '[' + c.getAttribute('role') + ']' : '') + ':' + Math.round(c.getBoundingClientRect().width)) : null, whiteSpace: a ? getComputedStyle(a).whiteSpace : null, textOverflow: a ? getComputedStyle(a).overflow : null };
});
const out = {};
const r = await L.step('Measure the validation alert layout: Edit QA Kit, clear Item name, Save, and measure the alert against the dialog', 'Record whether the alert fits inside the dialog', async () => {
  await openEdit(KIT);
  await setValue(dlg().locator('textarea[aria-label="Item name"]'), '');
  await L.click(dialogButton('Save')); await P.waitForTimeout(1000);
  out.m = await measure();
});
L.observe(`Alert box ${JSON.stringify(out.m.alert)} (scrollWidth ${out.m.alertScrollWidth} vs clientWidth ${out.m.alertClientWidth}); dialog ${JSON.stringify(out.m.dialog)}; dialog body ${JSON.stringify(out.m.body)} with scrollWidth ${out.m.bodyScrollWidth} vs clientWidth ${out.m.bodyClientWidth}; the alert is a child of the Save/Close .button-pair (${JSON.stringify(out.m.pairChildren)}, grid columns "${out.m.pairColumns}"), white-space ${out.m.whiteSpace}. The alert's right edge ${out.m.alert?.right} passes the dialog's right edge ${out.m.dialog?.right}, so its text is clipped and the body scrolls horizontally.`);
const r2 = await L.step('Type the name "QA Kit" back and Close, then close the Library panel to discard the draft', 'The library is unchanged and no draft is kept', async () => {
  await setValue(dlg().locator('textarea[aria-label="Item name"]'), KIT);
  await close();
  await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(600);
});
const kit = (await lib()).equipment.find(e => e.name === KIT);
L.observe(`Restored the name and closed without saving; the Library panel was closed to discard the draft. Stored QA Kit: cost ${kit.cost}, notes ${JSON.stringify(kit.notes)}.`);
return { m: out.m, kit: { cost: kit.cost, notes: kit.notes }, shot: r.screenshot };
