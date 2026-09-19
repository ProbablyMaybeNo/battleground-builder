if (!L.active || L.active.id !== 'M16-07A') return { aborted: 'M16-07A not active' };
const fs = await import('node:fs');
const SP = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad';
const pkg = JSON.stringify(JSON.parse(fs.readFileSync(SP + '/m1605-fixture.json', 'utf8')).package, null, 2);
const D = () => P.locator('dialog.authoring-dialog[open]');
const o = {};
const stored = () => P.evaluate(() => { const r = localStorage.getItem('nexus.manual-mechanics.v1'); const v = r ? JSON.parse(r) : null; return v ? { revision: v.revision, phase2: !!v.phase2 } : null; });
const r = await L.step('Reopen the dialog; on scenario / terrain open "Phase 2 package (structured JSON) · Expert JSON" and paste a real Phase 2 package (the Summed roll-over package exported in M16-05); then press "Disable linked Phase 2 package"; then Cancel', 'With a package linked, Disable removes it from the draft; Cancel leaves the saved system unchanged', async () => {
  o.open = await press(cs().locator('button', { hasText: /^Author actions, effects and advanced rules$/ })); await P.waitForTimeout(500);
  const t = D().locator('.milestone-tabs button', { hasText: /^scenario \/ terrain$/ }); if ((await t.count()) === 1) { await L.click(t); await P.waitForTimeout(300); }
  const sum = D().locator('summary', { hasText: /^Phase 2 package \(structured JSON\) · Expert JSON$/ });
  if ((await sum.count()) === 1 && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(250); }
  const ta = D().locator('textarea[aria-label="Phase 2 package (structured JSON)"]');
  o.before = (await ta.inputValue()).length;
  await L.click(ta); await ta.fill(pkg); await P.waitForTimeout(400);
  o.linked = { length: (await ta.inputValue()).length, alert: await D().evaluate(d => [...d.querySelectorAll('[role="alert"]')].map(a => a.textContent)), name: JSON.parse(await ta.inputValue()).name };
  o.disable = await press(D().locator('button', { hasText: /^Disable linked Phase 2 package$/ }));
  o.after = { length: (await ta.inputValue()).length, value: (await ta.inputValue()).slice(0, 40), alert: await D().evaluate(d => [...d.querySelectorAll('[role="alert"]')].map(a => a.textContent)) };
  o.cancel = await press(D().locator('button', { hasText: /^Cancel$/ })); await P.waitForTimeout(300);
  o.closed = (await D().count()) === 0; o.stored = await stored();
});
L.observe(`Open ${o.open}. Phase 2 JSON length before ${o.before}. After pasting the package: ${JSON.stringify(o.linked)}. Disable ${o.disable}: ${JSON.stringify(o.after)}. Cancel ${o.cancel}; closed ${o.closed}; stored system ${JSON.stringify(o.stored)}.`);
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 160));
return o;
