// Shared B16 helpers (after lib.mjs + battle.mjs). Every click on a battle control goes through a helper that
// opens its collapsed section first and checks visibility and enabled state.
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const openSummaryIn = async (scope, text) => {
  const loc = scope.locator('summary').filter({ hasText: new RegExp('^' + text + '$') });
  for (let i = 0; i < await loc.count(); i++) { const s = loc.nth(i); if (await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return true; } }
  return false;
};
// Click a button only when visible and enabled; returns its state.
const press = async (loc) => {
  const n = await loc.count(); if (n !== 1) return 'count ' + n;
  if (!(await loc.isVisible())) return 'hidden';
  if (!(await loc.isEnabled())) return 'disabled' + ((await loc.getAttribute('title')) ? ' [' + (await loc.getAttribute('title')) + ']' : '');
  await L.click(loc); await actWait(); await P.waitForTimeout(400); return 'pressed';
};
const openRefs = async () => {
  const live = (await bstate()).brand === 'LIVE BATTLE';
  const path = live ? ['Battle files and examples', 'Portable saves and recovery', 'Reference battles'] : ['Demos and saved battles', 'Portable saves and recovery', 'Reference battles'];
  for (const t of path) await openSummaryIn(bp(), t);
};
const loadRef = async (name) => {
  await openRefs();
  const box = bp().locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
  if ((await box.count()) === 1 && await box.isVisible() && await box.isChecked()) { await L.click(box); await P.waitForTimeout(200); }
  const st = await press(bp().locator('button', { hasText: new RegExp('^Load ' + name + '$') }));
  await P.waitForTimeout(1500);
  const s = await bstate(); return { load: st, brand: s.brand, header: s.header, live: s.liveStatus, mode: s.scores?.[1], msgs: await msgs() };
};
const objSnap = () => P.evaluate(() => { const sc = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); if (!sc) return null; return { objectives: [...sc.querySelectorAll('section[aria-label^="Objective "]')].map(o => ({ label: o.getAttribute('aria-label'), lines: [...o.querySelectorAll('.property-line, p.hint')].map(p => p.textContent.replace(/\s+/g, ' ').trim()), buttons: [...o.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled') + (b.title ? ' [' + b.title + ']' : '')) })), log: [...sc.querySelectorAll('summary')].map(s => s.textContent).find(t => /Phase 2 event log/.test(t)) ?? null, victory: (sc.textContent.match(/Victory conditions reached\.[^.]*\./) ?? [null])[0] }; });
const objBtn = (op) => P.locator('section[aria-label="Scenario, terrain and objectives"] section[aria-label^="Objective "] button', { hasText: new RegExp('^' + op + ' objective$') });
const moveHint = () => cc().evaluate(c => { const det = [...c.querySelectorAll('details')].find(d => d.querySelector('summary')?.textContent === 'Movement'); return det?.nextElementSibling?.textContent ?? null; });
const moveTo = async (x, y) => {
  await openSummaryIn(cc(), 'Movement');
  for (const [l, v] of [['Destination X', x], ['Destination Y', y], ['Destination Z', 0]]) { const inp = cc().locator(`input[aria-label="${l}"]`); if ((await inp.count()) === 1 && await inp.isVisible()) await setValue(inp, v); }
  const pv = await press(cbtn('Preview move')); const hint = await moveHint();
  const cm = await press(cbtn('Commit move'));
  const s = await bstate(); return { preview: pv, hint, commit: cm, unit: s.unitHint, latest: s.latest?.summary, details: s.latest?.details };
};
const endTurnBtn = () => cc().locator('button', { hasText: /^(End turn|End activation)$/ });
const queue = () => P.evaluate(() => { const q = document.querySelector('section[aria-label="Initiative queue"]'); return q ? [...q.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent.trim()).join(' | ')) : null; });
const activateRow = async (re) => {
  const rows = bp().locator('section[aria-label="Initiative queue"] tbody tr');
  const texts = await rows.evaluateAll(tr => tr.map(x => x.textContent));
  const i = texts.findIndex(t => new RegExp(re).test(t)); if (i < 0) return 'no row';
  const sel = await press(rows.nth(i).locator('button'));
  const act = await press(cc().locator('button', { hasText: /^Activate unit$/ }));
  return sel + '/' + act;
};
const scoresLine = async () => (await bstate()).scores?.[0] ?? null;
const pickText = async (scope, l, text) => { const s = scope.locator(`select[aria-label="${l}"]`); if ((await s.count()) !== 1 || !(await s.isVisible()) || !(await s.isEnabled())) return 'unavailable'; const opts = await s.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => x.t === text); if (!o) return 'no option ' + text + ' in ' + JSON.stringify(opts.map(x => x.t)); await s.selectOption(o.v); await P.waitForTimeout(400); return 'chosen ' + text; };
