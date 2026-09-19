// M13-05 - Stat bindings and sandbox, on a new plain mechanic "QA binding check" (1d6 + 0 >= 10;
// seed 42 rolls a 6). Profiles: QA Ranger Health 7 / Armor 2; QA Ranger Copy Health 3 / Armor 2
// plus Light armor x2 (+2 Armor bonus).
// Source: bindings resolve from the chosen acting/target unit's profile stats plus equipment
// bonuses (MechanicsPanel checkContext -> statBindings.resolveStatBindings). The Advanced "Sandbox
// state" values are sent to the engine for outcome rules only ("Sandbox values are used for rule
// checks and effects"). Check 2 is worded as sandbox values driving the binding, so both paths are
// exercised and the check is scored on the sandbox-value path, as worded.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const NAME = 'QA binding check';
const entry = (n) => mechPanel().locator('.mechanic-library-entry').filter({ has: P.locator('strong', { hasText: new RegExp('^' + n + '$') }) });
const stored = async () => (await mechanics()).find(m => m.name === NAME) ?? null;
const bview = () => mdlg().evaluate(d => ({
  actor: d.querySelector('select[aria-label="Acting unit for check"]')?.selectedOptions[0]?.textContent, target: d.querySelector('select[aria-label="Target unit for check"]')?.selectedOptions[0]?.textContent,
  summary: [...d.querySelectorAll('summary')].map(s => s.textContent.trim()).find(t => /^Unit stat bindings/.test(t)),
  bindings: [...d.querySelectorAll('select')].filter(s => /^Binding \d+ source$/.test(s.getAttribute('aria-label') || '')).map((s, i) => { const n = i + 1, sel = (k) => d.querySelector(`select[aria-label="Binding ${n} ${k}"]`)?.selectedOptions[0]?.textContent; return `${sel('source')} / ${sel('stat')} -> ${sel('destination')} x${d.querySelector(`input[aria-label="Binding ${n} multiplier"]`)?.value}`; }),
  addDisabled: [...d.querySelectorAll('button')].find(b => b.textContent.trim() === 'Add stat binding')?.disabled ?? null,
  hint: [...d.querySelectorAll('details.check-bindings p.hint')].map(p => p.textContent.trim()),
}));
const openBindings = async () => { await L.click(mview('Definition')); await P.waitForTimeout(300); await openDetails(/^Unit stat bindings/); };
const testSeed = async (seed) => {
  await L.click(mview('Test')); await P.waitForTimeout(300);
  await setValue(mdlg().locator('input[aria-label="Random seed"]'), seed);
  await L.click(mbtn('Test mechanic')); await P.waitForTimeout(2500);
  return mdlg().evaluate(d => { const s = d.querySelector('section[aria-label="Check result"]'); return { head: s?.querySelector('h3')?.textContent ?? null, lines: s ? [...s.querySelectorAll(':scope > .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent) : null, contributions: s ? [...s.querySelectorAll('[aria-label="Stat contributions"] p.hint')].map(p => p.textContent.trim()) : null, alert: d.querySelector('[role="alert"]')?.textContent ?? null }; });
};
const selectBinding = async (n, k, label) => { await mdlg().locator(`select[aria-label="Binding ${n} ${k}"]`).selectOption({ label }); await P.waitForTimeout(250); };
if (await stored()) return { aborted: 'QA binding check exists' };
await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);

L.startMission('M13-05');

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
let r = await L.step('New mechanic "QA binding check" (1d6 + 0, at least 10): Acting unit QA Ranger, Target unit QA Ranger Copy; add binding 1 (Acting unit / Health -> Roll modifier x1) and binding 2 (Target unit / Armor -> Target x1); Save', 'Both unit selectors change and both bindings save with source, stat, destination and multiplier', async () => {
  await L.click(mechPanel().locator('button', { hasText: /New mechanic/ })); await P.waitForTimeout(900);
  await setValue(mdlg().locator('textarea[aria-label="Mechanic name"]'), NAME);
  await setValue(mdlg().locator('input[aria-label="Target number"]'), 10);
  await openDetails(/^Unit stat bindings/);
  c1.before = await bview();
  await mdlg().locator('select[aria-label="Acting unit for check"]').selectOption({ label: 'Template · QA Ranger' }); await P.waitForTimeout(250);
  await mdlg().locator('select[aria-label="Target unit for check"]').selectOption({ label: 'Template · QA Ranger Copy' }); await P.waitForTimeout(250);
  await L.click(mbtn('Add stat binding')); await P.waitForTimeout(300);
  c1.firstDefault = (await bview()).bindings;
  await selectBinding(1, 'stat', 'Health');
  await L.click(mbtn('Add stat binding')); await P.waitForTimeout(300);
  await selectBinding(2, 'source', 'Target unit'); await selectBinding(2, 'stat', 'Armor'); await selectBinding(2, 'destination', 'Target / required successes');
  c1.set = await bview();
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
});
c1.stored = (await stored())?.bindings;
L.observe(`Before: ${JSON.stringify(c1.before)}. First Add stat binding created ${JSON.stringify(c1.firstDefault)}. Configured: ${JSON.stringify(c1.set)}. Stored bindings ${JSON.stringify(c1.stored)}; status ${JSON.stringify((await mechState()).library?.status)}.`);

r = await L.step('Test QA binding check from the library at seed 42', 'The stat contributions show both bindings and the outcome includes them', async () => {
  await L.click(entry(NAME).locator('button', { hasText: /^Test$/ })); await P.waitForTimeout(900);
  c1.test2 = await testSeed(42);
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(500);
});
L.observe(`Seed 42 with both bindings: "${c1.test2.head}" ${JSON.stringify(c1.test2.lines)}; contributions ${JSON.stringify(c1.test2.contributions)}; alert ${JSON.stringify(c1.test2.alert)}.`);

r = await L.step('Edit QA binding check: press "Remove binding 2", Save, and test again at seed 42', 'Only the Health binding remains and the outcome changes accordingly', async () => {
  await L.click(entry(NAME).locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  await openBindings();
  await L.click(mbtn('Remove binding 2')); await P.waitForTimeout(300);
  c1.removed = await bview();
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
  c1.storedAfterRemove = (await stored())?.bindings;
  await L.click(entry(NAME).locator('button', { hasText: /^Test$/ })); await P.waitForTimeout(900);
  c1.test1 = await testSeed(42);
});
L.observe(`After removing binding 2: ${JSON.stringify(c1.removed.bindings)} (summary "${c1.removed.summary}"). Stored ${JSON.stringify(c1.storedAfterRemove)}. Seed 42: "${c1.test1.head}" ${JSON.stringify(c1.test1.lines)}; contributions ${JSON.stringify(c1.test1.contributions)}.`);

L.assess(1, (c1.set.actor === 'Template · QA Ranger' && c1.set.target === 'Template · QA Ranger Copy' && JSON.stringify(c1.firstDefault) === '["Acting unit / Search alpha -> Roll modifier x1"]'
  && c1.stored?.length === 2 && c1.stored[0].source === 'actor' && c1.stored[1].source === 'target' && c1.stored[1].applyTo === 'target' && c1.stored[0].applyTo === 'modifier' && c1.stored[0].multiplier === 1
  && c1.storedAfterRemove?.length === 1 && c1.storedAfterRemove[0].applyTo === 'modifier' && (c1.test2.contributions || []).length === 3 && (c1.test1.contributions || []).length === 2) ? 'PASSED' : 'FAILED',
  `The acting and target unit selects list every profile as "Template · <name>" and changed from ${c1.before.actor}/${c1.before.target} to ${c1.set.actor}/${c1.set.target}. Bindings add: the first Add stat binding created ${JSON.stringify(c1.firstDefault)}, and after setting each field the dialog showed ${JSON.stringify(c1.set.bindings)}. Saving stored ${JSON.stringify(c1.stored)}. The seed-42 test listed the contributions ${JSON.stringify(c1.test2.contributions)} for "${c1.test2.head}". Bindings remove: "Remove binding 2" left ${JSON.stringify(c1.removed.bindings)}, the save stored ${JSON.stringify(c1.storedAfterRemove)}, and the next test listed ${JSON.stringify(c1.test1.contributions)} for "${c1.test1.head}".`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
r = await L.step('In the same Test dialog: switch the Acting unit to QA Ranger Copy (Health 3) and test at seed 42, then set Binding 1 multiplier to 2 and test again', 'The binding follows the acting unit\'s Health and the multiplier, changing the outcome as declared', async () => {
  await openBindings();
  await mdlg().locator('select[aria-label="Acting unit for check"]').selectOption({ label: 'Template · QA Ranger Copy' }); await P.waitForTimeout(250);
  c2.copy = await testSeed(42);
  await openBindings();
  await setValue(mdlg().locator('input[aria-label="Binding 1 multiplier"]'), 2);
  c2.x2 = await testSeed(42);
});
L.observe(`Acting unit QA Ranger Copy: "${c2.copy.head}" ${JSON.stringify(c2.copy.contributions)}. Multiplier 2: "${c2.x2.head}" ${JSON.stringify(c2.x2.contributions)}.`);

r = await L.step('Advanced view: enable Advanced mechanics, open Sandbox state, change Actor Health from its seeded value to 10 and Target Health to 10, then test at seed 42', 'Record whether sandbox actor/target stat values change the binding\'s contribution and the outcome', async () => {
  await L.click(mview('Advanced')); await P.waitForTimeout(300);
  await L.click(mdlg().locator('input[aria-label="Advanced mechanics enabled"]')); await P.waitForTimeout(300);
  await openDetails(/^Sandbox state/);
  c2.seeded = await mdlg().evaluate(d => ['Actor Health', 'Target Health', 'Actor Armor', 'Target Armor'].map(l => l + '=' + d.querySelector(`input[aria-label="${l}"]`)?.value));
  await setValue(mdlg().locator('input[aria-label="Actor Health"]'), 10);
  await setValue(mdlg().locator('input[aria-label="Target Health"]'), 10);
  c2.changed = await mdlg().evaluate(d => ['Actor Health', 'Target Health'].map(l => l + '=' + d.querySelector(`input[aria-label="${l}"]`)?.value));
  c2.sandbox = await testSeed(42);
  c2.run = (await runs()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
});
const sb = c2.run?.run?.commands?.[0]?.sandboxState;
L.observe(`Sandbox seeded from the chosen units: ${JSON.stringify(c2.seeded)}. After editing: ${JSON.stringify(c2.changed)}. Test at seed 42: "${c2.sandbox.head}" ${JSON.stringify(c2.sandbox.lines)}; contributions ${JSON.stringify(c2.sandbox.contributions)}. The run sent the sandbox state to the engine (${sb ? 'actor keys ' + Object.keys(sb.actor).length + ', target keys ' + Object.keys(sb.target).length : 'none'}), but the binding contribution ${JSON.stringify(c2.sandbox.contributions?.[1] ?? null)} is unchanged from the multiplier-2 test.`);

const sandboxMoved = JSON.stringify(c2.sandbox.contributions) !== JSON.stringify(c2.x2.contributions) || c2.sandbox.head !== c2.x2.head;
L.assess(2, sandboxMoved ? 'PASSED' : 'FAILED',
  `As worded, this check fails: changing the sandbox actor or target stat values did not change the test outcome. The Sandbox state fields are seeded from the chosen units (${JSON.stringify(c2.seeded)}). Raising Actor Health and Target Health to 10 and testing at seed 42 gave "${c2.sandbox.head}" with contributions ${JSON.stringify(c2.sandbox.contributions)}, identical to the test before the edit ("${c2.x2.head}", ${JSON.stringify(c2.x2.contributions)}). The binding still read Health 3 from the QA Ranger Copy profile, even though the edited sandbox values were sent to the engine. What the binding does follow is the chosen unit's profile stat and its multiplier, as declared. Acting unit QA Ranger (Health 7) gave "${c1.test1.head}" ${JSON.stringify(c1.test1.contributions?.[1])}. Switching to QA Ranger Copy (Health 3) gave "${c2.copy.head}" ${JSON.stringify(c2.copy.contributions?.[1])}. Multiplier 2 gave "${c2.x2.head}" ${JSON.stringify(c2.x2.contributions?.[1])}. Target Armor on the target binding included the equipment bonus: "(2 base + 2 equipment) x 1 = 4". This matches the source and the UI copy: bindings resolve from unit profiles plus equipment (resolveStatBindings), while "Sandbox values are used for rule checks and effects". See the mission notes for the verdict.`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = {};
r = await L.step('Close, Edit QA binding check, and press "Add stat binding" until it disables', 'The button disables at 16 bindings', async () => {
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(500);
  await L.click(entry(NAME).locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  await openBindings();
  c3.start = (await bview()).bindings.length;
  let presses = 0;
  while (!(await mbtn('Add stat binding').isDisabled()) && presses < 20) { await mbtn('Add stat binding').click(); presses++; await P.waitForTimeout(120); }
  c3.presses = presses; c3.at = await bview();
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(500);
});
c3.storedStill = (await stored())?.bindings?.length;
L.observe(`Started with ${c3.start} binding; ${c3.presses} presses reached ${c3.at.bindings.length} bindings (summary "${c3.at.summary}") and Add stat binding disabled = ${c3.at.addDisabled}. Closed without saving; stored bindings still ${c3.storedStill}.`);

r = await L.step('Open http://localhost:5231 (same build, separate storage with no stats or profiles), open Mechanics, press "+ New mechanic" and open Unit stat bindings', 'With no stats, Add stat binding is disabled', async () => {
  await P.goto('http://localhost:5231/'); await P.waitForTimeout(2500);
  await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(900);
  await L.click(mechPanel().locator('button', { hasText: /New mechanic/ })); await P.waitForTimeout(900);
  await openDetails(/^Unit stat bindings/);
  c3.none = await bview();
  c3.noneStats = await P.evaluate(async () => new Promise(res => { const q = indexedDB.open('nexus.content.v1'); q.onsuccess = () => { const db = q.result; if (!db.objectStoreNames.contains('content')) { db.close(); return res('no content store'); } const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); res(g.result ? g.result.document.stats.length : 'no library record'); }; }; q.onerror = () => res('open error'); }));
});
L.observe(`On localhost:5231 (library stats: ${JSON.stringify(c3.noneStats)}): Add stat binding disabled = ${c3.none.addDisabled}; hints ${JSON.stringify(c3.none.hint)}; unit selectors present: ${c3.none.actor !== undefined}.`);

r = await L.step('Return to http://127.0.0.1:5231', 'The campaign origin and its saved mechanic are unchanged', async () => {
  await P.goto('http://127.0.0.1:5231/'); await P.waitForTimeout(2500);
});
c3.back = { url: P.url(), bindings: (await stored())?.bindings?.length, mechanics: (await mechanics()).length };
L.observe(`Back on ${c3.back.url}: QA binding check has ${c3.back.bindings} binding; ${c3.back.mechanics} mechanics saved.`);
L.assess(3, (c3.at.bindings.length === 16 && c3.at.addDisabled === true && c3.presses === 15 && c3.storedStill === 1 && c3.none.addDisabled === true) ? 'PASSED' : 'FAILED',
  `"Add stat binding" is disabled at 16 bindings: starting from ${c3.start}, ${c3.presses} presses reached ${c3.at.bindings.length} bindings and the button then read disabled (${c3.at.addDisabled}); the draft was closed without saving (stored bindings still ${c3.storedStill}). It is disabled with no stats: on http://localhost:5231, the same build with a library holding ${JSON.stringify(c3.noneStats)} stats, the New mechanic dialog showed it disabled (${c3.none.addDisabled}) with the hints ${JSON.stringify(c3.none.hint)}.`);

out.c1 = { firstDefault: c1.firstDefault, set: c1.set, stored: c1.stored, test2: c1.test2, removed: c1.removed.bindings, test1: c1.test1 };
out.c2 = { copy: c2.copy, x2: c2.x2, seeded: c2.seeded, changed: c2.changed, sandbox: c2.sandbox, sbSent: sb ? { actorHealthKeys: Object.keys(sb.actor).length } : null, sandboxMoved };
out.c3 = { start: c3.start, presses: c3.presses, n: c3.at.bindings.length, disabled: c3.at.addDisabled, none: c3.none, noneStats: c3.noneStats, back: c3.back };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
