// M18-01 part 1 - Policy controls: recorded setup (Summed roll-over reference battle, both teams Human).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
L.startMission('M18-01');
const r = await L.step('Recorded setup: load the Summed roll-over reference battle with "Configure both teams for automation" unticked; open "Automated players"', 'A live battle with the default authored package and both teams Human', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  out.load = await loadRef('Summed roll-over');
  const s = P.locator('summary', { hasText: /^Automated players$/ });
  if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); }
  out.section = await P.evaluate(() => { const x = document.querySelector('section[aria-label="Automated players"]'); return x ? { controls: [...x.querySelectorAll('select[aria-label$=" control"]')].map(e => e.getAttribute('aria-label') + '=' + e.selectedOptions[0]?.textContent), text: x.innerText.replace(/\s+/g, ' ').slice(0, 500) } : null; });
});
L.observe(`Load ${JSON.stringify(out.load)}. Automated players: ${JSON.stringify(out.section)}.`);
return out;
