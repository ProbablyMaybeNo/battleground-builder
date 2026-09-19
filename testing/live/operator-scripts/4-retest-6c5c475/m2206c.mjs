if (!L.active || L.active.id !== 'M22-06') return { aborted: 'M22-06 not active' };
const out = {};
const rs = cs().locator('section[aria-label="Reaction settings"]');
const rwSnap = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending reaction"]'); if (!s) return null; const sel = s.querySelector('select[aria-label="Reaction weapon"]'); return { label: s.querySelector('.section-label')?.textContent, hint: s.querySelector('p.hint')?.textContent, lines: [...s.querySelectorAll('.property-line')].map(p => p.textContent), weapon: sel?.selectedOptions[0]?.textContent ?? null, buttons: [...s.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) }; });
await L.step('Recorded setup: switch on "After being attacked" and "After enemy movement", keep 1 reaction per unit per round, press "Save reactions"', 'Reaction settings read 1 per unit / round', async () => {
  for (const t of ['After being attacked', 'After enemy movement']) { const sw = dlg().locator('button[role="switch"]', { hasText: t }); if ((await sw.getAttribute('aria-checked')) !== 'true') { await L.click(sw); await P.waitForTimeout(150); } }
  await setValue(dlg().locator('input[aria-label="Reactions per unit per round"]'), 1);
  out.dialog = await dlg().evaluate(d => [...d.querySelectorAll('button[role="switch"]')].map(b => b.textContent.trim() + '=' + b.getAttribute('aria-checked')));
  await L.click(dlg().locator('button', { hasText: /^Save reactions$/ })); await P.waitForTimeout(500);
  out.after = (await rs.locator('.property-line').first().textContent()).trim();
});
L.observe(`Switches before save ${JSON.stringify(out.dialog)}; Reaction settings now "${out.after}".`);
await L.step('Recorded setup: Turn structure "Whole team", Round limit 6, Objective "No objective selected", Seed 7, then press "Start battle"', 'A whole-team battle with reactions is live', async () => {
  await cs().locator('select[aria-label="Turn structure"]').selectOption('team'); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Round limit"]'), 6);
  await openSummaryIn(cs(), 'Checks and objective');
  const obj = cs().locator('select[aria-label="Objective"]'); if ((await obj.inputValue()) !== '') { await obj.selectOption(''); await P.waitForTimeout(200); }
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  const s = await bstate(); out.start = { brand: s.brand, header: s.header, live: s.liveStatus };
});
L.observe(`After Start battle: ${JSON.stringify(out.start)}.`);
if (out.start.brand !== 'LIVE BATTLE') return { stop: 'not live', out };
const bravo = /Bravo/.test(out.start.live?.[0] || '');
const U = bravo ? { re: 'Bravo Scout #8 / Team Bravo', to: [30, 21.5] } : { re: 'Alpha Scout #4 / Team Alpha', to: [30, 19.5] };
out.U = U;
await L.step(`Active unit ${U.re}: Movement destination ${U.to[0]} / ${U.to[1]} / 0, Preview move, Commit move`, 'The move resolves and opens "Pending reaction" for an enemy responder', async () => {
  out.pick = await pickText(cc(), 'Active unit', U.re);
  out.move = await moveTo(U.to[0], U.to[1]);
  out.window = await rwSnap();
});
L.observe(`Picked ${out.pick}. Move ${JSON.stringify(out.move)}. Reaction window ${JSON.stringify(out.window)}.`);
out.errors = L.active.errors;
return out;
