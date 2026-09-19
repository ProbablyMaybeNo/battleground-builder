// M13-02 - Basic checks on one new mechanic "QA basic check", re-saved per combine mode (there is
// no delete control, so one mechanic avoids leaving four permanent test records).
// Source (MechanicsPanel.tsx, mechanics.ts): changing Combine dice resets the target (count
// successes -> 1, others -> 4) and forces goal ">=" for count successes, where Goal is disabled and
// Modifier is replaced by "Each die succeeds at". Test runs the Python engine and stores a run.
// Die sides clamp to 2..1e6 and dice count to 1..20 on blur; a blank name is refused on Save with
// "Enter a mechanic name before saving.".
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { modes: {} };
const NAME = 'QA basic check';
const entry = () => mechPanel().locator('.mechanic-library-entry').filter({ has: P.locator('strong', { hasText: new RegExp('^' + NAME + '$') }) });
const stored = async () => (await mechanics()).find(m => m.name === NAME) ?? null;
const latestRun = async () => (await runs()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
const detail = () => P.evaluate((n) => { const e = [...document.querySelectorAll('.mechanic-library-entry')].find(x => x.querySelector('strong')?.textContent === n); return e ? { summary: e.querySelector('small')?.textContent, detail: [...e.querySelectorAll('.mechanic-library-detail .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent) } : null; }, NAME);
const expand = async () => { const t = entry().locator('button.mechanic-library-toggle'); if ((await t.getAttribute('aria-expanded')) !== 'true') { await L.click(t); await P.waitForTimeout(300); } };
const testFromLibrary = async () => {
  await L.click(entry().locator('button', { hasText: /^Test$/ })); await P.waitForTimeout(900);
  await L.click(mbtn('Test mechanic')); await P.waitForTimeout(2500);
  const st = await mechState();
  await L.click(mdlg().locator('header button.icon-button')); await P.waitForTimeout(600);
  return st.dialog;
};
const verify = (mech, res) => {
  const { rolls, kept, score, success } = res; const sum = (a) => a.reduce((s, x) => s + x, 0);
  const inRange = rolls.every(x => x >= 1 && x <= mech.sides) && rolls.length === mech.count;
  let expScore, expSuccess;
  if (mech.mode === 'sum') { expScore = sum(rolls) + mech.modifier; }
  if (mech.mode === 'keep_highest') { expScore = Math.max(...rolls) + mech.modifier; }
  if (mech.mode === 'keep_lowest') { expScore = Math.min(...rolls) + mech.modifier; }
  if (mech.mode === 'count_successes') { expScore = rolls.filter(x => x >= mech.poolThreshold).length; }
  const op = mech.mode === 'count_successes' ? '>=' : mech.goal;
  expSuccess = { '>=': expScore >= mech.target, '>': expScore > mech.target, '<=': expScore <= mech.target, '<': expScore < mech.target, '==': expScore === mech.target, '!=': expScore !== mech.target }[op];
  return { inRange, scoreOk: score === expScore, successOk: success === expSuccess, expScore, expSuccess, kept };
};
const setMode = async (mode) => { await mdlg().locator('select[aria-label="Combine dice"]').selectOption(mode); await P.waitForTimeout(300); };
const m0 = (await mechanics()).map(m => m.name);
if (m0.includes(NAME)) return { aborted: 'QA basic check already exists' };
await h.ensurePanel('Mechanics panel'); await P.waitForTimeout(700);

L.startMission('M13-02');

// ---- check 1: four combine modes, each saved and tested ------------------------------------
const plan = [
  { mode: 'sum', label: 'Add results, 3d6 + 1, at least 10', set: async () => { await setValue(mdlg().locator('input[aria-label="Modifier"]'), 1); await mdlg().locator('select[aria-label="Goal"]').selectOption('>='); await setValue(mdlg().locator('input[aria-label="Target number"]'), 10); } },
  { mode: 'keep_highest', label: 'Highest die, 3d6, at least 5', set: async () => { await setValue(mdlg().locator('input[aria-label="Modifier"]'), 0); await setValue(mdlg().locator('input[aria-label="Target number"]'), 5); } },
  { mode: 'keep_lowest', label: 'Lowest die, 3d6, at least 3', set: async () => { await setValue(mdlg().locator('input[aria-label="Target number"]'), 3); } },
  { mode: 'count_successes', label: 'Count successes, 5d6, each succeeds at 4, need 2', set: async () => { await setValue(mdlg().locator('input[aria-label="Dice count"]'), 5); await setValue(mdlg().locator('input[aria-label="Each die succeeds at"]'), 4); await setValue(mdlg().locator('input[aria-label="Required successes"]'), 2); } },
];
for (const [i, p] of plan.entries()) {
  const rec = {};
  const r = await L.step(`${i === 0 ? 'New mechanic "QA basic check"' : 'Edit QA basic check'}: ${p.label}; Save, then Test it from the library`, 'The mechanic saves in that mode and a test result follows its rule', async () => {
    if (i === 0) {
      await L.click(mechPanel().locator('button', { hasText: /New mechanic/ })); await P.waitForTimeout(900);
      await setValue(mdlg().locator('textarea[aria-label="Mechanic name"]'), NAME);
      await setValue(mdlg().locator('input[aria-label="Dice count"]'), 3);
    } else { await L.click(entry().locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900); }
    await setMode(p.mode);
    await p.set();
    rec.goalDisabled = await mdlg().locator('select[aria-label="Goal"]').isDisabled();
    rec.fields = await mdlg().evaluate(d => [...d.querySelectorAll('.editor-section input[type=number], .editor-section select')].filter(e => e.getClientRects().length && !e.closest('[hidden]')).map(e => (e.getAttribute('aria-label') || e.closest('label')?.querySelector('span')?.textContent) + '=' + (e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.value) + (e.disabled ? ' [disabled]' : '')).slice(0, 8));
    await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
    rec.afterSave = (await mechState()).library?.status;
    rec.mech = await stored();
    await expand(); rec.lib = await detail();
    rec.result = await testFromLibrary();
    rec.run = await latestRun();
  });
  const res = rec.run?.run?.result;
  rec.check = res ? verify(rec.mech, res) : null;
  out.modes[p.mode] = { fields: rec.fields, goalDisabled: rec.goalDisabled, saved: rec.mech && { mode: rec.mech.mode, count: rec.mech.count, sides: rec.mech.sides, modifier: rec.mech.modifier, goal: rec.mech.goal, target: rec.mech.target, poolThreshold: rec.mech.poolThreshold }, lib: rec.lib, head: rec.result?.result?.head, lines: rec.result?.result?.lines, stored: res && { rolls: res.rolls, kept: res.kept, score: res.score, success: res.success }, check: rec.check, runMechanic: rec.run?.mechanic?.mode };
  L.observe(`Fields ${JSON.stringify(rec.fields)} (Goal disabled ${rec.goalDisabled}). Save: ${JSON.stringify(rec.afterSave)}; stored ${JSON.stringify(out.modes[p.mode].saved)}; library ${JSON.stringify(rec.lib)}. Test result "${rec.result?.result?.head}" ${JSON.stringify(rec.result?.result?.lines)}; stored run result ${JSON.stringify(out.modes[p.mode].stored)}; rule check ${JSON.stringify(rec.check)}.`);
}
const M = out.modes;
const modeOk = (k, mode) => M[k]?.saved?.mode === mode && M[k]?.check?.inRange && M[k]?.check?.scoreOk && M[k]?.check?.successOk && M[k]?.runMechanic === mode;
L.assess(1, (modeOk('sum', 'sum') && M.sum.saved.goal === '>=' && M.sum.saved.target === 10 && modeOk('keep_highest', 'keep_highest') && modeOk('keep_lowest', 'keep_lowest') && modeOk('count_successes', 'count_successes')
  && JSON.stringify(M.keep_highest.stored.kept) === JSON.stringify([Math.max(...M.keep_highest.stored.rolls)]) && JSON.stringify(M.keep_lowest.stored.kept) === JSON.stringify([Math.min(...M.keep_lowest.stored.rolls)])) ? 'PASSED' : 'FAILED',
  `Each combine mode saves and is testable, and every test result obeys its rule when recomputed from the stored rolls. ` + Object.entries(M).map(([k, v]) => `${k}: saved ${JSON.stringify(v.saved)}, library "${v.lib?.summary}" / ${JSON.stringify(v.lib?.detail?.[1])}; the test showed "${v.head}" with rolls ${JSON.stringify(v.stored?.rolls)} and kept ${JSON.stringify(v.stored?.kept)}, and the recomputed score ${v.check?.expScore} and success ${v.check?.expSuccess} matched`).join('. ') + '. Add results sums every die and adds the modifier. Highest and Lowest keep one die. Count successes counts dice at or above the threshold and needs the required number.');

// ---- check 2 -----------------------------------------------------------------------
const hh = {};
let r = await L.step('Edit QA basic check: Combine dice Add results, count 2, Goal Head to head; set opponent 1d8 +1 and "Ties go to" Acting unit; Save and Test', 'Head to head shows opponent dice, modifier and ties, and the test reports the opponent roll', async () => {
  await L.click(entry().locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  await setMode('sum');
  await setValue(mdlg().locator('input[aria-label="Dice count"]'), 2);
  await mdlg().locator('select[aria-label="Goal"]').selectOption('opposed'); await P.waitForTimeout(300);
  hh.visible = await mdlg().evaluate(d => ({ heading: [...d.querySelectorAll('.section-label')].map(s => s.textContent).find(t => /OPPOSING/.test(t)) ?? null, target: !!d.querySelector('input[aria-label="Target number"]'), fields: ['Opponent die sides', 'Opponent dice count', 'Opponent modifier'].map(l => l + '=' + (d.querySelector(`input[aria-label="${l}"]`)?.value ?? 'MISSING')) }));
  hh.tiesDefault = await mdlg().getByLabel('Ties go to').evaluate(s => s.selectedOptions[0]?.textContent);
  await setValue(mdlg().locator('input[aria-label="Opponent die sides"]'), 8);
  await setValue(mdlg().locator('input[aria-label="Opponent modifier"]'), 1);
  await mdlg().getByLabel('Ties go to').selectOption('attacker'); await P.waitForTimeout(300);
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
  hh.mech = await stored();
  await expand(); hh.lib = await detail();
  hh.result = await testFromLibrary();
  hh.run = await latestRun();
});
const hr = hh.run?.run?.result, def = hr?.audit?.defender;
L.observe(`Head to head showed ${JSON.stringify(hh.visible)} with Ties go to "${hh.tiesDefault}" by default. Stored ${JSON.stringify({ goal: hh.mech?.goal, defenderSides: hh.mech?.defenderSides, defenderCount: hh.mech?.defenderCount, defenderModifier: hh.mech?.defenderModifier, ties: hh.mech?.ties })}; library ${JSON.stringify(hh.lib)}. Test "${hh.result?.result?.head}" ${JSON.stringify(hh.result?.result?.lines)}; stored rolls ${JSON.stringify(hr?.rolls)}, defender ${JSON.stringify(def)}.`);
const oppLines = hh.result?.result?.lines || [];
L.assess(2, (hh.visible.heading === 'OPPOSING CHECK / SUM' && hh.visible.target === false && hh.visible.fields.every(f => !/MISSING/.test(f)) && hh.tiesDefault === 'Opponent'
  && hh.mech?.goal === 'opposed' && hh.mech?.defenderSides === 8 && hh.mech?.defenderModifier === 1 && hh.mech?.ties === 'attacker'
  && oppLines.some(l => l.startsWith('Opponent dice: ')) && oppLines.some(l => l.startsWith('Opponent score: '))
  && M.count_successes.goalDisabled === true && M.sum.goalDisabled === false) ? 'PASSED' : 'FAILED',
  `Choosing Head to head replaced the Target number field with the "${hh.visible.heading}" section: ${JSON.stringify(hh.visible.fields)}, plus "Ties go to", which defaults to "${hh.tiesDefault}" and offers Opponent and Acting unit. Setting the opponent to 1d8 +1 with ties to the Acting unit stored defenderSides ${hh.mech?.defenderSides}, defenderCount ${hh.mech?.defenderCount}, defenderModifier ${hh.mech?.defenderModifier} and ties "${hh.mech?.ties}". The library summary read "${hh.lib?.summary}". The test reported ${JSON.stringify(oppLines.filter(l => /^Opponent/.test(l)))}, and the stored defender audit was ${JSON.stringify(def)}. Goal is disabled for Count successes: the Goal select was disabled in that mode (${M.count_successes.goalDisabled}), while it was enabled for Add results (${!M.sum.goalDisabled}), and the stored goal was forced to "${M.count_successes.saved?.goal}".`);

// ---- check 3 -----------------------------------------------------------------------
const v = {};
r = await L.step('Edit QA basic check: type Die sides 1 then 1000001, Dice count 0 then 21, test the resulting 20d1000000 in the Test view, then clear the name and Save', 'Out-of-range numbers clamp to 2..1000000 and 1..20, the clamped check runs, and a blank name is refused with a readable focused alert', async () => {
  await L.click(entry().locator('button', { hasText: /^Edit$/ })); await P.waitForTimeout(900);
  await mdlg().locator('select[aria-label="Goal"]').selectOption('>='); await P.waitForTimeout(300);
  const sides = mdlg().locator('input[aria-label="Die sides"]'), count = mdlg().locator('input[aria-label="Dice count"]');
  await setValue(sides, 1); v.sidesLow = await sides.inputValue();
  await setValue(sides, 1000001); v.sidesHigh = await sides.inputValue();
  await setValue(count, 0); v.countLow = await count.inputValue();
  await setValue(count, 21); v.countHigh = await count.inputValue();
  v.attrs = await mdlg().evaluate(d => ({ sides: ['min', 'max'].map(a => d.querySelector('input[aria-label="Die sides"]').getAttribute(a)), count: ['min', 'max'].map(a => d.querySelector('input[aria-label="Dice count"]').getAttribute(a)) }));
  await L.click(mview('Test')); await P.waitForTimeout(300);
  await L.click(mbtn('Test mechanic')); await P.waitForTimeout(3000);
  v.bigTest = (await mechState()).dialog?.result;
  v.bigRun = (await latestRun())?.run?.result;
  await L.click(mview('Definition')); await P.waitForTimeout(300);
  await setValue(mdlg().locator('textarea[aria-label="Mechanic name"]'), '');
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1000);
  v.refused = (await mechState()).dialog;
  v.storedDuring = await stored();
});
L.observe(`Die sides 1 -> ${v.sidesLow}, 1000001 -> ${v.sidesHigh}; Dice count 0 -> ${v.countLow}, 21 -> ${v.countHigh}; input attributes ${JSON.stringify(v.attrs)}. The clamped 20d1000000 test showed "${v.bigTest?.head}" with ${v.bigRun?.rolls?.length} rolls, max ${v.bigRun ? Math.max(...v.bigRun.rolls) : null}. Saving with a blank name: dialog ${JSON.stringify(v.refused && { title: v.refused.title, alert: v.refused.alert, alertFocused: v.refused.alertFocused })}; stored mechanic unchanged ${JSON.stringify(v.storedDuring && { sides: v.storedDuring.sides, count: v.storedDuring.count, name: v.storedDuring.name })}.`);

r = await L.step('Restore QA basic check to 3d6 + 1, at least 10 (Add results), and Save', 'The mechanic saves in its carried-forward form', async () => {
  await setValue(mdlg().locator('textarea[aria-label="Mechanic name"]'), NAME);
  await setValue(mdlg().locator('input[aria-label="Die sides"]'), 6);
  await setValue(mdlg().locator('input[aria-label="Dice count"]'), 3);
  await setValue(mdlg().locator('input[aria-label="Modifier"]'), 1);
  await setValue(mdlg().locator('input[aria-label="Target number"]'), 10);
  await L.click(mbtn('Save mechanic')); await P.waitForTimeout(1200);
});
const fin = await stored();
out.final = fin && { mode: fin.mode, count: fin.count, sides: fin.sides, modifier: fin.modifier, goal: fin.goal, target: fin.target };
L.observe(`Saved ${JSON.stringify(out.final)}; library status ${JSON.stringify((await mechState()).library?.status)}.`);
L.assess(3, (v.sidesLow === '2' && v.sidesHigh === '1000000' && v.countLow === '1' && v.countHigh === '20' && v.bigRun?.rolls?.length === 20 && Math.max(...v.bigRun.rolls) <= 1000000 && Math.min(...v.bigRun.rolls) >= 1
  && v.refused?.alert === 'Enter a mechanic name before saving.' && v.refused?.alertFocused === true && v.storedDuring?.name === NAME) ? 'PASSED' : 'FAILED',
  `Out-of-range die sides and dice counts are clamped, and a missing name is refused with readable feedback. Die sides typed as 1 became ${v.sidesLow} and 1000001 became ${v.sidesHigh}. Dice count typed as 0 became ${v.countLow} and 21 became ${v.countHigh}. The inputs declare ${JSON.stringify(v.attrs)}. The clamped maximum, 20d1000000, ran through the engine: ${v.bigRun?.rolls?.length} rolls, all between 1 and 1000000 (max ${v.bigRun ? Math.max(...v.bigRun.rolls) : null}). Saving with a blank name was refused with the focused alert "${v.refused?.alert}", the dialog stayed open, and nothing was written. As in M11-02, a clamp shows no message: the field snaps to the limit when focus leaves it, and the snapped value is the only feedback. The mechanic was restored and saved as ${JSON.stringify(out.final)}.`);

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
out.hh = { visible: hh.visible, lines: oppLines, def }; out.v = { ...v, bigRun: v.bigRun && { n: v.bigRun.rolls.length, max: Math.max(...v.bigRun.rolls) }, storedDuring: null, refused: v.refused && { alert: v.refused.alert, focused: v.refused.alertFocused } };
return out;
