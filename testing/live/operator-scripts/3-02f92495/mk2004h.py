s = open('m2004g.mjs', encoding='utf8').read()
a = "L.active.interactions.length !== 8) return { aborted: 'M20-04 not at interaction 8'"
assert a in s
s = s.replace(a, "L.active.interactions.length !== 9) return { aborted: 'M20-04 not at interaction 9'", 1)
anchor = "const c5 = {};"
assert anchor in s
edit = r"""// Interaction 10: Start refused "Invalid battle runtime: Health must support zero and positive values." because Designer Vigour
// was authored 1-10. Edit it to 0-10 through the Library (a setup snapshots the library at Begin setup, so setup is redone next).
const c4b = {};
await L.step('Back to board editor (leaving the setup); Library panel > Stats > Edit Designer Vigour: Minimum 0; Save', 'The authored stat can serve as a health stat (it supports zero)', async () => {
  const back1 = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back1.count(); i++) if (await back1.nth(i).isVisible()) { await L.click(back1.nth(i)); await P.waitForTimeout(1000); break; }
  c4b.left = await brand();
  await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
  c4b.stats = await gBtn(cat('Stats'));
  c4b.edit = await gBtn(P.locator('button[aria-label="Edit Designer Vigour"]')); await P.waitForTimeout(400);
  const dd = P.locator('dialog.authoring-dialog[open]');
  c4b.min = await gFill(dd.locator('input[aria-label="Minimum"]'), 0);
  c4b.save = await gBtn(dialogButton('Save')); await P.waitForTimeout(600);
  c4b.alert = await P.evaluate(() => document.querySelector('dialog.authoring-dialog[open] [role="alert"]')?.textContent ?? null);
  if ((await dd.count()) === 1) c4b.close = await gBtn(dialogButton('Close'));
  const doc = await lib(); const st = doc.stats.find(x => x.name === 'Designer Vigour'); c4b.stored = st ? st.min + '–' + st.max : null;
  c4b.profiles = doc.profiles.filter(p => /^Designer /.test(p.name)).map(p => p.name + ' ' + (st ? p.stats[st.id] : '?'));
});
L.observe(`Left the setup (${c4b.left}); Stats ${c4b.stats}; Edit Designer Vigour ${c4b.edit}; Minimum ${c4b.min}; Save ${c4b.save}${c4b.alert ? ' ALERT ' + c4b.alert : ''}${c4b.close ? '; Close ' + c4b.close : ''}. Stored Designer Vigour ${c4b.stored}; profiles ${JSON.stringify(c4b.profiles)}.`);
if (c4b.stored !== '0–10') return { stop: 'stat not updated', c4b };

"""
s = s.replace(anchor, edit + anchor, 1)
s = s.replace("out.c5 = c5;", "out.c4b = c4b; out.c5 = c5;", 1)
open('m2004h.mjs', 'w', encoding='utf8').write(s)
print('ok')
