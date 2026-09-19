const r = await ctx.startAcceptance({ dwellMs: 900 });
const L = ctx.live;
await L.context.tracing.stop();
L.context.tracing.stop = async () => {};
L.event('harness-config', { tracing: 'stopped and discarded immediately after launch', reason: 'Playwright buffers traces in %TEMP% on C:.' });
ctx.h = {
  async ensurePanel(name) { const btn = ctx.live.page.getByRole('button', { name: `Toggle ${name}`, exact: true }); if ((await btn.getAttribute('aria-expanded')) !== 'true') await ctx.live.click(btn); return btn; },
  async ensurePanelClosed(name) { const btn = ctx.live.page.getByRole('button', { name: `Toggle ${name}`, exact: true }); if ((await btn.getAttribute('aria-expanded')) === 'true') await ctx.live.click(btn); },
  async probe(locator) { const n = await locator.count(); return { count: n, visible: n === 1 ? await locator.isVisible() : false, enabled: n === 1 ? await locator.isEnabled() : false }; },
};
return r;
