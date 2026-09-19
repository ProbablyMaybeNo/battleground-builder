const L = ctx.live; const m = L.data.batches.flatMap(b => b.missions).find(x => x.id === 'M19-05');
if (!m || m.status !== 'PASSED' || !m.assessments?.['2']) return { aborted: 'unexpected record' };
const note = ' Correction (recorded after finishing): nexus.battle.runtime.v1 holds only the explicit "Save battle" save (state/combat.ts save()), here a Summed roll-over save, not the live battle, so its unchanged hash says nothing about the live state. The live-battle evidence is the unchanged header "BATTLE / ROUND 1", the live status "Amber / playing", the battle-board draft (Opposed roll-under) and the editor backup. The replay keeps its session in dialog state and never calls the combat store. The verdict stands.';
m.assessments['2'].observed += note;
L.event('correction', { mission: 'M19-05', check: 3, note: note.trim() }); L.persist();
return { ok: true, tail: m.assessments['2'].observed.slice(-160) };
