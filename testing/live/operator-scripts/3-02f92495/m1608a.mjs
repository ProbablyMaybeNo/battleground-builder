// M16-08 part 1 - Authored actions, interrupts and areas. Default authored package (reference battles use
// defaultMilestoneConfiguration): actions Support (self/ally, no roll, grants Shielded), Override (terrain/objective,
// hacking check), Suppressive fire (enemy, 2 AP, tags attack; area circle 3, range 18, per-target checks), Field dress,
// Cleanse, template actions. Interrupts: Overwatch (movement-path), Counter-shot (before-resolution on attack tags,
// optional). Source: MilestonePlay (LEGAL ACTIONS: "Authored action", "Authored action target", Execute; "Area
// preview", "Show template on board"; "Pending interrupt" with Resolve reaction / Pass; "Pending area resolution"
// "MULTI-TARGET / i OF n" with "Resolve next target").
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const authored = () => cc().evaluate(c => { const lab = (t) => [...c.querySelectorAll('label')].find(l => l.querySelector('span')?.textContent === t); const sel = (t) => { const l = lab(t); const e = l?.querySelector('select'); return e ? { aria: e.getAttribute('aria-label'), value: e.selectedOptions[0]?.textContent, options: [...e.options].map(o => o.textContent) } : null; }; const legal = [...c.querySelectorAll('.section-label')].find(s => s.textContent === 'LEGAL ACTIONS'); const box = legal?.parentElement; return { action: sel('Authored action'), target: sel('Authored action target'), hints: box ? [...box.querySelectorAll('p.hint')].map(p => p.textContent).slice(0, 6) : null, execute: [...c.querySelectorAll('button')].filter(b => /^Execute /.test(b.textContent.trim())).map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')), showTemplate: [...c.querySelectorAll('button')].filter(b => /Show template on board/.test(b.textContent)).map(b => b.disabled ? 'disabled' : 'enabled') }; });
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-08');

const r = await L.step('Recorded setup: load the Summed roll-over reference battle (default authored package; Cyan to act); select Scout #1 (Cyan, 5 / 7) and read the LEGAL ACTIONS section', 'The authored action and target selects list the legal options', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
  out.load = await loadRef('Summed roll-over');
  await selectActive('^Scout #1 '); out.a0 = await authored(); out.unit = (await bstate()).unitHint;
});
L.observe(`Load ${JSON.stringify(out.load)}. Scout #1 "${out.unit}". LEGAL ACTIONS: ${JSON.stringify(out.a0)}.`);
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
