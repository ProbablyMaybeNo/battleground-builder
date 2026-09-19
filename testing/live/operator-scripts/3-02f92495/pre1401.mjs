if (L.active) return { aborted: 'active' };
await h.ensurePanel('Structures panel'); await P.waitForTimeout(600);
const tabs = await P.locator('aside[id^="workspace-panel-"] button[aria-pressed]').evaluateAll(b => b.map(x => x.textContent.trim().slice(0, 30) + '=' + x.getAttribute('aria-pressed')));
const onBoard = P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'On board' });
const ob = await h.probe(onBoard.first());
if (ob.count && (await onBoard.first().getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard.first()); await P.waitForTimeout(300); }
const b01 = P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: /^Building 01/ });
const rows = await b01.evaluateAll(b => b.map(x => x.textContent.trim().slice(0, 40)));
await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(300);
return { tabs, onBoardCount: await onBoard.count(), rows };
