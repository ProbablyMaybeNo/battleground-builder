const L = ctx.live;
if (!L.active || L.active.id !== 'M15-08A') return { aborted: 'M15-08A not active' };
const missing = L.active.interactions.filter(x => !x.observed).map(x => x.number);
if (JSON.stringify(missing) !== '[1]') return { aborted: 'unexpected', missing };
const text = 'Recorded late (my script returned before its observe call when it found a misplaced unit). The recorded setup began a fresh "QA Terrain Battle" with the Top down camera restored and recalibrated. The deployment roster then read: Bravo Leader 10.5, 22.5; Bravo Trooper 12.5, 22.5; Bravo Trooper 14.5, 22.5; Bravo Scout 16.5, 22.5; QA Ranger 14.5, 33.5; QA Ranger in Reserve (cell 11,10); QA Ranger 9.5, 34.5; QA Ranger Copy 10.5, 12.5. Readiness read "2 to check". Seven of the eight placements matched the intended cells exactly. Start battle was not pressed in this interaction.';
const step = L.active.interactions[0]; step.observed = text;
L.event('observation', { mission: L.active.id, interaction: 1, observed: text, late: true }); L.persist();
return { ok: true, missing: L.active.interactions.filter(x => !x.observed).map(x => x.number) };
