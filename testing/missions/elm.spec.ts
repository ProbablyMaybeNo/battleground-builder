import { test, expect } from '../support/nexus';
import { emptyBoard, makeStructure, type Board, type Element } from '../../src/domain/model';

function boardWithBuilding(floors = 2): Board {
  const board = emptyBoard(36, 36);
  const s = makeStructure(board, 'building', { x: 5, y: 5, w: 8, d: 8 });
  s.floors = floors;
  s.height = floors * 3;
  board.structures.push(s);
  return board;
}

/**
 * The documented attachment rule, re-implemented here rather than imported.
 * QA asserts against the specification, not against the application's own
 * copy of it — otherwise a bug in the rule would validate itself.
 */
function openingSitsOnWall(opening: Element, wall: Element): { ok: boolean; why: string } {
  if (opening.parentId !== wall.parentId) return { ok: false, why: 'different parent structure' };
  if (opening.floor !== wall.floor) return { ok: false, why: `floor ${opening.floor} vs wall floor ${wall.floor}` };
  if (opening.side !== wall.side) return { ok: false, why: `side ${opening.side} vs wall side ${wall.side}` };
  if (opening.width > wall.width) return { ok: false, why: 'opening is wider than its wall' };
  const horizontal = wall.side === 'north' || wall.side === 'south';
  const across = Math.abs(horizontal ? opening.y - wall.y : opening.x - wall.x);
  if (across > 0.001) return { ok: false, why: `opening is ${across.toFixed(3)}" off the wall line` };
  const along = Math.abs(horizontal ? opening.x - wall.x : opening.y - wall.y);
  if (along + opening.width / 2 > wall.width / 2 + 0.001) return { ok: false, why: 'opening extends past the wall end' };
  return { ok: true, why: '' };
}

test('[ELM-001] Add doorway, window, access point and wall; all four are stored in the model', async ({ nexus, page }) => {
  await nexus.seedBoard(boardWithBuilding(1));
  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Select V');

  await nexus.clickBoard(9, 9);
  await expect(page.getByRole('button', { name: 'Close Structure', exact: true })).toBeVisible();

  // Building occupies x 5..13, y 5..13. Each click targets a different edge.
  const placements: [string, number, number][] = [
    ['Doorway', 8, 5],
    ['Window', 13, 8],
    ['Access point', 10, 13],
    ['Wall', 5, 11],
  ];

  for (const [name, x, y] of placements) {
    await page.getByRole('button', { name, exact: true }).click();
    await nexus.clickBoard(x, y);
    await expect(page.getByRole('heading', { name: 'Structure element', exact: true }), `${name} was created`).toBeVisible();
    // Step back up to the parent so the next element can be added.
    await page.getByRole('button', { name: 'Building 01', exact: true }).click();
  }

  const board = await nexus.draft();
  const parentId = board.structures[0].id;

  expect(board.elements, 'four elements persisted').toHaveLength(4);
  expect(board.elements.map(e => e.type).sort(), 'all four element kinds present')
    .toEqual(['access', 'doorway', 'wall', 'window']);
  expect(new Set(board.elements.map(e => e.id)).size, 'element ids are unique').toBe(4);

  for (const e of board.elements) {
    expect(e.parentId, `${e.type} is parented to the building`).toBe(parentId);
    expect(['north', 'east', 'south', 'west'], `${e.type} has a valid side`).toContain(e.side);
    expect(e.floor, `${e.type} floor is within the parent floor count`).toBeGreaterThanOrEqual(1);
    expect(e.floor).toBeLessThanOrEqual(board.structures[0].floors);
    expect(e.width, `${e.type} has a positive width`).toBeGreaterThan(0);
  }

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  const reloaded = await nexus.draft();
  expect(reloaded.elements, 'all four elements survive reload and revalidation').toHaveLength(4);
  expect(reloaded.elements.map(e => e.type).sort()).toEqual(['access', 'doorway', 'wall', 'window']);

  nexus.expectNoPageErrors();
});

test('[ELM-002] An opening attached to an interior wall stays attached when the parent changes', async ({ nexus, page }) => {
  await nexus.seedBoard(boardWithBuilding(2));
  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Select V');

  await nexus.clickBoard(9, 9);
  await page.getByRole('button', { name: 'Inside building', exact: true }).click();

  // Interior wall through the middle of the building.
  await page.getByRole('button', { name: 'Wall', exact: true }).click();
  await nexus.clickBoard(9, 9);
  let board = await nexus.draft();
  expect(board.elements, 'interior wall placed').toHaveLength(1);
  expect(board.elements[0], 'the wall is an interior element').toMatchObject({ type: 'wall', placement: 'interior' });

  // A doorway dropped onto the wall should bind to it.
  await page.getByRole('button', { name: 'Building 01', exact: true }).click();
  await page.getByRole('button', { name: 'Doorway', exact: true }).click();
  await nexus.clickBoard(9, 9);

  board = await nexus.draft();
  expect(board.elements, 'doorway placed').toHaveLength(2);
  const wall = board.elements.find(e => e.type === 'wall')!;
  const door = board.elements.find(e => e.type === 'doorway')!;
  expect(door.wallId, 'the doorway records its host wall').toBe(wall.id);

  const check = openingSitsOnWall(door, wall);
  expect(check.ok, `doorway sits on its wall after placement (${check.why})`).toBe(true);

  // Move the parent structure. The attachment must survive.
  await nexus.setMode('Select V');
  await nexus.clickBoard(6, 6);
  await nexus.setNumber('Position X', '12');

  board = await nexus.draft();
  expect(board.structures[0].x, 'parent moved').toBe(12);
  let w = board.elements.find(e => e.type === 'wall')!;
  let d = board.elements.find(e => e.type === 'doorway')!;
  expect(d.wallId, 'the attachment survives a parent move').toBe(w.id);
  let moved = openingSitsOnWall(d, w);
  expect(moved.ok, `doorway still sits on its wall after the move (${moved.why})`).toBe(true);

  // Resize the parent. Interior elements are remapped; the attachment must hold.
  await nexus.setNumber('Footprint width', '12');

  board = await nexus.draft();
  expect(board.structures[0].parts[0].w, 'parent resized').toBe(12);
  w = board.elements.find(e => e.type === 'wall')!;
  d = board.elements.find(e => e.type === 'doorway')!;
  expect(d.wallId, 'the attachment survives a parent resize').toBe(w.id);
  const resized = openingSitsOnWall(d, w);
  expect(resized.ok, `doorway still sits on its wall after the resize (${resized.why})`).toBe(true);

  // The result must pass the application's own import validation.
  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  const reloaded = await nexus.draft();
  expect(reloaded.elements, 'both elements survive reload and revalidation').toHaveLength(2);
  expect(reloaded.elements.find(e => e.type === 'doorway')!.wallId, 'wallId survives reload')
    .toBe(reloaded.elements.find(e => e.type === 'wall')!.id);

  nexus.expectNoPageErrors();
});
