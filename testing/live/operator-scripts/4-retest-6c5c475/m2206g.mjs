if (!L.active || L.active.id !== 'M22-06') return { aborted: 'M22-06 not active' };
const out = { rounds: [] };
const PI = () => P.locator('section[aria-label="Pending interrupt"]');
const pend = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending interrupt"]'); return s ? { text: s.textContent.replace(/\s+/g, ' ').slice(0, 300), buttons: [...s.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')) } : null; });
const ev = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: s.messages }; };
const amber = ((await bstate()).active?.options ?? []).filter(t => /Amber/.test(t));
out.amber = amber;
// Read-only: find which Amber unit enables the interrupt controls (select changes are made inside the recorded step).
for (let i = 0; i < 4; i++) {
  if (!(await pend())) break;
  const r = {};
  await L.step(`Pending interrupt: choose each Amber unit as Active unit until "Resolve reaction"/"Pass" enable, then press ${i === 0 ? '"Resolve reaction"' : '"Pass"'}`, 'The current Overwatch responder resolves or passes and the interrupt advances or closes', async () => {
    for (const t of amber) { await pickText(cc(), 'Active unit', t); const p = await pend(); if (p && p.buttons.some(b => /enabled$/.test(b))) { r.responder = t; break; } }
    if (!r.responder) return;
    r.press = await press(PI().locator('button', { hasText: new RegExp('^' + (i === 0 ? 'Resolve reaction' : 'Pass') + '$') }));
    r.ev = await ev(); r.after = await pend();
  });
  L.observe(`Responder ${JSON.stringify(r.responder)}; ${i === 0 ? 'Resolve reaction' : 'Pass'} ${r.press}; latest ${JSON.stringify(r.ev)}; pending interrupt now ${JSON.stringify(r.after)}.`);
  out.rounds.push(r);
  if (!r.responder) break;
}
out.scout = await P.evaluate(() => null);
out.final = { pending: await pend(), ev: await ev() };
out.errors = L.active.errors;
return out;
