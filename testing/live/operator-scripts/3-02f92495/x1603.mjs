if (!L.active || L.active.id !== 'M16-03') return { aborted: 'M16-03 not active' };
const o = {};
const pendingGroup = () => P.locator('[role="group"][aria-label="Pending objective check"]');
const lastCheck = () => P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); const e = r?.events?.at(-1); if (!e) return null; const c = e.check; const a = c?.result?.audit ?? {}; return { summary: e.summary, keys: Object.keys(e), manual: c?.manualRolls ?? c?.request?.manualRolls ?? null, rolls: a.rolls ?? a.kept ?? a.original ?? null, score: a.score ?? null, success: c?.result?.success ?? null, audit: JSON.stringify(a).slice(0, 300) }; });
const run = async (rollsValue) => {
  await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery');
  const load = await press(cc().locator('button', { hasText: /^Load portable battle$/ })); await P.waitForTimeout(1500);
  await selectActive('^Scout #1 ');
  await openSummaryIn(cc(), 'Manual dice entry');
  const rolls = cc().locator('input[aria-label="Rolls"]'); if ((await rolls.count()) === 1 && await rolls.isVisible()) await setValue(rolls, rollsValue);
  const dice = pendingGroup().locator('input[aria-label="Objective manual dice"]');
  if ((await dice.count()) === 1 && await dice.isVisible()) await setValue(dice, '6');
  const resolve = await press(pendingGroup().locator('button', { hasText: /^Resolve objective check$/ }));
  const s = await bstate();
  const save = await press(cc().locator('button', { hasText: /^Save$/ }));
  return { load, rolls: await rolls.inputValue().catch(() => null), resolve, latest: s.latest?.summary, outcome: s.outcome, save, check: await lastCheck() };
};
const r = await L.step('Twice from the pending portable save: "Load portable battle", set the combat Rolls field (first empty, then "1"), enter 6 in Objective manual dice, "Resolve objective check", then Save and read the dice recorded on the resolving event in the saved battle', 'Record which dice the objective check used in each case', async () => {
  o.empty = await run('');
  o.one = await run('1');
  const rolls = cc().locator('input[aria-label="Rolls"]'); if ((await rolls.count()) === 1 && await rolls.isVisible()) await setValue(rolls, '');
});
L.observe(`Rolls empty + objective dice 6: ${JSON.stringify(o.empty)}. Rolls "1" + objective dice 6: ${JSON.stringify(o.one)}. Rolls field cleared afterwards.`);
o.errors = L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 160));
return o;
