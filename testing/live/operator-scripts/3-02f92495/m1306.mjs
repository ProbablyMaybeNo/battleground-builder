// M13-06 - Outcome rules, reference examples, Duplicate, rename + reload persistence.
// Subject for the rule: "QA binding check" (1d6 + acting unit Health >= 10). Acting unit QA Ranger
// (Health 7, Move 5), target QA Ranger Copy (Health 3); the sandbox is seeded from those units and
// rule conditions/costs/effects act on the sandbox (advanced_resolution._resolve_rules).
// Seed 42 rolls 6 -> 13 (rule condition score >= 12 met); seed 7 rolls 3 -> 10 (condition fails).
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const NAME = 'QA binding check';
const entry = (n) => mechPanel().locator('.mechanic-library-entry').filter({ has: P.locator('strong', { hasText: new RegExp('^' + n + '$') }) });
const byName = async (n) => (await mechanics()).filter(m => m.name === n);
const statIds = Object.fromEntries((await lib()).stats.map(s => [s.name, s.id]));
const statNames = Object.fromEntries(Object.entries(statIds).map(([k, v]) => [v, k]));
const openAudit = async () => { const aud = mdlg().locator('section[aria-label="Check result"] details').filter({ has: P.locator('summary', { hasText: /^Outcome audit$/ }) }); if (await aud.count() && !(await aud.evaluate(e => e.open))) { await L.click(aud.locator('summary')); await P.waitForTimeout(300); } };
const testSeed = async (seed) => {
  await L.click(mview('Test')); await P.waitForTimeout(300);
  await setValue(mdlg().locator('input[aria-label="Random seed"]'), seed);
  await L.click(mbtn('Test mechanic')); await P.waitForTimeout(2500);
  await openAudit();
  return mdlg().evaluate(d => { const s = d.querySelector('section[aria-label="Check result"]'); const a = d.querySelector('section[aria-label="Advanced outcome audit"]'); return { head: s?.querySelector('h3')?.textContent ?? null, lines: s ? [...s.querySelectorAll(':scope > .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent) : null,
    audit: a ? [...a.querySelectorAll('.section-label, p.hint, .property-line')].map(e => e.classList.contains('property-line') ? '  ' + e.querySelector('span').textContent + ' = ' + e.querySelector('b').textContent : e.classList.contains('section-label') ? '[' + e.textContent + ']' : e.textContent.trim()) : null, alert: d.querySelector('[role="alert"]')?.textContent ?? null }; });
};
const units = async (actor, target) => { await L.click(mview('Definition')); await P.waitForTimeout(300); await openDetails(/^Unit stat bindings/); await mdlg().locator('select[aria-label="Acting unit for check"]').selectOption({ label: actor }); await P.waitForTimeout(250); await mdlg().locator('select[aria-label="Target unit for check"]').selectOption({ label: target }); await P.waitForTimeout(250); };
if ((await byName(NAME)).length !== 1 || (await byName('Summed roll-over copy')).length || (await byName(NAME + ' copy')).length) return { aborted: 'precondition differs' };
await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);

L.startMission('M13-06');

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
let r = await L.step('Edit QA binding check: Advanced mechanics on; add outcome rule "QA wound" (trigger success, condition score >= 12, cost Actor Move 1, effect Target Health add -2); Save', 'The rule with its condition, cost and effect saves', async () => {
  await L.click(entry(NAME).locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  await L.click(mview('Advanced')); await P.waitForTimeout(300);
  await L.click(mdlg().locator('input[aria-label="Advanced mechanics enabled"]')); await P.waitForTimeout(300);
  await openDetails(/^Outcome rules/);
  await L.click(mbtn('Add outcome rule')); await P.waitForTimeout(400);
  await setValue(mdlg().locator('textarea[aria-label="Rule 1 name"]'), 'QA wound');
  await mdlg().locator('select[aria-label="Rule 1 trigger"]').selectOption('success'); await P.waitForTimeout(200);
  await L.click(mbtn('Add condition')); await P.waitForTimeout(300);
  await setValue(mdlg().locator('input[aria-label="Condition 1 value"]'), 12);
  await L.click(mbtn('Add cost')); await P.waitForTimeout(300);
  await mdlg().locator('select[aria-label="Rule 1 cost 1 key"]').selectOption({ label: 'Move' }); await P.waitForTimeout(200);
  await L.click(mbtn('Add effect')); await P.waitForTimeout(300);
  await mdlg().locator('select[aria-label="Rule 1 effect 1 target"]').selectOption('target'); await P.waitForTimeout(200);
  await mdlg().locator('select[aria-label="Rule 1 effect 1 key"]').selectOption({ label: 'Health' }); await P.waitForTimeout(200);
  await setValue(mdlg().locator('input[aria-label="Effect 1 value"]'), -2);
  c1.summary = await mdlg().evaluate(d => [...d.querySelectorAll('summary')].map(s => s.textContent.trim()).filter(t => /^Outcome rules|^QA wound/.test(t)));
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
});
const rule = (await byName(NAME))[0]?.advanced?.rules?.[0];
c1.stored = rule && { name: rule.name, trigger: rule.trigger, priority: rule.priority, stacking: rule.stacking, conditions: rule.conditions, costs: rule.costs.map(c => ({ ...c, key: statNames[c.key] ?? c.key })), effects: rule.effects.map(e => ({ ...e, key: statNames[e.key] ?? e.key })) };
L.observe(`Rule summaries in the dialog ${JSON.stringify(c1.summary)}. Stored rule ${JSON.stringify(c1.stored)}; status ${JSON.stringify((await mechState()).library?.status)}.`);

r = await L.step('Test QA binding check with Acting unit QA Ranger and Target unit QA Ranger Copy at seed 42, then at seed 7, reading the Outcome audit each time', 'Seed 42 applies the rule (Move 5 -> 4, target Health 3 -> 1); seed 7 skips it on the condition', async () => {
  await L.click(entry(NAME).locator('button', { hasText: /^Test$/ })); await P.waitForTimeout(900);
  await units('Template · QA Ranger', 'Template · QA Ranger Copy');
  c1.s42 = await testSeed(42);
  c1.s7 = await testSeed(7);
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(500);
});
const idMove = statIds.Move, idHealth = statIds.Health;
L.observe(`Seed 42: "${c1.s42.head}" audit ${JSON.stringify(c1.s42.audit)}. Seed 7: "${c1.s7.head}" audit ${JSON.stringify(c1.s7.audit)}.`);
const has = (res, re) => (res.audit || []).some(x => re.test(x));
const stateVal = (res, section, side, id) => { const a = res.audit || []; const si = a.findIndex(x => x === `[${section}]`); if (si < 0) return null; const sideIdx = a.indexOf(side, si); const end = a.findIndex((x, i) => i > sideIdx && /^\[|^(Actor|Target)$/.test(x)); const slice = a.slice(sideIdx, end < 0 ? undefined : end); const hit = slice.find(x => x.startsWith(`  ${id} = `)); return hit ? hit.split(' = ')[1] : null; };
c1.values = { beforeMove: stateVal(c1.s42, 'STATE BEFORE', 'Actor', idMove), afterMove: stateVal(c1.s42, 'OUTCOME VALUES', 'Actor', idMove), beforeHealth: stateVal(c1.s42, 'STATE BEFORE', 'Target', idHealth), afterHealth: stateVal(c1.s42, 'OUTCOME VALUES', 'Target', idHealth), s7afterMove: stateVal(c1.s7, 'OUTCOME VALUES', 'Actor', idMove) };
L.assess(1, (c1.stored?.trigger === 'success' && JSON.stringify(c1.stored?.conditions) === '[{"source":"score","key":"score","op":">=","value":12}]' && JSON.stringify(c1.stored?.costs) === '[{"target":"actor","key":"Move","amount":1}]' && c1.stored?.effects?.[0]?.target === 'target' && c1.stored?.effects?.[0]?.key === 'Health' && c1.stored?.effects?.[0]?.value === -2
  && c1.s42.head === 'SUCCESS · 13' && has(c1.s42, /^QA wound · Applied/) && c1.values.beforeMove === '5' && c1.values.afterMove === '4' && c1.values.beforeHealth === '3' && c1.values.afterHealth === '1'
  && has(c1.s7, /^QA wound · Skipped · condition score failed$/) && c1.values.s7afterMove === '5') ? 'PASSED' : 'FAILED',
  `An outcome rule with a condition, cost and effect saves and appears in the outcome audit. Stored rule: ${JSON.stringify(c1.stored)}. At seed 42 (1d6 = 6, plus QA Ranger's Health 7, = 13, "${c1.s42.head}") the audit listed "${(c1.s42.audit || []).find(x => /^QA wound/.test(x))}". The state moved exactly as authored: actor Move ${c1.values.beforeMove} -> ${c1.values.afterMove} (the cost) and target Health ${c1.values.beforeHealth} -> ${c1.values.afterHealth} (the effect), with "rules: 1 applied" in the steps. At seed 7 (3 + 7 = 10, "${c1.s7.head}") the condition score >= 12 failed: "${(c1.s7.audit || []).find(x => /^QA wound/.test(x))}", and Move stayed ${c1.values.s7afterMove}. Rule values act on the sandbox, which was seeded from the chosen units.`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
const ref = (await byName('Summed roll-over'))[0];
r = await L.step('Press "+ New mechanic", open Advanced > Reference examples and press "Load Summed roll-over", then Save', 'An independent copy of the reference loads and saves under a new id', async () => {
  await L.click(mechPanel().locator('button', { hasText: /New mechanic/ })); await P.waitForTimeout(900);
  await L.click(mview('Advanced')); await P.waitForTimeout(300);
  await L.click(mdlg().locator('input[aria-label="Advanced mechanics enabled"]')); await P.waitForTimeout(300);
  await openDetails(/^Reference examples/);
  c2.buttons = await mdlg().locator('details').filter({ has: P.locator('summary', { hasText: /^Reference examples/ }) }).locator('button').evaluateAll(b => b.map(x => x.textContent.trim()));
  await L.click(mbtn('Load Summed roll-over')); await P.waitForTimeout(500);
  c2.loadedStatus = (await mechState()).dialog?.status;
  await L.click(mview('Definition')); await P.waitForTimeout(300);
  c2.loaded = await mdlg().evaluate(d => ({ name: d.querySelector('textarea[aria-label="Mechanic name"]')?.value, sides: d.querySelector('input[aria-label="Die sides"]')?.value, count: d.querySelector('input[aria-label="Dice count"]')?.value, target: d.querySelector('input[aria-label="Target number"]')?.value }));
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
});
const copy = (await byName('Summed roll-over copy'))[0];
c2.copy = copy && { id: copy.id, sides: copy.sides, count: copy.count, target: copy.target, advanced: copy.advanced };
c2.refAfter = (await byName('Summed roll-over'))[0];
L.observe(`Reference buttons ${JSON.stringify(c2.buttons)}. Load status ${JSON.stringify(c2.loadedStatus)}; loaded fields ${JSON.stringify(c2.loaded)}. Saved copy ${JSON.stringify(c2.copy)}; reference id ${ref?.id} unchanged ${JSON.stringify(c2.refAfter) === JSON.stringify(ref)}.`);

r = await L.step('Edit QA binding check, press "Duplicate mechanic", set the copy\'s Target number to 12, and Save', 'A "QA binding check copy" is saved as a separate mechanic; the original keeps target 10 and its rule', async () => {
  const orig = (await byName(NAME))[0]; c2.origBefore = JSON.stringify(orig);
  await L.click(entry(NAME).locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  await L.click(mbtn('Duplicate mechanic')); await P.waitForTimeout(500);
  c2.dupStatus = (await mechState()).dialog?.status;
  c2.dupName = await mdlg().locator('textarea[aria-label="Mechanic name"]').inputValue();
  await setValue(mdlg().locator('input[aria-label="Target number"]'), 12);
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
});
const dup = (await byName(NAME + ' copy'))[0], origAfter = (await byName(NAME))[0];
c2.dup = dup && { id: dup.id, target: dup.target, rules: dup.advanced?.rules?.length, bindings: dup.bindings?.length };
c2.origSame = JSON.stringify(origAfter) === c2.origBefore;
L.observe(`Duplicate status ${JSON.stringify(c2.dupStatus)}, name "${c2.dupName}". Saved copy ${JSON.stringify(c2.dup)}; original byte-identical ${c2.origSame} (id ${origAfter?.id}, target ${origAfter?.target}).`);
L.assess(2, (c2.buttons.includes('Load Summed roll-over') && c2.loadedStatus?.includes('Independent reference mechanic copy loaded.') && c2.loaded.name === 'Summed roll-over copy' && c2.copy && c2.copy.id !== ref.id && c2.copy.sides === 6 && c2.copy.count === 2 && c2.copy.target === 8 && JSON.stringify(c2.refAfter) === JSON.stringify(ref)
  && c2.dupStatus?.includes('Independent mechanic copy created. Save it to keep this variant.') && c2.dupName === NAME + ' copy' && c2.dup && c2.dup.id !== origAfter.id && c2.dup.target === 12 && c2.dup.rules === 1 && c2.origSame && origAfter.target === 10) ? 'PASSED' : 'FAILED',
  `A reference example loads through "Load {name}". Reference examples offers ${JSON.stringify(c2.buttons)}. "Load Summed roll-over" showed "${c2.loadedStatus?.join(' ')}" and filled ${JSON.stringify(c2.loaded)}. Saving stored a new mechanic with its own id (${c2.copy?.id?.slice(0, 8)}…, not ${ref?.id}): 2d6 at least 8, advanced ${JSON.stringify(c2.copy?.advanced)}. The saved reference stayed byte-identical. Duplicate mechanic creates an independent copy. It showed "${c2.dupStatus?.join(' ')}" and named the copy "${c2.dupName}". After its target was set to 12 and it was saved, the library held a separate mechanic (${JSON.stringify(c2.dup)}), while the original QA binding check stayed byte-identical (target ${origAfter?.target}, rule kept).`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = {};
r = await L.step('Edit "Summed roll-over copy": rename it "QA renamed check" and set Target number 9; Save; then reload the page and reopen Mechanics', 'The rename and the new target persist through a reload', async () => {
  await L.click(entry('Summed roll-over copy').locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  await setValue(mdlg().locator('textarea[aria-label="Mechanic name"]'), 'QA renamed check');
  await setValue(mdlg().locator('input[aria-label="Target number"]'), 9);
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
  await P.reload(); await P.waitForTimeout(2500);
  await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(900);
  c3.lib = await mechState();
  c3.deleteLike = await mechPanel().evaluate(s => [...s.querySelectorAll('button')].map(b => (b.getAttribute('aria-label') || b.textContent || '').trim()).filter(t => /delete|remove|trash/i.test(t)));
  c3.rowButtons = await entry('QA renamed check').locator('button').evaluateAll(b => b.map(x => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 30)));
  await L.click(entry('QA renamed check').locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  c3.reopened = await mdlg().evaluate(d => ({ name: d.querySelector('textarea[aria-label="Mechanic name"]')?.value, target: d.querySelector('input[aria-label="Target number"]')?.value, count: d.querySelector('input[aria-label="Dice count"]')?.value }));
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(500);
});
const renamed = (await byName('QA renamed check'))[0];
c3.stored = renamed && { id: renamed.id, target: renamed.target, sameId: renamed.id === copy?.id };
c3.oldName = (await byName('Summed roll-over copy')).length;
L.observe(`After reload the library lists ${JSON.stringify(c3.lib.library?.entries)}. Row buttons for QA renamed check ${JSON.stringify(c3.rowButtons)}; delete/remove-like buttons in the Mechanics library ${JSON.stringify(c3.deleteLike)}. Reopened Edit shows ${JSON.stringify(c3.reopened)}. Stored ${JSON.stringify(c3.stored)}; records still named "Summed roll-over copy": ${c3.oldName}.`);
L.assess(3, (c3.stored?.sameId && c3.stored.target === 9 && c3.oldName === 0 && c3.reopened.name === 'QA renamed check' && c3.reopened.target === '9' && (c3.lib.library?.entries || []).some(e => /^QA renamed check \| 2d6 \+ 0 · Target 9$/.test(e)) && c3.deleteLike.length === 0 && JSON.stringify(c3.rowButtons) === '["QA renamed check2d6 + 0 · Tar","Edit","Test"]') ? 'PASSED' : 'FAILED',
  `A renamed mechanic keeps its values through a reload. "Summed roll-over copy" was renamed "QA renamed check" with target 9 and saved: the same record id was updated (${c3.stored?.sameId}), and no record is still named "Summed roll-over copy" (${c3.oldName}). After a full page reload the library listed "${(c3.lib.library?.entries || []).find(e => /^QA renamed check/.test(e))}", and Edit reopened with ${JSON.stringify(c3.reopened)}. As recorded, there is no delete control: each library row has only ${JSON.stringify(c3.rowButtons.slice(1))} beside its name toggle, and no delete or remove button exists anywhere in the Mechanics library (${JSON.stringify(c3.deleteLike)}).`);

out.c1 = c1; out.c2 = { buttons: c2.buttons, loaded: c2.loaded, copy: c2.copy, dup: c2.dup, origSame: c2.origSame, dupName: c2.dupName }; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
