if (L.active) return { aborted: 'active' };
const bp = () => P.locator('aside[id^="workspace-panel-"]');
await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
const out = { brand: await P.evaluate(() => document.querySelector('header small')?.textContent), nav: await bp().locator('nav[aria-label="Battle setup views"] button').allTextContents() };
await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
const adv = bp().locator('details').filter({ has: P.locator('summary', { hasText: /^Advanced movement and terrain checks$/ }) });
out.adv = await adv.count();
if (!(await adv.evaluate(e => e.open))) { await L.click(adv.locator('summary').first()); await P.waitForTimeout(400); }
const sp = bp().locator('section[aria-label="Spatial gameplay"]');
out.summaries = await sp.locator('summary').allTextContents();
out.hint = await sp.locator('p.hint').first().textContent();
out.terrainOptions = await sp.locator('select[aria-label="Terrain item"] option').evaluateAll(o => o.map(x => x.textContent).filter(t => /doorway|terminal|barrier|woods|water|access/i.test(t)));
out.selected = await P.evaluate(() => document.querySelector('section[aria-label="Spatial gameplay"] details[open] p.hint')?.textContent ?? null);
out.roster = await bp().evaluate(a => null);
await L.click(adv.locator('summary').first()); await P.waitForTimeout(300);
return out;
