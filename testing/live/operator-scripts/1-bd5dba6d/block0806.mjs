// Close M08-06 as BLOCKED (operator error), restore the board, and register the
// re-run. The blocked note is built from measured board data rather than from
// my assumption about what the new building was called.
const L = ctx.live, P = ctx.live.page;
const readBoard = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const names = b.structures.map(s => s.name);
  const counts = names.reduce((m, n) => Object.assign(m, { [n]: (m[n] || 0) + 1 }), {});
  return {
    structures: b.structures.length, elements: b.elements.length, markers: b.markers.length,
    duplicateNames: Object.entries(counts).filter(([, n]) => n > 1).map(([k, n]) => k + ' x' + n),
    buildingNames: b.structures.filter(s => s.type === 'building').map(s => s.name).sort(),
    nearby: b.structures.filter(s => s.y >= 21 && s.y <= 27).map(s => ({ name: s.name, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, id: s.id })),
  };
});

const out = { before: await readBoard() };
const errored = L.active.interactions.filter(s => s.error).map(s => ({ n: s.number, label: s.label, error: (s.error || '').split('\n')[0] }));
out.errored = errored;

L.finishMission('BLOCKED', 'Operator harness error, not an application fault. The script looked the newly built structure up by an assumed name, "Building 11", and the application had in fact named it "' + (out.before.nearby.map(s => s.name).join('", "') || 'unknown') + '" among the structures near the build site. makeStructure names a new structure as its type name plus the count of existing structures of that type plus one, and because the M08-01 join merged Building 09 into Building 10, only nine buildings remained, so the next ordinal produced a name that was already taken. The name lookup therefore returned null and the second interaction threw "Cannot read properties of null (reading \'x\')" while computing the drag origin, which makes the mission un-PASSable. Board state at the point of failure: ' + JSON.stringify({ structures: out.before.structures, elements: out.before.elements, markers: out.before.markers }) + ' with duplicate structure names ' + JSON.stringify(out.before.duplicateNames) + '. The stray building created by the first interaction is undone as part of closing this attempt. Worth carrying forward as an application observation rather than a defect: structure names are not unique keys - ids are - so a join that retires an ordinal lets a later build reuse a name that is still on the board, and the On board list then shows two identically named rows. Re-run as M08-06A, which identifies the new structure by id difference instead of by name.');

// Restore the board to its pre-mission shape: 23 structures, 5 elements, 1 marker.
let undos = 0;
while (undos < 4) {
  const c = await readBoard();
  if (c.structures === 23 && c.elements === 5 && c.markers === 1) break;
  await L.click(P.getByRole('button', { name: 'Undo', exact: true }));
  await P.waitForTimeout(700);
  undos += 1;
}
out.undos = undos;
out.after = await readBoard();

L.addMission('B08', {
  id: 'M08-06A',
  name: 'Mixed history (re-run of M08-06)',
  precondition: 'Board loaded with the sample structures, camera top-down, and clear space around board cell 5,22 for a build and its neighbour.',
  checks: [
    'Build, move, resize, recolour, place a marker, join and delete in sequence, each visibly applied',
    'Undo back to the original board and Redo forward to the final board, both matching',
    "After a reload the final board's geometry and names are intact",
  ],
});

out.missions = L.data.batches.find(b => b.id === 'B08').missions.map(m => m.id + ':' + m.status);
return out;
