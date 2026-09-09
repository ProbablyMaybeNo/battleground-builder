import { test, expect } from '../support/nexus';

/**
 * Board and grid missions.
 *
 * Fixtures are constructed with the application's own domain helpers because a
 * board must be valid to load at all. Every *assertion* below is an
 * independent literal, never a value derived from application code.
 */

test('[BRD-001] Create a 36x36 inch board and confirm the 1 inch grid and coordinate system', async ({ nexus, page }) => {
  await nexus.open();

  await nexus.openPanel('Board');
  await nexus.setNumber('Width', '36');
  await nexus.setNumber('Depth', '36');
  await page.getByRole('button', { name: 'Create blank board', exact: true }).click();

  const created = await nexus.draft();
  expect(created.width, 'board width').toBe(36);
  expect(created.depth, 'board depth').toBe(36);
  expect(created.structures, 'new board starts empty').toEqual([]);
  expect(created.elements).toEqual([]);
  expect(created.markers).toEqual([]);
  expect(created.grid.visible).toBe(true);
  expect(created.grid.snap).toBe(true);

  await page.getByRole('button', { name: 'Close Board settings', exact: true }).click();

  // Grid controls must reach the model, not just the rendering.
  await page.getByRole('button', { name: 'Toggle grid visibility', exact: true }).click();
  expect((await nexus.draft()).grid.visible, 'grid visibility persists to the model').toBe(false);
  await page.getByRole('button', { name: 'Toggle grid visibility', exact: true }).click();

  await page.getByRole('button', { name: 'Toggle grid snapping', exact: true }).click();
  expect((await nexus.draft()).grid.snap, 'grid snap persists to the model').toBe(false);
  await page.getByRole('button', { name: 'Toggle grid snapping', exact: true }).click();
  expect((await nexus.draft()).grid.snap).toBe(true);

  // The load-bearing claim: a drag across named grid cells lands on those exact
  // integer coordinates. 36 inches must mean 36 addressable cells per side.
  await nexus.topDown();
  await nexus.setMode('Build B');
  await nexus.dragBoard([5.5, 5.5], [6.5, 7.5]);

  const board = await nexus.draft();
  expect(board.structures, 'one structure created').toHaveLength(1);
  expect(board.structures[0].x, 'origin X snaps to grid cell 5').toBe(5);
  expect(board.structures[0].y, 'origin Y snaps to grid cell 5').toBe(5);
  expect(board.structures[0].parts, 'footprint spans cells 5-6 by 5-7').toEqual([{ x: 0, y: 0, w: 2, d: 3 }]);

  // Coordinates must be addressable to the far edge of the stated dimensions.
  await nexus.dragBoard([34.5, 34.5], [35.5, 35.5]);
  const far = await nexus.draft();
  expect(far.structures, 'a structure can occupy the last grid cells').toHaveLength(2);
  const edge = far.structures[1];
  expect(edge.x + edge.parts[0].w, 'footprint reaches the board edge exactly').toBe(36);
  expect(edge.y + edge.parts[0].d).toBe(36);

  nexus.expectNoPageErrors();
});

test('[BRD-002] Board dimension bounds are enforced and the grid follows non-square boards', async ({ nexus, page }) => {
  await nexus.open();
  await nexus.openPanel('Board');

  await nexus.setNumber('Width', '48');
  await nexus.setNumber('Depth', '24');
  await page.getByRole('button', { name: 'Create blank board', exact: true }).click();

  let board = await nexus.draft();
  expect(board.width, 'non-square board width').toBe(48);
  expect(board.depth, 'non-square board depth').toBe(24);

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  board = await nexus.draft();
  expect(board.width, 'non-square dimensions survive reload').toBe(48);
  expect(board.depth).toBe(24);

  // parseBoard accepts integers in [4,120]. The editor must not be able to
  // produce a board its own validator would reject on reload.
  await nexus.openPanel('Board');
  for (const [width, depth] of [['2', '2'], ['500', '500'], ['0', '0'], ['-10', '36']]) {
    await nexus.setNumber('Width', width);
    await nexus.setNumber('Depth', depth);
    await page.getByRole('button', { name: 'Create blank board', exact: true }).click();

    const result = await nexus.draft();
    expect(Number.isInteger(result.width), `width stays an integer after entering ${width}`).toBe(true);
    expect(Number.isInteger(result.depth), `depth stays an integer after entering ${depth}`).toBe(true);
    expect(result.width, `width stays within 4-120 after entering ${width}`).toBeGreaterThanOrEqual(4);
    expect(result.width).toBeLessThanOrEqual(120);
    expect(result.depth, `depth stays within 4-120 after entering ${depth}`).toBeGreaterThanOrEqual(4);
    expect(result.depth).toBeLessThanOrEqual(120);
  }

  // Whatever the editor produced must still round-trip through the validator.
  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  const survived = await nexus.draft();
  expect(survived.width, 'the board the editor produced reloads without being rejected').toBeGreaterThanOrEqual(4);

  nexus.expectNoPageErrors();
});
