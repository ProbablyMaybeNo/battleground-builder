if (!L.active || L.active.id !== 'M14-05') return { aborted: 'M14-05 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; const scr = (x, y) => coords.screenFor(cal, x, y);
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const roster = () => bp().locator('.deployment-roster button');
const unitSec = () => bp().locator('section[aria-label="Selected unit"]');
const cs = () => bp().locator('section[aria-label="Battle start"]');
const st = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); const s = a?.querySelector('section[aria-label="Battle start"]'); return { brand: document.querySelector('header small')?.textContent, badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(), nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0] ?? null : null, roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent) : null, startMsg: s ? [...s.querySelectorAll('[role="alert"],[role="status"]')].map(p => p.textContent.trim()) : null, combat: a?.querySelector('section[aria-label="Combat controls"] .section-label')?.textContent ?? null, combatMsg: a ? [...a.querySelectorAll('section[aria-label="Combat controls"] [role="status"], section[aria-label="Combat controls"] [role="alert"]')].map(p => p.textContent.trim()).slice(0, 3) : null, rules: s ? Object.fromEntries([...s.querySelectorAll('select')].filter(e => /stat|structure|mechanic|Objective/.test(e.getAttribute('aria-label'))).map(e => [e.getAttribute('aria-label'), e.selectedOptions[0]?.textContent])) : null, nums: s ? Object.fromEntries([...s.querySelectorAll('input[type=number]')].map(i => [i.getAttribute('aria-label'), i.value])) : null }; });
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); };
const out = {};
out.rulesBefore = await st();
const r = await L.step('Investigation of the refusal: on the Deploy tab move the two units standing in the river (Alpha Trooper 15.5, 5.5 and Bravo Trooper 13.5, 5.5) to open ground at 12,22 and 12,25, then return to Rules & play and press Start battle', 'Record whether the setup starts once no unit stands in water', async () => {
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /^Deploy/ })); await P.waitForTimeout(400);
  for (const [i, x, y] of [[1, 12, 22], [5, 12, 25]]) {
    await L.click(roster().nth(i)); await P.waitForTimeout(300);
    await L.click(unitSec().locator('button', { hasText: /Return to reserve/ })); await P.waitForTimeout(300);
    await L.click(unitSec().locator('button', { hasText: /Arm placement/ })); await P.waitForTimeout(300);
    await clickAt(x, y);
  }
  out.moved = await st();
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  out.rulesKept = await st();
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  out.live = await st();
});
L.observe(`Moved: ${out.moved.nav}, roster ${JSON.stringify([out.moved.roster[1], out.moved.roster[5]])}. Rules still ${JSON.stringify(out.rulesKept.rules)} / ${JSON.stringify(out.rulesKept.nums)}. After Start: brand "${out.live.brand}", badge "${out.live.badge}", combat ${JSON.stringify(out.live.combat)}, messages ${JSON.stringify(out.live.combatMsg)}, start messages ${JSON.stringify(out.live.startMsg)}.`);
return out;
