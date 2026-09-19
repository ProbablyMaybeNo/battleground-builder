const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (!L.active || L.active.id !== 'M22-04') return { aborted: 'M22-04 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const cal = ctx.vars.cal; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
const roster = () => bp().locator('.deployment-roster button');
const state = () => P.evaluate(() => {
  const a = document.querySelector('aside[id^="workspace-panel-"]');
  return {
    nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim()) : null,
    readiness: a?.querySelector('details[aria-label="Deployment readiness"] summary')?.textContent?.trim() ?? null,
    roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => (b.classList.contains('selected') ? '*' : '') + b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent + ' / ' + b.querySelector('small')?.textContent) : null,
    selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null,
    ghost: document.querySelector('[data-testid="unit-placement-preview"]')?.textContent ?? null,
    status: document.querySelector('.status-notice')?.textContent ?? null,
    panelRight: a ? Math.round(a.getBoundingClientRect().right) : null,
    brand: document.querySelector('header small')?.textContent,
  };
});
const hover = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(350); return s; };
const clickAt = async (x, y) => { const s = await hover(x, y); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); return s; };
const TARGETS = [[22, 19], [24, 19], [26, 19], [28, 19], [22, 21], [24, 21], [26, 21], [28, 21]];
out.minSx = Math.min(...TARGETS.map(([x, y]) => scr(x, y).sx));
if (out.minSx < 620) return { aborted: 'targets too far left', out };
await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
out.pre = await state();
out.teams = await bp().locator('.entity-list button[aria-pressed]').evaluateAll(bs => bs.map(b => b.textContent.trim() + ' pressed=' + b.getAttribute('aria-pressed')));
out.teamCounts = { a: await teamBtn('Team Alpha').count(), b: await teamBtn('Team Bravo').count() };
out.name = await bp().locator('textarea[aria-label="Battle name"]').count();
out.begin = await h.probe(bp().locator('button', { hasText: /^Begin setup$/ }));
if (out.teamCounts.a !== 1 || out.teamCounts.b !== 1 || out.name !== 1 || !out.begin.visible) return { stop: 'battle panel locators', out };
await L.step('Recorded setup: in the Battle panel make sure Team Alpha and Team Bravo are selected, name the battle "QA Retest Battle" and press Begin setup', 'An 8-unit setup opens with every unit in reserve', async () => {
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.getAttribute('aria-pressed')) !== 'true') { await L.click(b); await P.waitForTimeout(250); } }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); await L.click(nm); await nm.fill('QA Retest Battle'); await P.keyboard.press('Tab');
  await L.click(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1300);
  out.begun = await state();
});
L.observe(`Teams before: ${JSON.stringify(out.teams)}. After Begin setup: ${JSON.stringify(out.begun)}.`);
if (!out.begun.nav || !/0\/8/.test(out.begun.nav.join(' ')) || out.begun.panelRight > 600) return { stop: 'setup not as expected', out };
out.placed = [];
for (let i = 0; i < 8; i++) {
  const [x, y] = TARGETS[i];
  const r = {};
  await L.step(`Select roster entry ${i + 1}, press "Arm placement", hover board cell ${x},${y} and click it`, 'The ghost reads CLICK TO DEPLOY and the click deploys the unit', async () => {
    await L.click(roster().nth(i)); await P.waitForTimeout(300);
    await L.click(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); await P.waitForTimeout(300);
    await hover(x, y); r.ghost = (await state()).ghost;
    await clickAt(x, y); const s = await state(); r.entry = s.roster[i]; r.nav = s.nav[0]; r.status = s.status;
  });
  L.observe(`Ghost at ${x},${y}: "${r.ghost}". After click: roster entry ${i + 1} "${r.entry}", ${r.nav}, status "${r.status}".`);
  out.placed.push(r);
}
out.final = await state();
return out;
