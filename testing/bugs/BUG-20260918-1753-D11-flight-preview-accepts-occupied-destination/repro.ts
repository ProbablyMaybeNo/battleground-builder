// D11 reproduction. Adapted from the run folder's D11-repro.ts: imports are relative to this folder, so it runs against the current checkout.
// Run from the repository root: npx tsx testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/repro.ts testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/D11-seed13-run.json
import { previewAdvancedMovement } from '../../../src/simulation/advancedMovement.ts';
import { positionErrors } from '../../../src/simulation/movement.ts';
import { defaultSpatialConfig } from '../../../src/simulation/spatialGeometry.ts';
import { readFileSync } from 'node:fs';
const o = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const c = o.run.checkpoint; const setup = c.setup; const config = setup.spatial ?? defaultSpatialConfig(setup.board);
const flight = c.milestone.configuration.movement.find((m: any) => m.id === 'flight');
const mover = 'cyan:unit:2:relay-scout';
for (const dest of [{ x: 9, y: 9, z: 0 }, { x: 7.75, y: 9, z: 0 }, { x: 5, y: 5, z: 0 }]) {
  const p = previewAdvancedMovement(setup, config, mover, dest, flight);
  console.log('flight to', JSON.stringify(dest), '-> legal', p.legal, 'errors', JSON.stringify(p.errors), '| positionErrors at dest', JSON.stringify(positionErrors(setup, config, mover, dest)));
}
