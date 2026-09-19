const P = ctx.live.page;
const d = P.locator('dialog.authoring-dialog[open]');
return await d.locator('textarea').evaluateAll(els => els.map(e => ({ aria: e.getAttribute('aria-label'), labelledby: e.getAttribute('aria-labelledby'), id: e.id, span: e.closest('label')?.querySelector('span')?.textContent, value: e.value.slice(0, 30) })));
