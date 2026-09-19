const L = ctx.live;
if (!L.active || L.active.id !== 'M22-05') return { aborted: 'M22-05 not active' };
L.observe('Harness error, not an application fault: the operator checked that input[aria-label="Position X"] existed but not that it was visible; it sits inside the closed "Dimensions & appearance" disclosure of the structure inspector, so the click timed out. Nothing was typed; the water feature is still at 1,1.');
L.reviewErrors('No browser diagnostics were recorded; the only error is the operator\'s own click timeout.');
L.finishMission('BLOCKED', 'Operator harness error at interaction 5 (a hidden inspector field was clicked without checking visibility), which makes the mission unpassable. Interactions 1–4 were recorded setup only (left the reference battle — the editor board was restored to "Outpost / Sector 07" with 14 structures; opened Structures > On board; selected "Test Rivers / lakes"). Re-run as M22-05A.');
const m = L.data.batches[0].missions.find(x => x.id === 'M22-05');
L.addMission('B22', { id: 'M22-05A', name: 'D5 retest: deployment versus Start battle (re-run of M22-05)', tests: m.tests, precondition: 'M22-05 blocked by an operator locator error. Board editor with "Test Rivers / lakes" selected in Structures > On board; the water is moved into view through the inspector\'s "Dimensions & appearance" Position fields in this mission, then a new two-team setup is begun.', checks: [...m.checks] });
return L.data.batches[0].missions.map(x => x.id + ' ' + x.status);
