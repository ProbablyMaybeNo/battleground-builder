if (!L.active || L.active.id !== 'M15-09') return { aborted: 'M15-09 not active' };
const o = {};
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const r = await L.step('With the battle finished, QA Ranger #7 selected: open "Resource operations and recovery" and press "Rest / recover" (still enabled)', 'The finished battle refuses the action and nothing changes', async () => {
  const s0 = await bstate(); o.before = { unit: s0.unitHint, latest: s0.latest?.summary, live: s0.liveStatus };
  const sum = cc().locator('summary', { hasText: /^Resource operations and recovery$/ });
  if ((await sum.count()) === 1 && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(300); }
  const rest = cc().locator('button', { hasText: /^Rest \/ recover$/ });
  o.visible = (await rest.count()) === 1 && await rest.isVisible(); o.enabled = o.visible && await rest.isEnabled();
  if (o.enabled) { await L.click(rest); await actWait(); await P.waitForTimeout(400); o.clicked = true; }
  const s1 = await bstate(); o.after = { unit: s1.unitHint, latest: s1.latest?.summary, live: s1.liveStatus, outcome: s1.outcome }; o.msgs = await msgs();
});
L.observe(`Before ${JSON.stringify(o.before)}. Rest / recover visible ${o.visible}, enabled ${o.enabled}, clicked ${!!o.clicked}. After ${JSON.stringify(o.after)}; messages ${JSON.stringify(o.msgs)}.`);
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 200));
return o;
