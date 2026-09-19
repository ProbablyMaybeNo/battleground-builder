if (!L.active || L.active.id !== 'M15-07') return { aborted: 'M15-07 not active' };
const o = {};
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const rwSnap = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending reaction"]'); if (!s) return null; const sel = s.querySelector('select[aria-label="Reaction weapon"]'); return { label: s.querySelector('.section-label')?.textContent, hint: s.querySelector('p.hint')?.textContent, lines: [...s.querySelectorAll('.property-line')].map(p => p.textContent), weapon: sel ? { value: sel.value, label: sel.selectedOptions[0]?.textContent ?? null, options: [...sel.options].map(o => o.textContent) } : null, buttons: [...s.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')), alert: s.querySelector('[role="alert"]')?.textContent ?? null }; });
const rwBtn = (t) => P.locator('section[aria-label="Pending reaction"] button', { hasText: new RegExp('^' + t + '$') });
const safe = async (loc) => { if (await loc.count() && await loc.isVisible() && await loc.isEnabled()) { await L.click(loc); await actWait(); return true; } return false; };
let r = await L.step('In the Battle panel open "Demos and saved battles" and press "Load saved battle"', 'The saved battle is restored with the same pending reaction (2 OF 4, Bravo Trooper may return fire at QA Ranger Copy)', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
  o.panelBrand = (await bstate()).brand;
  const sum = bp().locator('details.battle-utilities > summary', { hasText: /^Demos and saved battles$/ });
  o.summaryFound = await sum.count();
  if (o.summaryFound && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(400); }
  const load = bp().locator('details.battle-utilities button', { hasText: /^Load saved battle$/ });
  o.loadVisible = (await load.count()) === 1 && await load.isVisible();
  if (o.loadVisible && await load.isEnabled()) { await L.click(load); await P.waitForTimeout(1800); o.loadClicked = true; }
  const s = await bstate(); o.window = await rwSnap(); o.state = { brand: s.brand, header: s.header, live: s.liveStatus, unit: s.unitHint, latest: s.latest?.summary, messages: await msgs(), end: s.buttons?.['End turn'], move: s.buttons?.['Preview move'] };
});
L.observe(`Panel brand before load "${o.panelBrand}"; "Demos and saved battles" summaries ${o.summaryFound}; Load saved battle visible ${o.loadVisible}, clicked ${!!o.loadClicked}. After load: window ${JSON.stringify(o.window)}; state ${JSON.stringify(o.state)}.`);
if (!o.window) return { stop: 'no window after load', o };
r = await L.step('Press "Return fire" (Bravo Trooper, Default ranged attack)', 'A reaction attack resolves, uses the reaction allowance and leaves normal AP unchanged', async () => {
  o.rfBefore = await rwSnap();
  o.rfClicked = await safe(rwBtn('Return fire'));
  await P.waitForTimeout(600);
  const s = await bstate(); o.rf = { summary: s.latest?.summary, details: s.latest?.details, window: await rwSnap(), messages: await msgs() };
});
L.observe(`Before ${JSON.stringify(o.rfBefore?.label)} / "${o.rfBefore?.hint}". Return fire clicked ${o.rfClicked}; latest ${JSON.stringify({ s: o.rf.summary, d: o.rf.details })}; window now ${JSON.stringify(o.rf.window)}; messages ${JSON.stringify(o.rf.messages)}.`);
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 160));
o.interactions = L.active.interactions.map(x => x.number + ':' + (x.error ? x.error.slice(0, 120) : 'ok'));
return o;
