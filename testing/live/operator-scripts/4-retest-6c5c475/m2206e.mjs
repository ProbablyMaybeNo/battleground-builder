if (!L.active || L.active.id !== 'M22-06') return { aborted: 'M22-06 not active' };
const out = {};
const RW = () => P.locator('section[aria-label="Pending reaction"]');
const rw = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending reaction"]'); return s ? { label: s.querySelector('.section-label')?.textContent, hint: s.querySelector('p.hint')?.textContent } : null; });
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: s.messages, endTurn: s.buttons?.['End turn'] }; };
out.w0 = await rw();
await L.step('Press "Pass reaction" for the first responder', 'The runtime logs "Reaction passed." and the window moves to the next responder', async () => { out.p = await press(RW().locator('button', { hasText: /^Pass reaction$/ })); out.e1 = await ev(); out.w1 = await rw(); });
L.observe(`Window before ${JSON.stringify(out.w0)}. Pass reaction ${out.p}: ${JSON.stringify(out.e1)}; window now ${JSON.stringify(out.w1)}.`);
if (out.w1) {
  await L.step('Press "Return fire" with the default reaction weapon for the next responder', 'The runtime logs "Reaction attack resolved." and the window advances', async () => { out.f = await press(RW().locator('button', { hasText: /^Return fire$/ })); out.e2 = await ev(); out.w2 = await rw(); });
  L.observe(`Return fire ${out.f}: ${JSON.stringify(out.e2)}; window now ${JSON.stringify(out.w2)}.`);
}
out.rest = [];
for (let i = 0; i < 4; i++) {
  const w = await rw(); if (!w) break;
  const r = {};
  await L.step(`Press "Pass reaction" for the remaining responder (${w.label})`, 'The window advances or closes', async () => { r.p = await press(RW().locator('button', { hasText: /^Pass reaction$/ })); r.e = await ev(); r.w = await rw(); });
  L.observe(`Pass reaction ${r.p}: latest ${JSON.stringify(r.e.latest)} ${JSON.stringify(r.e.details)}; window now ${JSON.stringify(r.w)}; End turn ${r.e.endTurn}.`);
  out.rest.push(r);
}
out.final = { window: await rw(), ev: await ev() };
out.errors = L.active.errors;
return out;
