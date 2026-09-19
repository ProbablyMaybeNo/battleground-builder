// M13-03 - Dice modifiers and advanced dice on "QA basic check" (3d6 + 1 >= 10) and a new pool
// mechanic "QA pool check" for cancellation (cancellation exists only for Count successes).
// Seeds were chosen with the app's own bridge as an oracle so each effect actually occurs:
//   seed 42 baseline 6,1,1 (a 1 to reroll, a 6 to explode);
//   config A (reroll <=2 limit 3, explode >=6 limit 3, drop lowest 1, critical natural >=6) seed 7
//   rerolls a 2, explodes a 6 and drops the lowest; seed 8 hits the reroll limit (engine error);
//   config C (5d6 at 4 need 2, cancel face 1 x1, critical total >=1) seed 7 cancels one success.
// Source: AdvancedMechanicsEditor.tsx, MechanicsPanel.tsx, simulation/advanced_resolution.py.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const NAME = 'QA basic check', POOL = 'QA pool check';
const entry = (n) => mechPanel().locator('.mechanic-library-entry').filter({ has: P.locator('strong', { hasText: new RegExp('^' + n + '$') }) });
const stored = async (n) => (await mechanics()).find(m => m.name === n) ?? null;
const sw = (label) => mdlg().locator('button[role="switch"]', { hasText: label });
const seedAndTest = async (seed) => {
  await L.click(mview('Test')); await P.waitForTimeout(300);
  await setValue(mdlg().locator('input[aria-label="Random seed"]'), seed);
  await L.click(mbtn('Test mechanic')); await P.waitForTimeout(2500);
  const aud = mdlg().locator('section[aria-label="Check result"] details').filter({ has: P.locator('summary', { hasText: /^Outcome audit$/ }) });
  if (await aud.count()) { if (!(await aud.evaluate(e => e.open))) { await L.click(aud.locator('summary')); await P.waitForTimeout(300); } }
  return mdlg().evaluate(d => {
    const s = d.querySelector('section[aria-label="Check result"]');
    const a = d.querySelector('section[aria-label="Advanced outcome audit"]');
    return { head: s?.querySelector('h3')?.textContent ?? null, lines: s ? [...s.querySelectorAll(':scope > .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent) : null,
      audit: a ? { lines: [...a.querySelectorAll(':scope > .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent), steps: [...a.querySelectorAll('p.hint')].map(p => p.textContent.trim()) } : null,
      alert: d.querySelector('[role="alert"]')?.textContent ?? null };
  });
};
const legacyState = () => mdlg().evaluate(d => ['Reroll ones', 'Explode maximum'].map(n => { const b = [...d.querySelectorAll('button[role="switch"]')].find(x => x.textContent.startsWith(n)); const c = d.querySelector(`input[type=checkbox][aria-label="${n}"]`); return b ? `${n}: switch aria-checked=${b.getAttribute('aria-checked')} disabled=${b.disabled}` : c ? `${n}: checkbox disabled=${c.disabled} note="${c.closest('label')?.querySelector('small')?.textContent}"` : `${n}: MISSING`; }));
if (!(await stored(NAME)) || (await stored(POOL))) return { aborted: 'precondition differs' };
await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);

L.startMission('M13-03');

// ---- check 1 -----------------------------------------------------------------------
const c1 = {};
let r = await L.step('Edit QA basic check and test it at seed 42 three times: plain, with Reroll ones on, then with Explode maximum on instead', 'Each simple toggle changes the result and shows its audit line', async () => {
  await L.click(entry(NAME).locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  c1.base = await seedAndTest(42);
  await L.click(mview('Definition')); await P.waitForTimeout(300);
  await L.click(sw('Reroll ones')); await P.waitForTimeout(300);
  c1.reroll = await seedAndTest(42);
  await L.click(mview('Definition')); await P.waitForTimeout(300);
  await L.click(sw('Reroll ones')); await P.waitForTimeout(200);
  await L.click(sw('Explode maximum')); await P.waitForTimeout(300);
  c1.explode = await seedAndTest(42);
  await L.click(mview('Definition')); await P.waitForTimeout(300);
  await L.click(sw('Explode maximum')); await P.waitForTimeout(300);
  c1.togglesAfter = await legacyState();
});
L.observe(`Seed 42 plain: "${c1.base.head}" ${JSON.stringify(c1.base.lines)}. Reroll ones: "${c1.reroll.head}" ${JSON.stringify(c1.reroll.lines)}. Explode maximum: "${c1.explode.head}" ${JSON.stringify(c1.explode.lines)}. Both switched off again: ${JSON.stringify(c1.togglesAfter)}.`);

r = await L.step('Advanced view: tick "Advanced mechanics enabled" and "Custom numeric faces enabled", then return to Definition', 'Reroll ones and Explode maximum become disabled while custom faces are active', async () => {
  await L.click(mview('Advanced')); await P.waitForTimeout(300);
  await L.click(mdlg().locator('input[aria-label="Advanced mechanics enabled"]')); await P.waitForTimeout(300);
  await L.click(mdlg().locator('input[aria-label="Custom numeric faces enabled"]')); await P.waitForTimeout(300);
  c1.facesDefault = await mdlg().locator('input[aria-label="Custom numeric faces (comma separated)"]').inputValue();
  await L.click(mview('Definition')); await P.waitForTimeout(300);
  c1.disabled = await legacyState();
});
L.observe(`Custom faces defaulted to "${c1.facesDefault}". Definition now shows ${JSON.stringify(c1.disabled)}.`);
const line = (res, k) => (res?.lines || []).find(x => x.startsWith(k + ': ')) ?? null;
L.assess(1, (line(c1.base, 'Rolled') === 'Rolled: 6, 1, 1' && c1.base.head === 'FAILURE · 9'
  && line(c1.reroll, 'After rerolls') === 'After rerolls: 6, 6, 3' && c1.reroll.head === 'SUCCESS · 16'
  && line(c1.explode, 'Extra dice') === 'Extra dice: 6' && c1.explode.head === 'SUCCESS · 15'
  && c1.disabled.every(x => /checkbox disabled=true note="Disabled while custom numeric faces are active/.test(x))) ? 'PASSED' : 'FAILED',
  `Reroll ones and Explode maximum change results. At seed 42, 3d6 + 1 >= 10 rolled ${line(c1.base, 'Rolled')} for "${c1.base.head}". With Reroll ones on, the same seed showed "${line(c1.reroll, 'After rerolls')}", both 1s rerolled, for "${c1.reroll.head}". With Explode maximum on instead, it showed "${line(c1.explode, 'Extra dice')}", one bonus die added to the 6, for "${c1.explode.head}". Both disable when custom faces are enabled. After ticking Advanced mechanics and Custom numeric faces (default "${c1.facesDefault}"), the Definition view rendered them as ${JSON.stringify(c1.disabled)}.`);

// ---- check 2 -----------------------------------------------------------------------
const c2 = {};
const facesField = () => mdlg().locator('input[aria-label="Custom numeric faces (comma separated)"]');
const facesState = async () => ({ error: await mdlg().evaluate(d => [...d.querySelectorAll('section[aria-label="Advanced mechanics"] p.hazard-note')].map(p => p.textContent.trim())), saveDisabled: await mbtn('Save mechanic').isDisabled() });
r = await L.step('Advanced view: enter custom faces "1, x, 3", then "7", then "0, 0, 1, 1, 2, 3"; check Save and Test after each', 'Invalid faces show the error and block Save and Test; valid faces clear it', async () => {
  await L.click(mview('Advanced')); await P.waitForTimeout(300);
  await setValue(facesField(), '1, x, 3'); c2.bad = await facesState();
  await L.click(mview('Test')); await P.waitForTimeout(200); c2.badTest = await mbtn('Test mechanic').isDisabled(); await L.click(mview('Advanced')); await P.waitForTimeout(200);
  await setValue(facesField(), '7'); c2.single = await facesState();
  await setValue(facesField(), '0, 0, 1, 1, 2, 3'); c2.good = await facesState();
});
L.observe(`"1, x, 3": ${JSON.stringify(c2.bad)}, Test mechanic disabled ${c2.badTest}. "7": ${JSON.stringify(c2.single)}. "0, 0, 1, 1, 2, 3": ${JSON.stringify(c2.good)}.`);
r = await L.step('Test the valid custom faces at seed 42, then Save', 'Rolls come only from the custom faces and the faces save', async () => {
  c2.test = await seedAndTest(42);
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
});
c2.stored = (await stored(NAME))?.advanced;
const facesRolled = (line(c2.test, 'Rolled') || '').replace('Rolled: ', '').split(', ').map(Number);
L.observe(`Custom-face test: "${c2.test.head}" ${JSON.stringify(c2.test.lines)}. Stored advanced ${JSON.stringify(c2.stored)}; library status ${JSON.stringify((await mechState()).library?.status)}.`);
const FERR = 'Enter at least two finite numeric faces separated by commas.';
L.assess(2, (c2.bad.error.includes(FERR) && c2.bad.saveDisabled && c2.badTest && c2.single.error.includes(FERR) && c2.single.saveDisabled
  && c2.good.error.length === 0 && !c2.good.saveDisabled && facesRolled.length === 3 && facesRolled.every(x => [0, 1, 2, 3].includes(x)) && JSON.stringify(c2.stored?.faces) === '[0,0,1,1,2,3]') ? 'PASSED' : 'FAILED',
  `Invalid custom faces show the error and block saving. "1, x, 3" and a single face "7" each showed "${c2.bad.error[0]}". Save mechanic was disabled (${c2.bad.saveDisabled}/${c2.single.saveDisabled}), and so was Test mechanic (${c2.badTest}). Valid faces work: "0, 0, 1, 1, 2, 3" cleared the error and re-enabled Save. The seed-42 test rolled ${JSON.stringify(facesRolled)}, only values from those faces, for "${c2.test.head}". Saving stored faces ${JSON.stringify(c2.stored?.faces)}.`);

// ---- check 3 -----------------------------------------------------------------------
const c3 = {};
r = await L.step('Edit QA basic check, Advanced view: turn custom faces off; set Advanced reroll <= 2 limit 3, Advanced explode >= 6 limit 3, Keep/drop "Drop lowest" 1, Critical natural >= 6; Save', 'Every advanced setting saves', async () => {
  await L.click(entry(NAME).locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  await L.click(mview('Advanced')); await P.waitForTimeout(300);
  await L.click(mdlg().locator('input[aria-label="Custom numeric faces enabled"]')); await P.waitForTimeout(300);
  await L.click(mdlg().locator('input[aria-label="Advanced reroll enabled"]')); await P.waitForTimeout(300);
  await mdlg().locator('select[aria-label="Reroll operator"]').selectOption('<='); await P.waitForTimeout(200);
  await setValue(mdlg().locator('input[aria-label="Reroll value"]'), 2);
  await setValue(mdlg().locator('input[aria-label="Reroll limit"]'), 3);
  await L.click(mdlg().locator('input[aria-label="Advanced explode enabled"]')); await P.waitForTimeout(300);
  await mdlg().locator('select[aria-label="Explode operator"]').selectOption('>='); await P.waitForTimeout(200);
  await setValue(mdlg().locator('input[aria-label="Explode limit"]'), 3);
  await mdlg().locator('select[aria-label="Keep/drop mode"]').selectOption('drop_lowest'); await P.waitForTimeout(300);
  await openDetails(/^Critical classification/);
  await L.click(mdlg().locator('input[aria-label="Critical enabled"]')); await P.waitForTimeout(300);
  c3.critDefaults = await mdlg().evaluate(d => ({ basis: d.querySelector('select[aria-label="Critical basis"]')?.value, op: d.querySelector('select[aria-label="Critical operator"]')?.value, value: d.querySelector('input[aria-label="Critical value"]')?.value }));
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
});
c3.stored = (await stored(NAME))?.advanced;
L.observe(`Critical defaults on enabling: ${JSON.stringify(c3.critDefaults)}. Stored advanced ${JSON.stringify(c3.stored)}; status ${JSON.stringify((await mechState()).library?.status)}.`);

r = await L.step('Test QA basic check at seed 7 and open the Outcome audit, then test at seed 8', 'The audit explains the reroll, explosion, dropped die and critical; seed 8 shows the reroll limit being enforced', async () => {
  await L.click(entry(NAME).locator('button', { hasText: /^Test$/ })); await P.waitForTimeout(900);
  c3.s7 = await seedAndTest(7);
  c3.s8 = await seedAndTest(8);
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(600);
});
L.observe(`Seed 7: "${c3.s7.head}" ${JSON.stringify(c3.s7.lines)}; audit ${JSON.stringify(c3.s7.audit)}. Seed 8: alert ${JSON.stringify(c3.s8.alert)}, result still showing "${c3.s8.head}".`);

r = await L.step('New mechanic "QA pool check": Count successes 5d6, each succeeds at 4, need 2; Advanced: cancellation face 1 count 1 and Critical total >= 1; Save, then test at seed 7 with the Outcome audit open', 'Pool cancellation saves and removes one success in the audit', async () => {
  await L.click(mechPanel().locator('button', { hasText: /New mechanic/ })); await P.waitForTimeout(900);
  await setValue(mdlg().locator('textarea[aria-label="Mechanic name"]'), POOL);
  await mdlg().locator('select[aria-label="Combine dice"]').selectOption('count_successes'); await P.waitForTimeout(300);
  await setValue(mdlg().locator('input[aria-label="Dice count"]'), 5);
  await setValue(mdlg().locator('input[aria-label="Each die succeeds at"]'), 4);
  await setValue(mdlg().locator('input[aria-label="Required successes"]'), 2);
  await L.click(mview('Advanced')); await P.waitForTimeout(300);
  await L.click(mdlg().locator('input[aria-label="Advanced mechanics enabled"]')); await P.waitForTimeout(300);
  await openDetails(/^Pool cancellation/);
  await L.click(mdlg().locator('input[aria-label="Cancellation enabled"]')); await P.waitForTimeout(300);
  c3.cancelDefaults = await mdlg().evaluate(d => ({ face: d.querySelector('input[aria-label="Cancellation face"]')?.value, count: d.querySelector('input[aria-label="Cancellation count"]')?.value }));
  await openDetails(/^Critical classification/);
  await L.click(mdlg().locator('input[aria-label="Critical enabled"]')); await P.waitForTimeout(300);
  await mdlg().locator('select[aria-label="Critical basis"]').selectOption('total'); await P.waitForTimeout(200);
  await setValue(mdlg().locator('input[aria-label="Critical value"]'), 1);
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
  c3.pool = await stored(POOL);
  await L.click(entry(POOL).locator('button', { hasText: /^Test$/ })); await P.waitForTimeout(900);
  c3.p7 = await seedAndTest(7);
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(600);
});
L.observe(`Cancellation defaults ${JSON.stringify(c3.cancelDefaults)}. Stored ${JSON.stringify(c3.pool && { mode: c3.pool.mode, count: c3.pool.count, poolThreshold: c3.pool.poolThreshold, target: c3.pool.target, advanced: c3.pool.advanced })}. Seed 7: "${c3.p7.head}" ${JSON.stringify(c3.p7.lines)}; audit ${JSON.stringify(c3.p7.audit)}.`);

const steps7 = c3.s7.audit?.steps || [], stepsP = c3.p7.audit?.steps || [];
const A = c3.stored;
L.assess(3, (JSON.stringify(A?.reroll) === '{"op":"<=","value":2,"limit":3}' && JSON.stringify(A?.explode) === '{"op":">=","value":6,"limit":3}' && JSON.stringify(A?.selection) === '{"mode":"drop_lowest","count":1}'
  && JSON.stringify(A?.critical) === '{"basis":"natural","op":">=","value":6}' && A?.faces === undefined
  && steps7.includes('original rolls: [3, 2, 6]') && steps7.includes('rerolls: [[3], [2, 4], [6], [1, 1, 5]]') && steps7.includes('explosions: [[5]]') && steps7.includes('selection kept: [4, 6, 5]') && steps7.includes('critical: True')
  && c3.s7.head === 'SUCCESS · 16' && c3.s8.alert === 'advanced reroll limit reached while condition still matched'
  && JSON.stringify(c3.pool?.advanced?.cancellation) === '{"face":1,"count":1}' && JSON.stringify(c3.pool?.advanced?.critical) === '{"basis":"total","op":">=","value":1}'
  && stepsP.includes('pool cancellation: 1') && stepsP.includes('original rolls: [3, 2, 4, 6, 1]') && c3.p7.head === 'FAILURE · 1' && stepsP.includes('critical: True')) ? 'PASSED' : 'FAILED',
  `The advanced settings save and affect the audit. QA basic check stored ${JSON.stringify(A)}: reroll <= 2 up to 3 times, explode >= 6 up to 3 deep, drop lowest 1, and critical natural >= 6. Enabling Critical defaulted to ${JSON.stringify(c3.critDefaults)}. At seed 7 the Outcome audit listed ${JSON.stringify(steps7)}. Reading it: the 2 was rerolled to 4, the 6 exploded into a child die, and that child's 1s were rerolled twice to 5. The lowest die (3) was dropped, leaving [4, 6, 5] + 1 = 16, and the natural 6 made it critical ("${c3.s7.audit?.lines?.join(', ')}"). The limit is enforced: at seed 8 the reroll condition still matched after 3 rerolls, and the engine refused with "${c3.s8.alert}". Pool cancellation exists only for Count successes. On QA pool check (5d6 at 4 need 2), cancellation face 1 count 1 (the defaults, ${JSON.stringify(c3.cancelDefaults)}) and critical total >= 1 stored ${JSON.stringify(c3.pool?.advanced)}. At seed 7 the audit read ${JSON.stringify(stepsP)}: the two successes (4 and 6) lost one to the rolled 1, for score 1 and "${c3.p7.head}", with critical True on total >= 1.`);

out.c1 = c1; out.c2 = { ...c2, test: c2.test.head }; out.c3 = { critDefaults: c3.critDefaults, stored: c3.stored, s7: c3.s7, s8: c3.s8.alert, cancelDefaults: c3.cancelDefaults, pool: c3.pool?.advanced, p7: c3.p7 };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
