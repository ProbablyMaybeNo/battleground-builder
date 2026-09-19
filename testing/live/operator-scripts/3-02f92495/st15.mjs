const d = P.locator('dialog.authoring-dialog[open]');
const loc = { name: d.locator('textarea[aria-label="Package name"]'), desc: d.locator('input[aria-label="Description"]'), dup: d.locator('button', { hasText: /^Duplicate package$/ }), exp: d.locator('button', { hasText: /^Export$/ }), imp: d.locator('button', { hasText: /^Import$/ }), save: d.locator('button', { hasText: /^Save system$/ }), cancel: d.locator('button', { hasText: /^Cancel$/ }), tabs: d.locator('.milestone-tabs button') };
const o = {}; for (const [k, v] of Object.entries(loc)) o[k] = await v.count();
o.tabNames = await loc.tabs.evaluateAll(b => b.map(x => x.textContent));
return o;
