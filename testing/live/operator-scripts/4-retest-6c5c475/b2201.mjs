const L = ctx.live;
if (!L.active || L.active.id !== 'M22-01') return { aborted: 'M22-01 not active' };
L.observe('Harness error, not an application fault: the operator clicked "Add test content" without first opening its collapsed "Test content" disclosure in the Game library panel, so the click timed out on a hidden button. A read-only probe afterwards confirmed the button sits inside <details> "Test content" (closed).');
L.reviewErrors('No browser diagnostics were recorded; the only error is the operator\'s own click timeout.');
L.finishMission('BLOCKED', 'Operator harness error: interaction 2 clicked the hidden "Add test content" button (inside the closed "Test content" disclosure) without pre-checking the locator, so the interaction errored and the mission cannot be passed. Interaction 1 loaded the app normally. Re-run as M22-01A with the same checks.');
const m = L.data.batches[0].missions.find(x => x.id === 'M22-01');
L.addMission('B22', { id: 'M22-01A', name: 'D1 retest: step-0.1 number precision (re-run of M22-01)', tests: m.tests, precondition: 'M22-01 blocked by an operator locator error. The Library gains a unit profile through "Add test content" (inside the "Test content" disclosure) in this mission.', checks: [...m.checks] });
return L.data.batches[0].missions.map(x => x.id + ' ' + x.status);
