if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { cases: [] };
const CE = () => P.locator('aside details').filter({ has: P.locator('summary', { hasText: /^Create an experiment$/ }) }).first();
const field = (l) => CE().locator(`[aria-label="${l}"]`);
const expMsgs = () => P.evaluate(() => { const d = [...document.querySelectorAll('aside details')].find(x => x.querySelector(':scope > summary')?.textContent.trim() === 'Controlled experiments'); return d ? [...d.querySelectorAll('[role="status"], [role="alert"]')].map(p => p.textContent.trim()).filter(Boolean).slice(0, 4) : null; });
const experiments = () => P.evaluate(() => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; if (!db.objectStoreNames.contains('experiments')) { db.close(); return resolve([]); } const g = db.transaction('experiments').objectStore('experiments').getAll(); g.onsuccess = () => { db.close(); resolve(g.result.map(x => { const v = x?.value ?? x; return { name: v.name, kind: v.variation?.kind, value: v.variation?.value }; })); }; }; req.onerror = () => resolve('idb error'); }));
const typeKeys = async (loc, text) => { const seen = []; await L.click(loc); await P.keyboard.press('Control+A'); await P.keyboard.press('Delete'); await P.waitForTimeout(150); seen.push('(cleared)=' + JSON.stringify(await loc.inputValue())); for (const ch of text) { await P.keyboard.type(ch, { delay: 80 }); seen.push(ch + '=' + JSON.stringify(await loc.inputValue())); } return seen; };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'LIVE BATTLE') return { aborted: 'precondition', pre };
out.before = await experiments();
L.startMission('M22-12');
const CASES = [['1e999', 'QA D12 non-finite', 'refused with a message; nothing stored'], ['-', 'QA D12 dash', 'refused with a message; nothing stored'], ['', 'QA D12 empty', 'refused with a message; nothing stored'], ['2.5', 'QA D12 decimal', 'stored exactly as typed, or refused by a stated rule'], ['-1', 'QA D12 negative', 'stored exactly as typed, or refused by a stated rule']];
for (const [value, name, expected] of CASES) {
  const r = { value, name };
  await L.step(`Create an experiment: name "${name}", type ${value === '' ? 'nothing (empty field)' : '"' + value + '"'} into Variant value key by key, then press "Save controlled experiment"`, expected, async () => {
    await openSummaryIn(bp(), 'Controlled experiments'); await openSummaryIn(bp(), 'Create an experiment');
    await setValue(field('Experiment name'), name);
    r.keys = await typeKeys(field('Variant value'), value);
    r.fieldAfter = await field('Variant value').inputValue();
    r.save = await press(CE().locator('button', { hasText: /^Save controlled experiment$/ }));
    await P.waitForTimeout(700);
    r.msgs = await expMsgs(); r.stored = await experiments();
  });
  r.added = (r.stored || []).filter(e => e.name === name);
  L.observe(`"${name}" — keystrokes ${JSON.stringify(r.keys)}; field before save ${JSON.stringify(r.fieldAfter)}; Save ${r.save}; messages ${JSON.stringify(r.msgs)}; stored entries with this name ${JSON.stringify(r.added)}; total experiments ${(r.stored || []).length}.`);
  out.cases.push(r);
}
out.after = await experiments();
out.errors = L.active.errors;
return out;
