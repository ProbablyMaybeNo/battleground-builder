if (!L.active || L.active.id !== 'M15-07') return { aborted: 'M15-07 not active' };
const o = {};
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const rwLabel = () => P.evaluate(() => { const s = document.querySelector('section[aria-label="Pending reaction"]'); return s ? s.querySelector('.section-label')?.textContent + ' | ' + s.querySelector('p.hint')?.textContent : null; });
const events = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); const log = c?.querySelector('section[aria-label*="event" i], [aria-label*="Event log" i]'); return log ? log.textContent.replace(/\s+/g, ' ').slice(0, 400) : null; });
const r = await L.step('With REACTION / 3 OF 4 still pending, select QA Ranger #5 (the acting team) in Active unit, open "Resource operations and recovery" and press "Rest / recover" (enabled while the window is open)', 'The runtime refuses the action while the reaction is pending, e.g. "Resolve the pending reaction window first."', async () => {
  o.window = await rwLabel();
  await selectActive('^QA Ranger #5 ');
  const s0 = await bstate(); o.before = { unit: s0.unitHint, latest: s0.latest?.summary, details: s0.latest?.details, rest: s0.buttons?.['Rest / recover'] };
  o.eventsBefore = await events();
  const sum = cc().locator('summary', { hasText: /^Resource operations and recovery$/ });
  o.sumCount = await sum.count();
  if (o.sumCount === 1 && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(300); }
  const rest = cc().locator('button', { hasText: /^Rest \/ recover$/ });
  o.restVisible = (await rest.count()) === 1 && await rest.isVisible(); o.restEnabled = o.restVisible && await rest.isEnabled();
  if (o.restEnabled) { await L.click(rest); await actWait(); await P.waitForTimeout(500); o.clicked = true; }
  const s1 = await bstate(); o.after = { unit: s1.unitHint, latest: s1.latest?.summary, details: s1.latest?.details, messages: await msgs(), window: await rwLabel() };
  o.eventsAfter = await events();
  o.runtime = await P.evaluate(() => null);
});
L.observe(`Window "${o.window}". QA Ranger #5 before ${JSON.stringify(o.before)}. "Resource operations and recovery" summaries ${o.sumCount}; Rest / recover visible ${o.restVisible}, enabled ${o.restEnabled}, clicked ${!!o.clicked}. After ${JSON.stringify(o.after)}.`);
o.interactionError = L.active.interactions.at(-1)?.error ?? null;
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 200));
return o;
