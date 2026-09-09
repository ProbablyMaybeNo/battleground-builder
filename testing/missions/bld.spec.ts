import { test, expect } from '../support/nexus';
import { emptyBoard } from '../../src/domain/model';

test('[BLD-001] Right-drag builds an exact snapped footprint with a live size readout', async ({ nexus, page }) => {
  await nexus.seedBoard(emptyBoard(36, 36));
  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Build B');

  // Drag held open mid-gesture so the live readout can be observed.
  const from = await nexus.boardPoint(2.5, 2.5);
  const to = await nexus.boardPoint(7.5, 9.5);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(to.x, to.y, { steps: 12 });

  await expect(page.getByText(/6\s*×\s*8/), 'live footprint readout during the drag').toBeVisible();
  expect((await nexus.draft()).structures, 'nothing is committed until release').toHaveLength(0);

  await page.mouse.up({ button: 'right' });

  const built = await nexus.draft();
  expect(built.structures, 'release commits exactly one structure').toHaveLength(1);
  expect(built.structures[0].type).toBe('building');
  expect(built.structures[0].x, 'origin X').toBe(2);
  expect(built.structures[0].y, 'origin Y').toBe(2);
  expect(built.structures[0].parts, '6 x 8 inch footprint').toEqual([{ x: 0, y: 0, w: 6, d: 8 }]);
  expect(built.structures[0].floors, 'new structures start on one floor').toBe(1);

  // A second, different structure type through the same gesture.
  await page.getByRole('button', { name: /^Wall .*default height/ }).click();
  await nexus.dragBoard([14.5, 2.5], [18.5, 2.5]);

  const second = await nexus.draft();
  expect(second.structures, 'second structure created').toHaveLength(2);
  expect(second.structures[1].type).toBe('wall');
  expect(second.structures[1].parts[0], 'wall footprint matches the drag').toMatchObject({ w: 5, d: 1 });
  expect(new Set(second.structures.map(s => s.id)).size, 'structure ids are unique').toBe(2);

  nexus.expectNoPageErrors();
});

test('[BLD-002] Overlapping placement is rejected and edge-to-edge placement is allowed', async ({ nexus, page }) => {
  await nexus.seedBoard(emptyBoard(36, 36));
  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Build B');

  // Occupies x 5..9, y 5..9.
  await nexus.dragBoard([5.5, 5.5], [8.5, 8.5]);
  const first = await nexus.draft();
  expect(first.structures, 'first structure placed').toHaveLength(1);
  expect(first.structures[0]).toMatchObject({ x: 5, y: 5, parts: [{ x: 0, y: 0, w: 4, d: 4 }] });

  // Overlaps the first by one cell in each axis.
  await nexus.dragBoard([8.5, 8.5], [11.5, 11.5]);

  const afterOverlap = await nexus.draft();
  expect(afterOverlap.structures, 'the overlapping structure is not created').toHaveLength(1);
  await expect(page.getByRole('status'), 'a readable refusal is surfaced').toContainText(/overlap/i);

  // Edge to edge: starts exactly where the first structure ends.
  await nexus.dragBoard([9.5, 5.5], [11.5, 8.5]);

  const afterAdjacent = await nexus.draft();
  expect(afterAdjacent.structures, 'the edge-to-edge structure is accepted').toHaveLength(2);
  expect(afterAdjacent.structures[1]).toMatchObject({ x: 9, y: 5, parts: [{ x: 0, y: 0, w: 3, d: 4 }] });

  // The rejection must not have corrupted the surviving structure.
  expect(afterAdjacent.structures[0], 'the original structure is untouched by the rejected attempt')
    .toEqual(first.structures[0]);

  nexus.expectNoPageErrors();
});
