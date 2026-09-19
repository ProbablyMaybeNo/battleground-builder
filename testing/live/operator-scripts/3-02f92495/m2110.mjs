// M21-10 - Package authoring detail views and rule removal. Source: MilestoneAuthoring.tsx (tabs system/actions/…/resources; "Definition"
// select; Multi "Target kinds" = aria-pressed buttons self/ally/enemy/terrain/objective; details "Actor & target restrictions" with
// "Actor tags (comma separated)" etc.; details "Technical details" <code>id</code> + "Copy definition ID"; nav "Resource views"
// Pools/Recovery; system tab Export -> download(draft) i.e. the unsaved draft). Save system is NOT pressed (campaign rule after D9):
// the edited settings are verified in the exported draft, then Cancel. Mechanics lab: RuleEditor "Remove rule"; Sandbox state
// "Elapsed ticks"; Test mechanic saves a run to IndexedDB nexus.simulation.v1 "runs" with the draft mechanic and elapsedTicks.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const out = {};
const D = () => P.locator('dialog.authoring-dialog[open]');
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(450); return 'pressed'; };
const gFill = async (loc, v) => { if (!(await gv(loc))) return 'unavailable'; await setValue(loc, v); return 'set'; };
const openSum = async (scope, test) => { const loc = scope.locator('summary'); const k = await loc.count(); for (let i = 0; i < k; i++) { const s = loc.nth(i); const t = ((await s.textContent()) ?? '').trim(); if (test(t) && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return t; } } return null; };
const tab = (t) => D().locator('button', { hasText: new RegExp('^' + t + '$') });
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const kinds = () => P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); const f = [...(d?.querySelectorAll('.field') ?? [])].find(x => x.querySelector(':scope > span')?.textContent === 'Target kinds'); return f ? [...f.querySelectorAll('button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')) : null; });
const dlgMsg = () => P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); return d ? [...d.querySelectorAll('[role="status"], [role="alert"]')].map(p => p.textContent.trim()).filter(Boolean) : null; });
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (pre !== 'BATTLE SETUP') return { aborted: 'precondition', pre };
const sysBefore = await P.evaluate(() => localStorage.getItem('nexus.manual-mechanics.v1'));

L.startMission('M21-10');

const c1 = {};
await L.step('Setup Rules & play > "Author actions, effects and advanced rules": actions tab — read the Definition and Target kinds, toggle "objective"; open "Actor & target restrictions" and set Actor tags "qa-tag"; open "Technical details" and press "Copy definition ID"; resources tab — switch Resource views Pools/Recovery; system tab — Export the draft and read it; Cancel (Save system is not used, per D9)', '"Resource views", "Target kinds", "Actor & target restrictions" and "Technical details" show and save their settings', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
  const nav = bp().locator('nav[aria-label="Battle setup views"] button');
  if ((await nav.count()) >= 2 && (await nav.nth(1).getAttribute('aria-pressed')) !== 'true') { await L.click(nav.nth(1)); await P.waitForTimeout(500); }
  c1.open = await gBtn(bp().locator('button', { hasText: /^Author actions, effects and advanced rules$/ })); await P.waitForTimeout(700);
  c1.title = await P.evaluate(() => document.querySelector('dialog.authoring-dialog[open]')?.getAttribute('aria-label') ?? null);
  c1.actions = await gBtn(tab('actions'));
  c1.definition = await P.evaluate(() => { const s = document.querySelector('dialog.authoring-dialog[open] select[aria-label="Definition"]'); return s ? { value: s.value, label: s.selectedOptions[0]?.textContent, count: s.options.length } : null; });
  c1.kinds0 = await kinds();
  const obj = D().locator('.field', { hasText: 'Target kinds' }).locator('button', { hasText: /^objective$/ });
  c1.toggle = await gBtn(obj); c1.kinds1 = await kinds();
  c1.restr = await openSum(D(), t => t === 'Actor & target restrictions');
  c1.restrFields = await P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); const det = [...(d?.querySelectorAll('details') ?? [])].find(x => x.querySelector('summary')?.textContent === 'Actor & target restrictions'); return det ? [...det.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label') + '=' + e.value) : null; });
  c1.tags = await gFill(D().locator('[aria-label="Actor tags (comma separated)"]'), 'qa-tag');
  c1.tech = await openSum(D(), t => t === 'Technical details');
  c1.id = await P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); const det = [...(d?.querySelectorAll('details') ?? [])].find(x => x.querySelector('summary')?.textContent === 'Technical details' && x.open); return det?.querySelector('code')?.textContent ?? null; });
  c1.copy = await gBtn(D().locator('button[aria-label="Copy definition ID"]')); await P.waitForTimeout(400); c1.copyMsg = await dlgMsg();
  c1.clipboard = await P.evaluate(async () => { try { return await navigator.clipboard.readText(); } catch (e) { return 'unreadable: ' + String(e).slice(0, 60); } });
  c1.resources = await gBtn(tab('resources'));
  const rv = () => P.evaluate(() => { const n = document.querySelector('dialog.authoring-dialog[open] nav[aria-label="Resource views"]'); const d = document.querySelector('dialog.authoring-dialog[open]'); return { nav: n ? [...n.querySelectorAll('button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')) : null, labels: [...(d?.querySelectorAll('.section-label') ?? [])].map(s => s.textContent).filter(t => /POOL|RECOVER/i.test(t)) }; });
  c1.rv0 = await rv();
  c1.toRecovery = await gBtn(D().locator('nav[aria-label="Resource views"] button', { hasText: /^Recovery$/ })); c1.rv1 = await rv();
  c1.toPools = await gBtn(D().locator('nav[aria-label="Resource views"] button', { hasText: /^Pools$/ })); c1.rv2 = await rv();
  c1.system = await gBtn(tab('system'));
  const before = new Set(downloads());
  c1.export = await gBtn(D().locator('button', { hasText: /^Export$/ })); await P.waitForTimeout(1500);
  c1.file = downloads().find(f => !before.has(f)) ?? null;
  if (c1.file) { const j = JSON.parse(fs.readFileSync(path.join(L.directory, c1.file), 'utf8')); const a = (j.system?.actions ?? []).find(x => x.id === c1.definition?.value); c1.exported = a ? { name: a.name, targets: a.eligibility?.targets, actorTags: a.eligibility?.actorTags ?? null } : { keys: Object.keys(j).slice(0, 10), note: 'action not found' }; }
  c1.cancel = await gBtn(D().locator('button', { hasText: /^Cancel$/ })); await P.waitForTimeout(500);
  c1.closed = !(await P.evaluate(() => !!document.querySelector('dialog.authoring-dialog[open]')));
  c1.sysAfter = await P.evaluate(() => localStorage.getItem('nexus.manual-mechanics.v1'));
});
L.observe(`Open ${c1.open}: "${c1.title}". actions ${c1.actions}; Definition ${JSON.stringify(c1.definition)}; Target kinds ${JSON.stringify(c1.kinds0)} -> toggle objective ${c1.toggle} -> ${JSON.stringify(c1.kinds1)}. Restrictions ${c1.restr}: ${JSON.stringify(c1.restrFields)}; Actor tags ${c1.tags}. Technical details ${c1.tech}: id "${c1.id}"; Copy definition ID ${c1.copy}: ${JSON.stringify(c1.copyMsg)}; clipboard "${c1.clipboard}". resources ${c1.resources}: ${JSON.stringify(c1.rv0)}; Recovery ${c1.toRecovery} ${JSON.stringify(c1.rv1)}; Pools ${c1.toPools} ${JSON.stringify(c1.rv2)}. system ${c1.system}; Export ${c1.export} -> ${c1.file} ${JSON.stringify(c1.exported)}. Cancel ${c1.cancel}; dialog closed ${c1.closed}; saved system before ${sysBefore === null ? 'absent' : 'present'}, after ${c1.sysAfter === null ? 'absent' : 'present'}.`);

const c2 = {};
await L.step('Mechanics panel: Edit "QA binding check" > Advanced > Outcome rules: press "Remove rule" on "QA wound"; Sandbox state: Elapsed ticks 7; Test view: seed 42, Test mechanic; read the audit and the saved test run (not saving the mechanic)', '"Remove rule" removes an outcome rule, and "Elapsed ticks" is accepted and saved in advanced mechanics', async () => {
  await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);
  const entry = P.locator('section[aria-label="Mechanics library"] .mechanic-library-entry').filter({ has: P.locator('strong', { hasText: /^QA binding check$/ }) });
  c2.edit = await gBtn(entry.locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(800);
  c2.adv = await gBtn(D().locator('nav[aria-label="Mechanic views"] button', { hasText: /^Advanced$/ }));
  c2.enabled = await P.evaluate(() => document.querySelector('dialog.authoring-dialog[open] input[aria-label="Advanced mechanics enabled"]')?.checked ?? null);
  c2.rulesOpen = await openSum(D(), t => /^Outcome rules/.test(t));
  const rulesState = () => P.evaluate(() => { const d = document.querySelector('dialog.authoring-dialog[open]'); return { summaries: [...(d?.querySelectorAll('summary') ?? [])].map(s => s.textContent.trim()).filter(t => /^Outcome rules|QA wound/.test(t)), removeButtons: [...(d?.querySelectorAll('button') ?? [])].filter(b => b.textContent.trim() === 'Remove rule').length, names: [...(d?.querySelectorAll('textarea, input') ?? [])].filter(e => /Rule \d+ name|rule name/i.test(e.getAttribute('aria-label') ?? '')).map(e => e.value) }; });
  c2.before = await rulesState();
  const rm = D().locator('button', { hasText: /^Remove rule$/ });
  c2.remove = (await rm.count()) >= 1 && await rm.first().isVisible() ? (await L.click(rm.first()), 'pressed') : 'no Remove rule button';
  await P.waitForTimeout(400); c2.after = await rulesState();
  c2.sandbox = await openSum(D(), t => /^Sandbox state/.test(t));
  c2.ticks = await gFill(D().locator('input[aria-label="Elapsed ticks"]'), 7);
  c2.ticksValue = await P.evaluate(() => document.querySelector('dialog.authoring-dialog[open] input[aria-label="Elapsed ticks"]')?.value ?? null);
  c2.test = await gBtn(D().locator('nav[aria-label="Mechanic views"] button', { hasText: /^Test$/ }));
  c2.seed = await gFill(D().locator('input[aria-label="Random seed"]'), 42);
  const runsBefore = await P.evaluate(() => new Promise(res => { const r = indexedDB.open('nexus.simulation.v1'); r.onsuccess = () => { const db = r.result; const q = db.transaction('runs').objectStore('runs').count(); q.onsuccess = () => { db.close(); res(q.result); }; }; }));
  c2.run = await gBtn(D().locator('button', { hasText: /^\s*Test mechanic\s*$/ })); await P.waitForTimeout(2500);
  c2.msg = await dlgMsg();
  c2.result = await P.evaluate(() => { const s = document.querySelector('dialog.authoring-dialog[open] section[aria-label="Check result"]'); const a = document.querySelector('dialog.authoring-dialog[open] section[aria-label="Advanced outcome audit"]'); return { head: s?.querySelector('h3')?.textContent ?? null, audit: a ? a.innerText.replace(/\s+/g, ' ').slice(0, 300) : null }; });
  c2.stored = await P.evaluate(() => new Promise(res => { const r = indexedDB.open('nexus.simulation.v1'); r.onsuccess = () => { const db = r.result; const q = db.transaction('runs').objectStore('runs').getAll(); q.onsuccess = () => { db.close(); const all = q.result.map(x => x.value ?? x).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))); const last = all.at(-1); res({ count: all.length, last: last ? { createdAt: last.createdAt, mechanic: last.mechanic?.name, rules: (last.mechanic?.advanced?.rules ?? []).map(x => x.name), elapsedTicks: last.elapsedTicks ?? null, commandTicks: last.run?.commands?.[0]?.elapsedTicks ?? null } : null }); }; }; }));
  c2.runsBefore = runsBefore;
  c2.library = await P.evaluate(() => new Promise(res => { const r = indexedDB.open('nexus.simulation.v1'); r.onsuccess = () => { const db = r.result; const q = db.transaction('mechanics').objectStore('mechanics').getAll(); q.onsuccess = () => { db.close(); const m = q.result.map(x => x.value ?? x).find(x => x.name === 'QA binding check'); res(m ? (m.advanced?.rules ?? []).map(x => x.name) : null); }; }; }));
  c2.close = await gBtn(D().locator('header button.icon-button')); await P.waitForTimeout(500);
});
L.observe(`Edit QA binding check ${c2.edit}; Advanced ${c2.adv} (enabled ${c2.enabled}); Outcome rules ${c2.rulesOpen}: before ${JSON.stringify(c2.before)}; Remove rule ${c2.remove}; after ${JSON.stringify(c2.after)}. Sandbox ${c2.sandbox}; Elapsed ticks ${c2.ticks} (value ${c2.ticksValue}). Test ${c2.test}; seed ${c2.seed}; Test mechanic ${c2.run}: ${JSON.stringify(c2.msg)}; result ${JSON.stringify(c2.result)}. Runs ${c2.runsBefore} -> ${JSON.stringify(c2.stored)}. Saved mechanic's rules (not saved this time) ${JSON.stringify(c2.library)}. Closed with the header X ${c2.close}.`);

out.c1 = c1; out.c2 = c2;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
