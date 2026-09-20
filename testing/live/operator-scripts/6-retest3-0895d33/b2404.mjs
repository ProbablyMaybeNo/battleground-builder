const L = ctx.live;
if (!L.active || L.active.id !== 'M24-04') return { aborted: 'M24-04 not active' };
L.observe('Harness error, not an application fault: the mission began while the "QA D3 A" battle setup was still active (resumed at the end of M24-02), and the editor rail is disabled during setup, so the first step\'s click on "Toggle Board panel" timed out on a disabled button. Nothing was changed.');
L.reviewErrors('No browser diagnostics were recorded; the only error is the operator\'s own click timeout on a disabled control.');
L.finishMission('BLOCKED', 'Operator harness error at interaction 1: the Board panel was clicked while a battle setup was still active, so the rail button was disabled. Re-run as M24-04A, which leaves the setup first.');
const m = L.data.batches[0].missions.find(x => x.id === 'M24-04');
L.addMission('B24', { id: 'M24-04A', name: 'D16 retest: resuming a reference-battle setup and the editor board (re-run of M24-04)', tests: m.tests, precondition: 'M24-04 blocked by an operator error. This mission first leaves the active setup, then renames and saves a distinctive editor board and runs the reference-setup resume path with a control.', checks: [...m.checks] });
return L.data.batches[0].missions.map(x => x.id + ' ' + x.status).join(', ');
