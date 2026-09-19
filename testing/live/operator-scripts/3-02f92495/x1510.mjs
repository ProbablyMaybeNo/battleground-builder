if (!L.active || L.active.id !== 'M15-10') return { aborted: 'M15-10 not active' };
const o = {};
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const logSum = () => cc().evaluate(c => [...c.querySelectorAll('summary')].map(s => s.textContent).find(t => /^Full event log/.test(t)) ?? null);
const r = await L.step('Inside "Battle files and examples", open "Portable saves and recovery" and press "Recover previous quick save"', 'The previous quick save (save A, 6 events) is restored', async () => {
  const s0 = await bstate(); o.before = { log: await logSum(), latest: s0.latest?.summary, details: s0.latest?.details?.slice(0, 2) };
  const outer = cc().locator('summary', { hasText: /^Battle files and examples$/ });
  if ((await outer.count()) === 1 && !(await outer.evaluate(e => e.parentElement.open))) { await L.click(outer); await P.waitForTimeout(300); }
  const inner = cc().locator('summary', { hasText: /^Portable saves and recovery$/ });
  if ((await inner.count()) === 1 && !(await inner.evaluate(e => e.parentElement.open))) { await L.click(inner); await P.waitForTimeout(300); }
  const rec = cc().locator('button', { hasText: /^Recover previous quick save$/ });
  o.state = (await rec.count()) === 1 && await rec.isVisible() ? ((await rec.isEnabled()) ? 'enabled' : 'disabled') : 'not visible';
  if (o.state === 'enabled') { await L.click(rec); await P.waitForTimeout(1500); }
  const s1 = await bstate(); o.after = { log: await logSum(), latest: s1.latest?.summary, details: s1.latest?.details?.slice(0, 2), live: s1.liveStatus }; o.msgs = await msgs();
  o.savedNow = await P.evaluate(() => { const a = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'), p = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1.previous') || 'null'); return { current: a?.events?.length, previous: p?.events?.length }; });
});
L.observe(`Before ${JSON.stringify(o.before)}. Recover previous quick save ${o.state}. After ${JSON.stringify(o.after)}; messages ${JSON.stringify(o.msgs)}; stored saves (events) ${JSON.stringify(o.savedNow)}.`);
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 160));
return o;
