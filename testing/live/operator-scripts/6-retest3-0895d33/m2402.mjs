if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const snap = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return { brand: document.querySelector('header small')?.textContent, status: document.querySelector('.status-notice')?.textContent ?? null, statusTitle: document.querySelector('.status-notice')?.getAttribute('title') ?? null, pausedAnywhere: /Battle paused/.test(document.body.innerText), nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()) : null, roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent) : null, resume: a ? [...a.querySelectorAll('button')].some(b => b.textContent.trim() === 'Resume current setup') : null }; });
L.startMission('M24-02');
out.before = await snap();
if (out.before.brand !== 'BATTLE SETUP') return { aborted: 'expected an active setup', out };
await L.step('Press "Back to board editor" while the setup is in progress (8/8 deployed) and read the status bar and the page text', 'A visible cue says the setup is paused and can be resumed', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.left = await snap();
});
L.observe(`Before leaving: ${JSON.stringify({ nav: out.before.nav, roster: out.before.roster?.slice(0, 2) })}. After "Back to board editor": brand "${out.left.brand}", status bar ${JSON.stringify(out.left.status)} (title ${JSON.stringify(out.left.statusTitle)}), "Battle paused" anywhere in the page ${out.left.pausedAnywhere}.`);
await L.step('Open the Battle panel and press "Resume current setup"', 'The setup returns exactly as it was left', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  out.panel = await snap();
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.resumed = await snap();
});
out.same = JSON.stringify(out.resumed.roster) === JSON.stringify(out.before.roster);
L.observe(`Reopened panel: Resume current setup present ${out.panel.resume}; status ${JSON.stringify(out.panel.status)}. After Resume: brand "${out.resumed.brand}", nav ${JSON.stringify(out.resumed.nav)}, status ${JSON.stringify(out.resumed.status)}; roster identical to before leaving: ${out.same}.`);
out.errors = L.active.errors;
return out;
