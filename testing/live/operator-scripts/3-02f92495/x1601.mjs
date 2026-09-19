if (!L.active || L.active.id !== 'M16-01') return { aborted: 'M16-01 not active' };
const o = {};
const r = await L.step('Open "Automated players" in the automated Summed roll-over battle and read its status line, team controls and the Run / Pause automation buttons', 'Both teams are automated and automation is paused', async () => {
  const s = bp().locator('summary', { hasText: /^Automated players$/ });
  if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); }
  o.section = await P.evaluate(() => { const x = document.querySelector('section[aria-label="Automated players"]'); return x ? { text: x.innerText.replace(/\s+/g, ' ').slice(0, 900), controls: [...x.querySelectorAll('select[aria-label$=" control"]')].map(e => e.getAttribute('aria-label') + '=' + e.selectedOptions[0]?.textContent) } : null; });
  const b = (await bstate()).buttons; o.run = b?.['Run automation']; o.pause = b?.['Pause automation'];
});
L.observe(`Automated players: ${JSON.stringify(o.section)}. Run automation ${o.run}; Pause automation ${o.pause}.`);
o.errors = L.active.errors;
return o;
