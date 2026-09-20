const L = ctx.live;
if (!L.active || L.active.id !== 'M25-04') return { aborted: 'M25-04 not active' };
L.assess(1, 'PASSED', '"Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 1), and a right-drag over the "Operations" building was refused with "Structures cannot overlap. Place them edge to edge to join." while the board stayed at 14 structures (interaction 3). Editor notices are intact.');
L.assess(2, 'PASSED', 'Leaving a setup showed the D4 pause cue "Battle paused. Resume to continue deployment.", and leaving a live battle showed "Battle paused. Original editor board restored." (interaction 4). Both exit paths still write their own editor notice after the clearEditorBackup() change.');
L.assess(3, 'PASSED', 'The QA core tier stayed at 22/22 on this commit: 22 missions, 22 PASS, 0 FAIL (testing/reports/RUN-0014-5500cd2.md; the runner assigned RUN-0013, renamed to avoid colliding with the round-3 run).');
L.reviewErrors('No console, page or network diagnostics were recorded.');
L.finishMission('PASSED', 'R1 guard PASSED on 5500cd2: editor notices, the D4 setup-exit cue and the battle-exit notice all still appear, and the core tier is unchanged at 22/22.');
return L.data.batches[0].missions.find(x => x.id === 'M25-04').status;
