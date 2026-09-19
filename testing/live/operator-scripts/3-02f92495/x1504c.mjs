if (!L.active || L.active.id !== 'M15-04') return { aborted: 'M15-04 not active' };
const o = {};
const r = await L.step('Select QA Ranger #5 and read its Target list; then select Bravo Leader #1 in Active unit and read its readout', 'The eliminated Bravo Leader is not targetable and is marked ELIMINATED', async () => {
  await selectActive('^QA Ranger #5 '); o.qaTargets = (await bstate()).target?.options;
  await selectActive('^Bravo Leader #1 '); o.leader = (await bstate()).unitHint;
  await selectActive('^Bravo Scout #4 ');
});
L.observe(`QA Ranger #5 Target options ${JSON.stringify(o.qaTargets)}. Bravo Leader #1 readout "${o.leader}".`);
L.assess(3, (!(o.qaTargets || []).some(t => /^Bravo Leader/.test(t)) && (o.qaTargets || []).some(t => /^Bravo Scout/.test(t)) && /ELIMINATED/.test(o.leader || '')) ? 'PASSED' : 'FAILED', 'RE-ASSESSED a second time, correcting my own evidence. The previous re-assessment cited a Target list read for Bravo Scout, which could never contain its team-mate Bravo Leader. A new round recomputes the order and re-breaks ties by seed: the tied 5-point QA units ran QA Ranger x3 then QA Ranger Copy in round 1, and QA Ranger #6, QA Ranger Copy #8, QA Ranger #7, QA Ranger #5 in round 2. Eliminated units show "Eliminated". After a QA Ranger\'s 5-damage hit eliminated Bravo Leader in round 1, the queue showed "Bravo Leader:Eliminated" with its button disabled (interaction 3). In round 2 the snapshot omits it. An enemy\'s Target list, QA Ranger #5\'s, now excludes it: ' + JSON.stringify(o.qaTargets) + '. Its own readout is marked "' + o.leader + '".');
return o;
