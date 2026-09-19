const L = ctx.live;
L.assess(1, 'PASSED', 'Changing the Barrier type colour in the catalogue moved the shared colour from #d5c080 to #33ddff, and Barrier 02, which carries no override (stored colour null), followed it: the interaction 3 screenshot shows the catalogue BARRIER swatch cyan and Barrier 02 rendering cyan on the board.');
L.assess(2, 'PASSED', 'Barrier 01 kept its custom #ff33aa through the shared-colour change, rendering amber-pink beside the cyan Barrier 02, with the inspector showing a pink Color chip next to a "Use type color" control. Clicking that control dropped the override - stored colour #ff33aa to null with the notice "Board updated" - so the barrier returned to the shared type colour. Correction recorded in-run: my first attempt at this control did nothing because the step did not expand "Dimensions & appearance"; the control was present, visible and enabled once revealed, so this was my miss rather than a missing control.');
L.assess(3, 'PASSED', 'Both colour operations are ordinary history entries. Undo after the shared-colour change restored #d5c080 while leaving Barrier 01 overridden, and Undo after "Use type color" restored the #ff33aa override, each with the notice "Undone".');
L.reviewErrors('No console, page or network diagnostics were recorded during this mission.');
L.finishMission('PASSED', 'Type colours behave as designed: the catalogue colour is shared by every structure of that type which has no override, a per-object colour set in the inspector survives changes to the shared colour, "Use type color" drops the override, and each change undoes cleanly.');
const b06 = L.data.batches.find(b => b.id === 'B06');
return {
  finished: 'M06-06 PASSED',
  b06: b06.missions.map(m => m.id + ' ' + m.status),
  totals: L.data.batches.flatMap(b => b.missions).reduce((a, m) => { a[m.status] = (a[m.status] || 0) + 1; return a; }, {}),
};
