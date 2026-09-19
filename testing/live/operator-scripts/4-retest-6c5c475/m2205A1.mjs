if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const gset = async (loc, v) => { if ((await loc.count()) !== 1 || !(await loc.isVisible()) || !(await loc.isEnabled())) return 'unavailable'; await setValue(loc, v); return 'set'; };
const water = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.structures.filter(s => s.type === 'water').map(s => s.name + '@' + s.x + ',' + s.y + ' ' + s.parts.map(p => p.w + 'x' + p.d).join(';')); });
const sum = P.locator('summary', { hasText: /^Dimensions & appearance$/ });
out.pre = { sum: await h.probe(sum), water: await water() };
if (!out.pre.sum.visible) return { aborted: 'summary not visible', out };
L.startMission('M22-05A');
await L.step('Recorded setup: in the structure inspector for "Test Rivers / lakes", open "Dimensions & appearance"', 'Position X and Position Y become visible', async () => { await openSummaryIn(P.locator('body'), 'Dimensions & appearance'); });
out.fields = { x: await h.probe(P.locator('input[aria-label="Position X"]')), y: await h.probe(P.locator('input[aria-label="Position Y"]')) };
L.observe(`Position X ${JSON.stringify(out.fields.x)}, Position Y ${JSON.stringify(out.fields.y)}.`);
if (!out.fields.x.visible || !out.fields.y.visible) return { stop: 'fields hidden', out };
await L.step('Recorded setup: type 31 into Position X and 23 into Position Y', 'The 2 × 2 water feature moves to 31,23', async () => {
  out.sx = await gset(P.locator('input[aria-label="Position X"]'), 31); out.sy = await gset(P.locator('input[aria-label="Position Y"]'), 23);
  out.water = await water();
});
L.observe(`Set X ${out.sx}, Y ${out.sy}; water now ${JSON.stringify(out.water)}.`);
if (!/@31,23/.test(out.water.join(' '))) return { stop: 'water not moved', out };
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
await L.step('Recorded setup: close the Structures panel, open the Battle panel, keep Team Alpha + Team Bravo selected, name the battle "QA Retest D5" and press Begin setup', 'A new 8-unit setup opens on the edited board', async () => {
  await h.ensurePanelClosed('Structures panel'); await P.waitForTimeout(300);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') { await press(b); } }
  out.name = await gset(bp().locator('textarea[aria-label="Battle name"]'), 'QA Retest D5');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(900);
  out.begun = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, nav: [...document.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()), readiness: document.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim(), panelRight: Math.round(document.querySelector('aside[id^="workspace-panel-"]')?.getBoundingClientRect().right ?? 0) }));
});
L.observe(`Name ${out.name}; Begin setup ${out.begin}; ${JSON.stringify(out.begun)}.`);
return out;
