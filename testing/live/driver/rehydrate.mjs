// Rebuild the LiveSession for run 2026-09-16T18-01-59-539Z after the 2026-09-18 01:38Z
// machine reboot killed the driver (and its in-memory ledger). report.json is persisted
// after every event, so it is the authoritative ledger. No mission was active at the time.
if (ctx.live) return { aborted: 'a live session object already exists' };
const { readFileSync } = await import('node:fs');
const { execFileSync } = await import('node:child_process');
const { join } = await import('node:path');
const WT = 'D:/AI-Workstation/Battleground-builder-live-qa';
const harness = await import('file:///D:/AI-Workstation/Battleground-builder-live-qa/testing/live/session.mjs');
const directory = join(WT, 'test-results', 'live', '2026-09-16T18-01-59-539Z');
const data = JSON.parse(readFileSync(join(directory, 'report.json'), 'utf8'));
const all = data.batches.flatMap(b => b.missions);
const active = all.filter(m => m.status === 'IN PROGRESS').map(m => m.id);
if (active.length) return { aborted: 'mission(s) IN PROGRESS in ledger', active };
const L = Object.create(harness.LiveSession.prototype);
L.directory = directory;
L.data = data;
L.dwellMs = 900;
L.context = { close: async () => { throw Error('no previous context (driver restarted after reboot)'); } };
const git = (...args) => execFileSync('git', args, { cwd: WT, encoding: 'utf8' }).trim();
L.sourceCheck = () => {
  if (git('rev-parse', 'HEAD') !== L.data.provenance.commit || git('branch', '--show-current') !== L.data.provenance.branch || git('status', '--porcelain')) {
    throw Error('The branch, commit or working tree no longer matches the run provenance.');
  }
};
L.sourceCheck();
ctx.live = L;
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
L.event('session-rehydrated', { reason: 'Machine rebooted 2026-09-18 ~01:38Z; driver restarted and ledger reloaded from report.json.' });
const counts = {};
for (const m of all) counts[m.status] = (counts[m.status] || 0) + 1;
return { provenance: data.provenance, counts, lastDone: all.filter(m => m.status !== 'NOT RUN').slice(-3).map(m => `${m.id} ${m.status}`), nextNotRun: all.filter(m => m.status === 'NOT RUN').slice(0, 3).map(m => m.id) };
