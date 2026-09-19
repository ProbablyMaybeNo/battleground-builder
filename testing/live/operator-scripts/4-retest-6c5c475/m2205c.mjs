if (!L.active || L.active.id !== 'M22-05') return { aborted: 'M22-05 not active' };
const out = {};
const water = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.structures.filter(s => s.type === 'water').map(s => s.name + '@' + s.x + ',' + s.y + ' ' + s.parts.map(p => p.w + 'x' + p.d).join(';')); });
await L.step('Recorded setup: type 31 into Position X and 23 into Position Y for "Test Rivers / lakes"', 'The 2 × 2 water feature moves to 31,23, in view beside the Battle panel', async () => {
  await setValue(P.locator('input[aria-label="Position X"]'), 31); await setValue(P.locator('input[aria-label="Position Y"]'), 23);
  out.water = await water(); out.notice = await P.evaluate(() => document.querySelector('.status-notice')?.textContent);
});
L.observe(`Water now ${JSON.stringify(out.water)}; status bar ${JSON.stringify(out.notice)}.`);
if (!/@31,23/.test(out.water.join(' '))) return { stop: 'water not moved', out };
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\d+ units') });
await L.step('Recorded setup: close the Structures panel, open the Battle panel, keep Team Alpha + Team Bravo selected, name the battle "QA Retest D5" and press Begin setup', 'A new 8-unit setup opens on the edited board', async () => {
  await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(300);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.getAttribute('aria-pressed')) !== 'true') { await L.click(b); await P.waitForTimeout(250); } }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); await L.click(nm); await nm.fill('QA Retest D5'); await P.keyboard.press('Tab');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1300);
  out.begun = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, nav: [...document.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()), readiness: document.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() }));
});
L.observe(`Setup: ${JSON.stringify(out.begun)}.`);
return out;
