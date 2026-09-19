// M21-12 - Top bar home link. Source: App.tsx Toolbar: <a className="brand" href="#" aria-label="Nexus home" onClick={e=>e.preventDefault()}>
// — no handler beyond preventDefault. The M21-06 check ("returns to the editor home") was my inference from the label; this records
// the actual behaviour in a live battle and in the editor, by mouse and keyboard.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const home = () => P.locator('a[aria-label="Nexus home"]');
const snap = () => P.evaluate(() => { const c = document.querySelector('section[aria-label="Combat controls"]'); const log = c ? [...c.querySelectorAll('summary')].map(s => s.textContent).find(t => /^Full event log/.test(t)) ?? null : null; return { url: location.href, brand: document.querySelector('header small')?.textContent, header: c?.querySelector('.section-label')?.textContent ?? null, log, panel: document.querySelector('aside[id^="workspace-panel-"]')?.getAttribute('aria-label') ?? null, board: (() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth + ' s' + b.structures.length; })(), focus: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName }; });
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M21-12');

const c1 = {};
await L.step('In the live reference battle (Battle panel open): click "Nexus home", then focus it and press Enter; then Back to board editor and click "Nexus home" again; compare the state and URL each time', '"Nexus home" returns to the editor home without losing work', async () => {
  c1.link = await P.evaluate(() => { const a = document.querySelector('a[aria-label="Nexus home"]'); return a ? { href: a.getAttribute('href'), text: a.innerText.replace(/\s+/g, ' ').trim(), tabIndex: a.tabIndex } : null; });
  c1.b0 = await snap();
  if ((await home().count()) === 1 && await home().isVisible()) { await L.click(home()); await P.waitForTimeout(800); }
  c1.b1 = await snap();
  if ((await home().count()) === 1) { await home().focus(); await P.keyboard.press('Enter'); await P.waitForTimeout(800); }
  c1.b2 = await snap();
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); break; }
  c1.e0 = await snap();
  if ((await home().count()) === 1 && await home().isVisible()) { await L.click(home()); await P.waitForTimeout(800); }
  c1.e1 = await snap();
});
const same = (a, b) => ['url', 'brand', 'header', 'log', 'panel', 'board'].every(k => a?.[k] === b?.[k]);
c1.battleUnchanged = same(c1.b0, c1.b1) && same(c1.b0, c1.b2); c1.editorUnchanged = same(c1.e0, c1.e1);
L.observe(`Link ${JSON.stringify(c1.link)}. Battle before ${JSON.stringify(c1.b0)}; after click ${JSON.stringify(c1.b1)}; after Enter ${JSON.stringify(c1.b2)} (unchanged: ${c1.battleUnchanged}). Editor before ${JSON.stringify(c1.e0)}; after click ${JSON.stringify(c1.e1)} (unchanged: ${c1.editorUnchanged}).`);
out.c1 = c1;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
