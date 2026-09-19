const P = ctx.live.page, L = ctx.live;
const s1 = P.locator('aside summary', { hasText: /^Controlled experiments$/ });
if (await s1.count() && await s1.first().isVisible() && !(await s1.first().evaluate(e => e.parentElement.open))) { await L.click(s1.first()); await P.waitForTimeout(400); }
const s2 = P.locator('aside summary', { hasText: /^Create an experiment$/ });
if (await s2.count() && await s2.first().isVisible() && !(await s2.first().evaluate(e => e.parentElement.open))) { await L.click(s2.first()); await P.waitForTimeout(400); }
return await P.evaluate(() => { const d = [...document.querySelectorAll('aside details')].find(x => x.querySelector(':scope > summary')?.textContent.trim() === 'Create an experiment'); if (!d) return null; return { fields: [...d.querySelectorAll('input, select, textarea')].map(e => (e.getAttribute('aria-label') || e.tagName) + ' [' + e.type + '] =' + String(e.value).slice(0, 30)), buttons: [...d.querySelectorAll('button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')), text: d.innerText.replace(/\s+/g, ' ').slice(0, 400) }; });
