const P = ctx.live.page, L = ctx.live, h = ctx.h;
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const sum = bp().locator('summary', { hasText: /^Controlled experiments$/ });
const vis = await sum.count() ? await sum.first().isVisible() : false;
if (vis && !(await sum.first().evaluate(e => e.parentElement.open))) { await L.click(sum.first()); await P.waitForTimeout(400); }
return await P.evaluate(() => { const s = document.querySelector('section[aria-label="Controlled experiments"]'); if (!s) return { section: null, summaries: [...document.querySelectorAll('aside summary')].map(x => x.textContent.trim()).slice(0, 25) }; return { fields: [...s.querySelectorAll('input, select, textarea')].map(e => (e.getAttribute('aria-label') || e.tagName) + ' [' + e.type + '] =' + String(e.value).slice(0, 30)), buttons: [...s.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')), text: s.innerText.replace(/\s+/g, ' ').slice(0, 300) }; });
