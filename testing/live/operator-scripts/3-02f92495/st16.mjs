const o = {};
o.actionSel = await cc().locator('select[aria-label="Authored action"]').count();
o.targetSel = await cc().locator('select[aria-label="Authored action target"]').count();
o.execute = await cc().locator('button', { hasText: /^Execute / }).count();
o.actionValues = await cc().locator('select[aria-label="Authored action"]').evaluate(e => [...e.options].map(x => x.value + '=' + x.textContent));
o.targetValues = await cc().locator('select[aria-label="Authored action target"]').evaluate(e => [...e.options].map(x => x.value + '=' + x.textContent));
o.visible = { action: await cc().locator('select[aria-label="Authored action"]').isVisible(), target: await cc().locator('select[aria-label="Authored action target"]').isVisible(), execute: await cc().locator('button', { hasText: /^Execute / }).isVisible() };
return o;
