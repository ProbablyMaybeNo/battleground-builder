if (!L.active || L.active.id !== 'M15-06B') return { aborted: 'M15-06B not active' };
const o = {};
const moveHint = () => cc().evaluate(c => { const det = [...c.querySelectorAll('details')].find(d => d.querySelector('summary')?.textContent === 'Movement'); return det?.nextElementSibling?.textContent ?? null; });
const typed = async (x, y) => { for (const [l, v] of [['Destination X', x], ['Destination Y', y], ['Destination Z', 0]]) await setValue(cc().locator(`input[aria-label="${l}"]`), v); if (await cbtn('Preview move').isEnabled()) { await L.click(cbtn('Preview move')); await P.waitForTimeout(800); } return { hint: await moveHint(), commit: (await bstate()).buttons?.['Commit move'] }; };
const r = await L.step('Type Destination 16.25 / 24.75 / 0 (where the 16,24 board click lands, given the +0.25/+0.75 pick offset seen at 18,22) and Preview move; then type 16 / 23.75 / 0 (inside the Point of interest, clear of every 1-inch base) and Preview move; Commit move only if that preview is legal', 'The first point overlaps a Bravo base and is blocked; the clear point is legal, and committing it enters the dangerous marker and applies 2 damage', async () => {
  o.before = (await bstate()).unitHint;
  o.overlap = await typed(16.25, 24.75);
  o.clear = await typed(16, 23.75);
  o.committed = false;
  if (o.clear.commit === 'enabled') { await L.click(cbtn('Commit move')); await actWait(); o.committed = true; }
  const s = await bstate(); o.after = { unit: s.unitHint, latest: s.latest?.summary, details: s.latest?.details };
});
L.observe(`Before "${o.before}". 16.25/24.75: ${JSON.stringify(o.overlap)}. 16/23.75: ${JSON.stringify(o.clear)}. Committed ${o.committed}; after ${JSON.stringify(o.after)}.`);
o.interactionError = L.active.interactions.at(-1)?.error ?? null;
return o;
