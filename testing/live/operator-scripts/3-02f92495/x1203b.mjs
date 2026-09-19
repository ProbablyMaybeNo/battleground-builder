if (!L.active || L.active.id !== 'M12-03') return { aborted: 'M12-03 not active' };
const geom = () => P.evaluate(() => {
  const a = document.querySelector('aside[id^="workspace-panel-"] p.hazard-note[role="alert"]');
  const body = document.querySelector('aside[id^="workspace-panel-"] .panel-content') || document.querySelector('aside[id^="workspace-panel-"]');
  const ra = a?.getBoundingClientRect(), rb = body?.getBoundingClientRect();
  const msg = [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"]')].map(p => ({ text: p.textContent.trim(), top: Math.round(p.getBoundingClientRect().top) }));
  return { alert: a ? { text: a.textContent.trim(), top: Math.round(ra.top), bottom: Math.round(ra.bottom) } : null, panelViewport: rb ? { top: Math.round(rb.top), bottom: Math.round(rb.bottom) } : null, scrollTop: body?.scrollTop, scrollHeight: body?.scrollHeight, clientHeight: body?.clientHeight, messages: msg, winH: innerHeight };
});
const before = await geom();
const r = await L.step('Scroll the Library panel to its end to read the refusal', 'The refusal alert is visible once scrolled into view', async () => {
  await P.locator('aside[id^="workspace-panel-"] p.hazard-note[role="alert"]').scrollIntoViewIfNeeded(); await P.waitForTimeout(400);
});
const after = await geom();
L.observe('Before scrolling, the alert "' + (before.alert?.text) + '" sat at y ' + before.alert?.top + '-' + before.alert?.bottom + ' while the panel viewport ends at y ' + before.panelViewport?.bottom + ' (window height ' + before.winH + '), so it was below the fold; the stale status line ' + JSON.stringify(before.messages) + ' stayed visible above it. After scrolling it sits at y ' + after.alert?.top + '-' + after.alert?.bottom + ' inside the viewport.');
return { before, after, shot: r.screenshot };
