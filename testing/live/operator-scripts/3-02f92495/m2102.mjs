// M21-02 - Accessibility and visual states. Sources: AuthoringDialog.tsx (showModal, Tab/Shift+Tab wrap, Esc -> onCancel, focus
// returns to the opener); FormError role=alert; BoardScene.tsx enableDamping={!cleanDisplay && !reducedMotion} with a live
// matchMedia('(prefers-reduced-motion: reduce)') listener; in Select mode the RIGHT button orbits.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const PANELS = ['Toggle Board panel', 'Toggle Structures panel', 'Toggle Objects panel', 'Toggle Camera panel', 'Toggle Mechanics panel', 'Toggle Library panel', 'Toggle Battle panel', 'Toggle Field guide'];
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(400); return 'pressed'; };
const toggle = async (label, want) => { const b = P.locator(`button[aria-label="${label}"]`); if ((await b.count()) !== 1 || !(await b.isVisible())) return 'toggle unavailable'; const open = (await b.getAttribute('aria-expanded')) === 'true'; if (open !== want) { await L.click(b); await P.waitForTimeout(450); } return (await b.getAttribute('aria-expanded')) === 'true' ? 'open' : 'closed'; };
const scan = (scope) => P.evaluate((sel) => {
  const root = sel ? document.querySelector(sel) : document; if (!root) return null;
  const visible = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]');
  const nameOf = (e) => { const l = e.getAttribute('aria-label'); if (l && l.trim()) return l.trim(); const lb = e.getAttribute('aria-labelledby'); if (lb) { const t = lb.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? '').join(' ').trim(); if (t) return t; } const t = (e.textContent ?? '').replace(/\s+/g, ' ').trim(); if (t) return t; const ti = e.getAttribute('title'); return ti && ti.trim() ? ti.trim() : ''; };
  const buttons = [...root.querySelectorAll('button')].filter(visible);
  const iconOnly = buttons.filter(b => !(b.textContent ?? '').trim());
  const unnamed = buttons.filter(b => !nameOf(b)).map(b => b.outerHTML.slice(0, 120));
  const fields = [...root.querySelectorAll('input:not([type="hidden"]), select, textarea')].filter(visible);
  const unlabeled = fields.filter(f => !f.getAttribute('aria-label') && !f.getAttribute('aria-labelledby') && !f.closest('label') && !(f.id && document.querySelector(`label[for="${f.id}"]`))).map(f => f.outerHTML.slice(0, 120));
  const disabled = [...root.querySelectorAll('button:disabled, input:disabled, select:disabled, textarea:disabled, fieldset:disabled button')].filter(visible);
  const withReason = disabled.filter(d => d.getAttribute('title') || d.getAttribute('aria-describedby'));
  return { buttons: buttons.length, iconOnly: iconOnly.length, iconOnlyNames: iconOnly.map(nameOf).slice(0, 12), unnamed, fields: fields.length, unlabeled, disabled: disabled.length, disabledWithReason: withReason.length, reasonExamples: withReason.slice(0, 4).map(d => nameOf(d) + ' — ' + (d.getAttribute('title') ?? '')), noReasonExamples: disabled.filter(d => !d.getAttribute('title') && !d.getAttribute('aria-describedby')).slice(0, 5).map(nameOf) };
}, scope);
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'BOARD EDITOR') return { aborted: 'precondition', pre };

L.startMission('M21-02');

const c1 = { panels: {} };
await L.step('Scan the base workspace (top bar, rail, canvas tools, inspector with Building 02 selected), then open each panel (Board, Structures, Objects, Camera, Mechanics, Library, Battle, Field guide) and scan it: every visible button\'s accessible name, icon-only buttons, unlabeled fields, and disabled controls with a reason (title or aria-describedby)', 'Icon-only buttons have accessible names, and disabled controls expose a reason where the UI provides one', async () => {
  for (const l of PANELS) await toggle(l, false);
  c1.base = await scan(null);
  for (const l of PANELS) { await toggle(l, true); await P.waitForTimeout(250); c1.panels[l.replace('Toggle ', '')] = await scan('aside[id^="workspace-panel-"]'); await toggle(l, false); }
});
const totals = Object.values(c1.panels).concat([c1.base]).filter(Boolean);
c1.unnamed = totals.flatMap(x => x.unnamed); c1.unlabeled = totals.flatMap(x => x.unlabeled);
L.observe(`Base ${JSON.stringify(c1.base)}. Panels ${JSON.stringify(Object.fromEntries(Object.entries(c1.panels).map(([k, v]) => [k, v && { buttons: v.buttons, iconOnly: v.iconOnly, iconOnlyNames: v.iconOnlyNames, unnamed: v.unnamed.length, fields: v.fields, unlabeled: v.unlabeled, disabled: v.disabled, withReason: v.disabledWithReason, reasonExamples: v.reasonExamples, noReason: v.noReasonExamples }])))}. Unnamed buttons overall ${JSON.stringify(c1.unnamed)}; unlabeled fields overall ${JSON.stringify(c1.unlabeled)}.`);

const c2 = {};
await L.step('Library panel > Stats > New Stat: read where focus lands, press Tab repeatedly and Shift+Tab from the first control, then Esc and read where focus returns; open New Stat again, clear the name, press Save and read the alert; Close', 'Dialogs trap focus and return it on close, and validation errors are announced through role=alert or role=status', async () => {
  await toggle('Toggle Library panel', true); await P.waitForTimeout(600);
  c2.stats = await gBtn(cat('Stats'));
  const opener = P.locator('button[aria-label="New Stat"]');
  c2.open = await gBtn(opener); await P.waitForTimeout(500);
  const where = () => P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); const a = document.activeElement; return { inDialog: !!d && !!a && d.contains(a), el: a ? a.tagName + ':' + (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 25)) : null, dialog: d?.getAttribute('aria-label') ?? null }; });
  c2.initial = await where();
  const items = await P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); return d ? [...d.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex="0"]')].filter(n => n.checkVisibility() && n.getClientRects().length > 0).length : 0; });
  c2.focusables = items;
  c2.tabs = [];
  if (c2.initial.dialog) { for (let i = 0; i < items + 3; i++) { await P.keyboard.press('Tab'); await P.waitForTimeout(80); c2.tabs.push(await where()); } }
  c2.allInside = c2.tabs.length > 0 && c2.tabs.every(t => t.inDialog);
  const first = await P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); const f = d ? [...d.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex="0"]')].filter(n => n.checkVisibility() && n.getClientRects().length > 0)[0] : null; if (f) f.focus(); return f ? f.tagName + ':' + (f.getAttribute('aria-label') || f.textContent.trim().slice(0, 25)) : null; });
  c2.first = first; await P.keyboard.press('Shift+Tab'); await P.waitForTimeout(100); c2.shiftTab = await where();
  if (c2.initial.dialog) { await P.keyboard.press('Escape'); await P.waitForTimeout(600); }
  c2.afterEsc = await P.evaluate(() => { const a = document.activeElement; return { dialogOpen: !!document.querySelector('dialog.authoring-dialog[open]'), focus: a ? a.tagName + ':' + (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 25)) : null }; });
  c2.reopen = await gBtn(opener); await P.waitForTimeout(500);
  const D = P.locator('dialog.authoring-dialog[open]');
  const nm = D.locator('textarea[aria-label="Stat name"]');
  if (await gv(nm)) { await L.click(nm); await nm.fill(''); await P.keyboard.press('Tab'); await P.waitForTimeout(200); c2.cleared = true; }
  c2.save = await gBtn(dialogButton('Save')); await P.waitForTimeout(500);
  c2.alert = await P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); const a = d?.querySelector('[role="alert"]'); return a ? { text: a.textContent, focused: document.activeElement === a, live: a.getAttribute('aria-live') } : null; });
  c2.statusRegions = await P.evaluate(() => [...document.querySelectorAll('[role="status"]')].filter(e => e.getClientRects().length > 0).map(e => e.textContent.trim().slice(0, 60)).filter(Boolean).slice(0, 6));
  if ((await D.count()) === 1) c2.close = await gBtn(dialogButton('Close'));
  await toggle('Toggle Library panel', false);
});
L.observe(`Stats ${c2.stats}; New Stat ${c2.open}; focus on open ${JSON.stringify(c2.initial)}; ${c2.focusables} focusable controls; ${c2.tabs.length} Tab presses stayed inside the dialog: ${c2.allInside} (${JSON.stringify(c2.tabs.map(t => t.el))}). Shift+Tab from the first control (${c2.first}) went to ${JSON.stringify(c2.shiftTab)}. Esc: ${JSON.stringify(c2.afterEsc)}. Reopen ${c2.reopen}; name cleared ${c2.cleared}; Save ${c2.save}: alert ${JSON.stringify(c2.alert)}; visible status regions ${JSON.stringify(c2.statusRegions)}; Close ${c2.close}.`);

const c3 = {};
await L.step('Close the inspector (clearing the selection); with no reduced motion, right-drag on the board to orbit and release, sampling the canvas at 30, 200, 450 and 900 ms after release; then emulate prefers-reduced-motion: reduce and repeat; then clear the emulation', 'Emulated reduced motion turns off camera damping (not a full accessibility certification)', async () => {
  c3.deselect = await gBtn(P.locator('.inspector button[aria-label^="Close"]').first());
  const hash = () => P.evaluate(() => { const c = document.querySelector('.board-canvas canvas'); if (!c) return null; const d = c.toDataURL(); let h = 0; for (let i = 0; i < d.length; i += 11) h = (h * 31 + d.charCodeAt(i)) | 0; return h + ':' + d.length; });
  const cv = P.locator('.board-canvas canvas'); const box = (await cv.count()) >= 1 ? await cv.first().boundingBox() : null;
  if (!box) { c3.skipped = 'no canvas'; return; }
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const orbit = async () => { await P.mouse.move(cx, cy, { steps: 2 }); await P.waitForTimeout(200); await P.mouse.down({ button: 'right' }); await P.mouse.move(cx + 180, cy, { steps: 6 }); await P.mouse.up({ button: 'right' }); const t0 = Date.now(); const samples = []; for (const at of [30, 200, 450, 900]) { const wait = at - (Date.now() - t0); if (wait > 0) await P.waitForTimeout(wait); samples.push(await hash()); } await P.waitForTimeout(1500); return samples; };
  c3.mediaBefore = await P.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  c3.normal = await orbit();
  await P.emulateMedia({ reducedMotion: 'reduce' }); await P.waitForTimeout(600);
  c3.mediaReduce = await P.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  c3.reduced = await orbit();
  await P.emulateMedia({ reducedMotion: null }); await P.waitForTimeout(400);
  c3.mediaAfter = await P.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const distinct = (a) => new Set(a).size;
  c3.normalDistinct = distinct(c3.normal); c3.reducedDistinct = distinct(c3.reduced);
});
L.observe(`Deselect ${c3.deselect}. Reduced motion before ${c3.mediaBefore}. Without reduced motion, canvas samples after release (30/200/450/900 ms): ${JSON.stringify(c3.normal)} (${c3.normalDistinct} distinct). With prefers-reduced-motion: reduce (${c3.mediaReduce}): ${JSON.stringify(c3.reduced)} (${c3.reducedDistinct} distinct). Emulation cleared: ${!c3.mediaAfter}${c3.skipped ? ' SKIPPED: ' + c3.skipped : ''}.`);

out.c1 = { base: c1.base, panels: c1.panels, unnamed: c1.unnamed, unlabeled: c1.unlabeled }; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
