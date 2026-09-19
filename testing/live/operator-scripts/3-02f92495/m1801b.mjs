// M18-01 part 2. Locators verified read-only (st27.mjs): [aria-label="cyan control"] etc. count 1.
if (!L.active || L.active.id !== 'M18-01') return { aborted: 'M18-01 not active' };
const o = {};
const AP = () => P.locator('section[aria-label="Automated players"]');
const fill = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await setValue(loc, v); return true; } return false; };
const choose = async (loc, v) => { if ((await loc.count()) === 1 && await loc.isVisible()) { await loc.selectOption(v); await P.waitForTimeout(250); return true; } return false; };
const team = (i) => AP().locator('fieldset.automation-team').nth(i);
const openBehaviour = async (i) => { const s = team(i).locator('summary', { hasText: /^Behaviour settings$/ }); if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
const state = () => P.evaluate(() => { const x = document.querySelector('section[aria-label="Automated players"]'); if (!x) return null; const v = (l) => { const e = x.querySelector(`[aria-label="${l}"]`); return e ? (e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.value) : null; }; const t = (id) => ({ control: v(id + ' control'), objectives: v(id + ' objectives'), aggression: v(id + ' aggression'), caution: v(id + ' caution'), target: v(id + ' target preference'), movement: v(id + ' movement preference'), reactions: v(id + ' reaction preference'), morale: v(id + ' morale check'), rally: v(id + ' rally check'), retreat: v(id + ' retreat distance') }); return { cyan: t('cyan'), amber: t('amber'), reasons: [...x.querySelectorAll('p.hint')].map(p => p.textContent).filter(s => /before automation|invalid|bind all|needs a plain/.test(s)), status: [...x.querySelectorAll('p.hint')].map(p => p.textContent).find(s => / steps · Decision owner/.test(s)) ?? null, buttons: [...x.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')), limits: { speed: v('Automation speed'), step: v('Automation step limit'), round: v('Automation round limit') } }; });

let r = await L.step('Switch cyan and amber control to Automated; open each team\'s Behaviour settings; set cyan objectives 5, aggression 20, caution 0, Target Nearest, Movement Hold position, Reactions Pass; amber objectives 10, aggression 3, caution 7; then try cyan aggression 25 (above the 0-20 limit) and read the result, then restore 20', 'Both teams switch to Automated and the behaviour settings accept values within their limits', async () => {
  await choose(P.locator('[aria-label="cyan control"]'), 'automated'); await choose(P.locator('[aria-label="amber control"]'), 'automated');
  await openBehaviour(0); await openBehaviour(1);
  o.defaults = await state();
  for (const [l, v] of [['cyan objectives', 5], ['cyan aggression', 20], ['cyan caution', 0], ['amber objectives', 10], ['amber aggression', 3], ['amber caution', 7]]) await fill(P.locator(`input[aria-label="${l}"]`), v);
  await choose(P.locator('[aria-label="cyan target preference"]'), 'nearest'); await choose(P.locator('[aria-label="cyan movement preference"]'), 'hold'); await choose(P.locator('[aria-label="cyan reaction preference"]'), 'pass');
  o.set = await state();
  await fill(P.locator('input[aria-label="cyan aggression"]'), 25); o.over = { state: (await state())?.cyan?.aggression, msgs: await msgs() };
  await fill(P.locator('input[aria-label="cyan aggression"]'), 20); o.restored = (await state())?.cyan?.aggression;
});
L.observe(`Defaults ${JSON.stringify(o.defaults)}. After setting ${JSON.stringify({ cyan: o.set?.cyan, amber: o.set?.amber })}. Aggression 25 -> ${JSON.stringify(o.over)}; restored ${o.restored}.`);

r = await L.step('Read the automation reasons with no checks bound; bind cyan morale check, rally check (first saved check) and retreat distance 2 and read again; then bind amber the same way and read again', 'Missing morale / rally / retreat bindings show why automation cannot run, and binding them clears the reasons', async () => {
  o.unbound = await state();
  const first = await P.locator('[aria-label="cyan morale check"]').evaluate(e => [...e.options].find(x => x.value)?.value ?? null).catch(() => null);
  o.first = first;
  if (first) { await choose(P.locator('[aria-label="cyan morale check"]'), first); await choose(P.locator('[aria-label="cyan rally check"]'), first); }
  await fill(P.locator('input[aria-label="cyan retreat distance"]'), 2);
  o.cyanBound = await state();
  if (first) { await choose(P.locator('[aria-label="amber morale check"]'), first); await choose(P.locator('[aria-label="amber rally check"]'), first); }
  await fill(P.locator('input[aria-label="amber retreat distance"]'), 2);
  o.allBound = await state();
});
L.observe(`Unbound reasons ${JSON.stringify(o.unbound?.reasons)}; buttons ${JSON.stringify(o.unbound?.buttons)}. Bound cyan to "${o.first}": reasons ${JSON.stringify(o.cyanBound?.reasons)}. Bound amber: reasons ${JSON.stringify(o.allBound?.reasons)}; buttons ${JSON.stringify(o.allBound?.buttons)}; cyan ${JSON.stringify(o.allBound?.cyan)}.`);

r = await L.step('Set Automation step limit 0 and read the message; restore 40; set Automation round limit 0 and read; restore 5; then Save, reload the page, and "Load saved battle" (Demos and saved battles); read the Automated players state', 'Invalid limits show "Invalid automation limits or state."; valid policies survive a save and reload', async () => {
  await fill(P.locator('input[aria-label="Automation step limit"]'), 0); o.step0 = { value: (await state())?.limits, msgs: await msgs() };
  await fill(P.locator('input[aria-label="Automation step limit"]'), 40);
  await fill(P.locator('input[aria-label="Automation round limit"]'), 0); o.round0 = { value: (await state())?.limits, msgs: await msgs() };
  await fill(P.locator('input[aria-label="Automation round limit"]'), 5);
  o.beforeSave = await state();
  o.save = await press(cc().locator('button', { hasText: /^Save$/ })); o.saveMsgs = await msgs();
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(2500);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  await openSummaryIn(bp(), 'Demos and saved battles');
  o.load = await press(bp().locator('button', { hasText: /^Load saved battle$/ })); await P.waitForTimeout(1500);
  const s = P.locator('summary', { hasText: /^Automated players$/ });
  if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); }
  await openBehaviour(0); await openBehaviour(1);
  o.afterLoad = await state(); o.loadMsgs = await msgs();
});
L.observe(`Step limit 0: ${JSON.stringify(o.step0)}. Round limit 0: ${JSON.stringify(o.round0)}. Before save ${JSON.stringify({ cyan: o.beforeSave?.cyan, amber: o.beforeSave?.amber, limits: o.beforeSave?.limits, status: o.beforeSave?.status })}. Save ${o.save} ${JSON.stringify(o.saveMsgs)}. Load saved battle ${o.load}: ${JSON.stringify({ cyan: o.afterLoad?.cyan, amber: o.afterLoad?.amber, limits: o.afterLoad?.limits, status: o.afterLoad?.status, reasons: o.afterLoad?.reasons })}; messages ${JSON.stringify(o.loadMsgs)}.`);
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 160));
o.interactions = L.active.interactions.map(x => x.number + ':' + (x.error ? x.error.slice(0, 120) : 'ok'));
return o;
