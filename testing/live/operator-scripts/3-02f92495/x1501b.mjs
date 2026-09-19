if (!L.active || L.active.id !== 'M15-01') return { aborted: 'M15-01 not active' };
const o = {};
const r = await L.step('After the second resume, select Bravo Trooper #6 (the unit that attacked before leaving) and Alpha Leader #1 (its target) in Active unit and read their readouts', 'Both units show the same HP and AP as before leaving', async () => {
  o.autoSelected = (await bstate()).active?.label;
  await selectActive('^Bravo Trooper #6 '); o.trooper = (await bstate()).unitHint;
  await selectActive('^Alpha Leader #1 '); o.leader = (await bstate()).unitHint;
  await selectActive('^Bravo Trooper #6 ');
});
L.observe(`On resume the Active unit select showed "${o.autoSelected}". Bravo Trooper #6: "${o.trooper}". Alpha Leader #1: "${o.leader}".`);
L.assess(3, (o.trooper === 'Bravo Trooper / HP 3 / actions 1/2 AP' && o.leader === 'Alpha Leader / HP 2 / actions 0/2 AP') ? 'PASSED' : 'FAILED', 'RE-ASSESSED with complete evidence. The first assessment\'s prose over-claimed a "same unit readout": on resume, the Active unit select showed a different unit, "' + o.autoSelected + '", because leaving clears the selection and the combat panel auto-selects the first unit, the D3 mechanism. After leaving, the Battle panel shows "SAVED BATTLE READY" with "Round 1 / paused / seed 7". Both resumes, from Back to board editor and from the floating button, returned to "LIVE BATTLE", "BATTLE / ROUND 1", Team Bravo playing, Latest event "attack resolved.". Reading the units explicitly (interaction 6): the attacker Bravo Trooper #6 shows "' + o.trooper + '", unchanged from before leaving ("Bravo Trooper / HP 3 / actions 1/2 AP"), and its target Alpha Leader #1 shows "' + o.leader + '", its HP 2 untouched by the failed attack. Same round and same state.');
return o;
