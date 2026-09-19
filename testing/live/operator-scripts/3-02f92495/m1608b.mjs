// M16-08 part 2 (after h16.mjs). Locators verified read-only first (st16.mjs): select[aria-label="Authored action"],
// select[aria-label="Authored action target"], button ^Execute  (all count 1, visible).
if (!L.active || L.active.id !== 'M16-08') return { aborted: 'M16-08 not active' };
const out = {};
const actSel = () => cc().locator('select[aria-label="Authored action"]');
const tgtSel = () => cc().locator('select[aria-label="Authored action target"]');
const exec = () => cc().locator('button', { hasText: /^Execute / });
const legal = () => cc().evaluate(c => { const l = [...c.querySelectorAll('.section-label')].find(s => s.textContent === 'LEGAL ACTIONS'); const box = l?.parentElement; return { hints: box ? [...box.querySelectorAll('p.hint')].map(p => p.textContent).slice(0, 8) : null, execute: [...c.querySelectorAll('button')].filter(b => /^Execute /.test(b.textContent.trim())).map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled') + (b.title ? ' [' + b.title + ']' : '')), preview: c.querySelector('[aria-label="Area preview"]')?.textContent?.replace(/\s+/g, ' ').slice(0, 300) ?? null, showTemplate: [...c.querySelectorAll('button')].filter(b => /Show template on board/.test(b.textContent)).map(b => b.disabled ? 'disabled' : 'enabled') }; });
const pending = () => cc().evaluate(c => ({ interrupt: c.querySelector('section[aria-label="Pending interrupt"]')?.textContent?.replace(/\s+/g, ' ') ?? null, area: c.querySelector('section[aria-label="Pending area resolution"]')?.textContent?.replace(/\s+/g, ' ') ?? null }));
const canvasSig = () => P.evaluate(() => { const gl = document.querySelector('canvas'); const c = document.createElement('canvas'); c.width = 240; c.height = 140; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 240, 140); return Array.from(g.getImageData(0, 0, 240, 140).data).filter((_, i) => i % 4 !== 3); });
const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) n++; return n; };
const choose = async (action, target) => { await actSel().selectOption(action); await P.waitForTimeout(250); await tgtSel().selectOption(target); await P.waitForTimeout(350); };
const lastEvent = async () => { const s = await bstate(); return { latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs(), unit: s.unitHint }; };

const c1 = {};
let r = await L.step('Scout #1: choose Support with an enemy target (Scout · enemy, Amber Scout #3) and read Execute; then Support with "Use selected unit / self" and Execute; then Override targeting the Relay terminal (demo-terminal) and Execute', 'The selects offer the authored actions and targets; an illegal target is gated with a reason; Support and the checked Override resolve', async () => {
  await selectActive('^Scout #1 ');
  await choose('support', 'unit:amber:unit:1:amber-scout'); c1.supportEnemy = await legal();
  await choose('support', ''); c1.supportSelf = await legal();
  c1.supportExec = await press(exec()); c1.supportResult = await lastEvent(); c1.afterSupport = await legal();
  await choose('override', 'terrain:demo-terminal'); c1.override = await legal();
  c1.overrideExec = await press(exec()); c1.overrideResult = await lastEvent();
});
L.observe(`Support -> enemy: ${JSON.stringify(c1.supportEnemy)}. Support -> self: ${JSON.stringify(c1.supportSelf)}; Execute ${c1.supportExec}: ${JSON.stringify(c1.supportResult)}; after ${JSON.stringify(c1.afterSupport?.hints)}. Override -> Relay terminal: ${JSON.stringify(c1.override)}; Execute ${c1.overrideExec}: ${JSON.stringify(c1.overrideResult)}.`);

const c3 = {};
r = await L.step('Scout #1: choose Suppressive fire targeting Amber Scout #3 (16 / 2); read the Area preview; press "Show template on board" and compare the board before and after', 'The area preview lists its targets and the template is drawn on the board', async () => {
  await selectActive('^Scout #1 ');
  await choose('suppressive-fire', 'unit:amber:unit:1:amber-scout'); c3.preview = await legal();
  const before = await canvasSig();
  c3.show = await press(cc().locator('button', { hasText: /^Show template on board$/ })); await P.waitForTimeout(800);
  const after = await canvasSig(); c3.changedPixels = diff(before, after); c3.totalPixels = before.length / 3;
});
L.observe(`Suppressive fire preview: ${JSON.stringify(c3.preview)}. Show template on board ${c3.show}: ${c3.changedPixels} of ${c3.totalPixels} sampled board pixels changed.`);

const c2 = { trail: [] };
r = await L.step('Execute Suppressive fire; while a Pending interrupt is shown, select the responding Amber scout and press "Resolve reaction" (first responder) or "Pass" (later ones); while a Pending area resolution is shown, select Scout #1 and press "Resolve next target"; repeat until nothing is pending', 'Counter-shot pauses the action with responder controls; Resolve reaction and Pass complete it; the area steps through its targets', async () => {
  await selectActive('^Scout #1 ');
  c2.exec = await press(exec()); c2.first = { ...(await pending()), ev: await lastEvent() };
  let reacted = false;
  for (let i = 0; i < 10; i++) {
    const p = await pending();
    if (p.interrupt) {
      let done = null;
      for (const re of ['^Scout #3 ', '^Scout #4 ']) {
        await selectActive(re);
        const b = cc().locator('section[aria-label="Pending interrupt"] button', { hasText: reacted ? /^Pass$/ : /^Resolve reaction$/ });
        if ((await b.count()) === 1 && await b.isEnabled()) { done = re + (reacted ? 'Pass' : 'Resolve reaction') + ':' + await press(b); reacted = true; break; }
      }
      c2.trail.push({ interrupt: p.interrupt, choice: done, ev: await lastEvent() });
      if (!done) break;
    } else if (p.area) {
      await selectActive('^Scout #1 ');
      const st = await press(cc().locator('section[aria-label="Pending area resolution"] button', { hasText: /^Resolve next target$/ }));
      c2.trail.push({ area: p.area, choice: 'Resolve next target:' + st, ev: await lastEvent() });
      if (st !== 'pressed') break;
    } else break;
  }
  c2.final = { ...(await pending()), ev: await lastEvent() };
  await selectActive('^Scout #1 '); c2.actor = (await bstate()).unitHint;
});
L.observe(`Execute ${c2.exec}; first ${JSON.stringify(c2.first)}. Trail ${JSON.stringify(c2.trail)}. Final ${JSON.stringify(c2.final)}; Scout #1 "${c2.actor}".`);

out.c1 = c1; out.c3 = c3; out.c2 = c2;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
