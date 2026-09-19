const r = await ctx.startAcceptance({ dwellMs: 900 });
const L = ctx.live;
await L.context.tracing.stop();
L.context.tracing.stop = async () => {};
L.event('harness-config', { tracing: 'stopped and discarded immediately after launch; video, screenshots, accessibility snapshots and diagnostics still recorded', reason: 'Playwright buffers traces in %TEMP% on C:; the 2026-09-16 campaign trace reached 107 GB and filled C:.' });
ctx.h = {
  async ensurePanel(name) {
    const label = name === 'Field guide' ? 'Toggle Field guide' : `Toggle ${name}`;
    const btn = ctx.live.page.getByRole('button', { name: label, exact: true });
    if ((await btn.getAttribute('aria-expanded')) !== 'true') await ctx.live.click(btn);
    return btn;
  },
  async ensurePanelClosed(name) {
    const label = name === 'Field guide' ? 'Toggle Field guide' : `Toggle ${name}`;
    const btn = ctx.live.page.getByRole('button', { name: label, exact: true });
    if ((await btn.getAttribute('aria-expanded')) === 'true') await ctx.live.click(btn);
  },
  async probe(locator) {
    const n = await locator.count();
    return { count: n, visible: n === 1 ? await locator.isVisible() : false, enabled: n === 1 ? await locator.isEnabled() : false };
  },
};
return r;
