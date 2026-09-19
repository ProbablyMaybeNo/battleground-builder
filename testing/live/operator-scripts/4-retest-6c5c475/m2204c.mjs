const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (!L.active || L.active.id !== 'M22-04') return { aborted: 'M22-04 not active' };
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const snap = () => P.evaluate(() => {
  const a = document.querySelector('aside[id^="workspace-panel-"]');
  const text = document.body.innerText;
  return {
    brand: document.querySelector('header small')?.textContent,
    status: document.querySelector('.status-notice')?.textContent ?? null,
    panel: a?.getAttribute('aria-label') ?? null,
    pausedAnywhere: /Battle paused/.test(text), pausedInTitle: [...document.querySelectorAll('[title]')].some(e => /Battle paused/.test(e.getAttribute('title'))),
    hints: a ? [...a.querySelectorAll('p.hint, [role="status"]')].map(p => p.textContent.trim()).filter(Boolean).slice(0, 6) : null,
    resume: a ? [...a.querySelectorAll('button')].some(b => b.textContent.trim() === 'Resume current setup') : null,
    roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent + ' / ' + b.querySelector('small')?.textContent) : null,
    nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()) : null,
  };
});
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
out.before = await snap();
const back = await visibleButton(/^Back to board editor$/);
if (!back) return { aborted: 'no visible Back to board editor', out };
await L.step('Press "Back to board editor" while the setup is in progress (8/8 deployed)', 'A visible cue says the setup is paused and can be resumed', async () => { await L.click(back); await P.waitForTimeout(1200); out.left = await snap(); });
L.observe(`Before leaving: ${JSON.stringify({ brand: out.before.brand, status: out.before.status, nav: out.before.nav })}. After Back to board editor: brand "${out.left.brand}", status bar ${JSON.stringify(out.left.status)}, open panel ${JSON.stringify(out.left.panel)}, "Battle paused" in page text ${out.left.pausedAnywhere}, in a title ${out.left.pausedInTitle}.`);
await L.step('Open the Battle panel and read its progress line', 'The panel offers Resume current setup', async () => { await h.ensurePanel('Battle panel'); await P.waitForTimeout(900); out.reopened = await snap(); });
L.observe(`Reopened Battle panel: hints ${JSON.stringify(out.reopened.hints)}, Resume current setup present ${out.reopened.resume}, status bar ${JSON.stringify(out.reopened.status)}, "Battle paused" in page text ${out.reopened.pausedAnywhere}.`);
const resume = await visibleButton(/^Resume current setup$/);
if (!resume) return { stop: 'no resume', out };
await L.step('Press "Resume current setup"', 'The setup returns exactly as it was left (8/8, same positions)', async () => { await L.click(resume); await P.waitForTimeout(1300); out.resumed = await snap(); });
out.sameRoster = JSON.stringify(out.resumed.roster) === JSON.stringify(out.before.roster);
L.observe(`After Resume: brand "${out.resumed.brand}", nav ${JSON.stringify(out.resumed.nav)}, status ${JSON.stringify(out.resumed.status)}; roster identical to before leaving: ${out.sameRoster} (${JSON.stringify(out.resumed.roster)}).`);
const back2 = await visibleButton(/^Back to board editor$/);
const saveBoard = P.locator('header button', { hasText: /Save board/ });
if (!back2 || !(await h.probe(saveBoard)).enabled) return { stop: 'back2/save', out };
await L.step('Press "Back to board editor" again, then press "Save board" in the toolbar and read the status bar', 'After leaving, the Save board notice ("Board saved in this browser…") is shown in the status bar', async () => {
  await L.click(back2); await P.waitForTimeout(1100); out.left2 = await snap();
  await L.click(saveBoard); await P.waitForTimeout(900); out.saved = await snap();
});
out.named = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null'); return b ? { name: b.name, structures: b.structures.length } : null; });
L.observe(`After leaving the second time: status bar ${JSON.stringify(out.left2.status)}. After Save board: status bar ${JSON.stringify(out.saved.status)}; the named save holds ${JSON.stringify(out.named)}.`);
await L.step('Open the Battle panel and press "Resume current setup" to continue the setup for M22-03', 'The 8/8 setup is active again', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.resumed2 = await snap();
});
L.observe(`Resumed again: brand "${out.resumed2.brand}", nav ${JSON.stringify(out.resumed2.nav)}, status ${JSON.stringify(out.resumed2.status)}, roster identical to the original ${JSON.stringify(out.resumed2.roster) === JSON.stringify(out.before.roster)}.`);
out.errors = L.active.errors;
return out;
