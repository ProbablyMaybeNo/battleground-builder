// M19-06B HOLD verification for check 3 (non-finite value): input behaviour of "Variant value" only; nothing is saved.
if (!L.active || L.active.id !== 'M19-06B') return { aborted: 'M19-06B not active' };
const EP = () => P.locator('details.simulation-runs').filter({ has: P.locator('summary', { hasText: /^Controlled experiments$/ }) });
const v = EP().locator('[aria-label="Variant value"]');
const read = () => P.evaluate(() => { const d = [...document.querySelectorAll('details.simulation-runs')].find(x => x.querySelector('summary')?.textContent === 'Controlled experiments'); const e = d?.querySelector('[aria-label="Variant value"]'); return e ? { value: e.value, badInput: e.validity.badInput } : null; });
const count = () => P.evaluate(() => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const c = db.transaction('experiments').objectStore('experiments').count(); c.onsuccess = () => { resolve(c.result); db.close(); }; }; }));
const x = { cases: [] };
await L.step('HOLD verification, no save: in Create an experiment (Battle rule, damage) select the Variant value text and (a) paste "1e999" in one input, (b) type "12.5" one key at a time, (c) type "-1" one key at a time, (d) clear the field with Backspace; read the field after each key; finally type 2', 'Show whether the field keeps a non-finite or partial entry for validation, or rewrites it', async () => {
  x.before = await count();
  const ok = (await v.count()) === 1 && await v.isVisible() && await v.isEnabled();
  x.guard = ok;
  if (!ok) return;
  const run = async (label, fn) => { await L.click(v); await P.keyboard.press('Control+A'); const seq = await fn(); x.cases.push({ label, seq, final: await read() }); };
  await run('paste 1e999', async () => { await P.keyboard.insertText('1e999'); await P.waitForTimeout(250); return [JSON.stringify((await read())?.value)]; });
  const typeKeys = async (text) => { const seq = []; for (const ch of text) { await P.keyboard.type(ch); await P.waitForTimeout(150); seq.push(ch + '→' + JSON.stringify((await read())?.value)); } return seq; };
  await run('type 12.5', () => typeKeys('12.5'));
  await run('type -1', () => typeKeys('-1'));
  await run('clear', async () => { await P.keyboard.press('Backspace'); await P.waitForTimeout(250); return [JSON.stringify((await read())?.value)]; });
  await run('type 2', () => typeKeys('2'));
  x.after = await count();
});
L.observe(`Guard ${x.guard}. ${x.cases.map(c => `${c.label}: ${c.seq.join(' ')} (final ${JSON.stringify(c.final)})`).join('; ')}. Stored experiments ${x.before} -> ${x.after} (nothing saved).`);
x.interactions = L.active.interactions.map(i => ({ n: i.number, error: i.error ?? null }));
return x;
