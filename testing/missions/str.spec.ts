import { test, expect } from '../support/nexus';
import { emptyBoard, makeStructure, snapElement, type Board } from '../../src/domain/model';

/** One 6x6 building with its origin at grid cell (5,5), so its centre is (8,8). */
function boardWithBuilding(): Board {
  const board = emptyBoard(36, 36);
  const s = makeStructure(board, 'building', { x: 5, y: 5, w: 6, d: 6 });
  s.name = 'Subject building';
  board.structures.push(s);
  return board;
}

test('[STR-001] Full structure edit lifecycle: select, move, resize, recolour, opacity, delete', async ({ nexus, page }) => {
  await nexus.seedBoard(boardWithBuilding());
  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Select V');

  await nexus.clickBoard(8, 8);
  await expect(page.getByRole('button', { name: 'Close Structure', exact: true }), 'contextual panel opens').toBeVisible();

  await nexus.setNumber('Position X', '12');
  expect((await nexus.draft()).structures[0].x, 'move via the inspector').toBe(12);

  await nexus.setNumber('Position Y', '14');
  expect((await nexus.draft()).structures[0].y, 'move on the second axis').toBe(14);

  await nexus.setNumber('Footprint width', '9');
  let board = await nexus.draft();
  expect(board.structures[0].parts[0].w, 'resize width').toBe(9);
  expect(board.structures[0].parts[0].d, 'depth is unchanged by a width edit').toBe(6);

  await nexus.setNumber('Footprint depth', '4');
  expect((await nexus.draft()).structures[0].parts[0].d, 'resize depth').toBe(4);

  await page.getByLabel('Structure color', { exact: true }).fill('#b088cc');
  expect((await nexus.draft()).structures[0].color, 'colour edit').toBe('#b088cc');

  await page.getByRole('slider', { name: 'Opacity' }).fill('55');
  expect((await nexus.draft()).structures[0].opacity, 'opacity edit').toBeCloseTo(0.55, 5);

  // Duplicate must produce a distinct object in free space, not a shared reference.
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click();
  board = await nexus.draft();
  expect(board.structures, 'duplicate adds one structure').toHaveLength(2);
  const [original, copy] = board.structures;
  expect(copy.id, 'the duplicate has its own id').not.toBe(original.id);
  expect(copy.parts, 'the duplicate keeps the footprint').toEqual(original.parts);
  expect(copy.color).toBe('#b088cc');
  expect([copy.x, copy.y], 'the duplicate is offset into free space').not.toEqual([original.x, original.y]);

  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  board = await nexus.draft();
  expect(board.structures, 'delete removes exactly one structure').toHaveLength(1);
  expect(board.structures[0].id, 'the surviving structure is the original').toBe(original.id);
  expect(board.structures[0], 'the original is otherwise untouched').toEqual(original);

  nexus.expectNoPageErrors();
});

test('[STR-002] Change structure floor, close, reopen: floor persists and height equals floors times three', async ({ nexus, page }) => {
  await nexus.seedBoard(boardWithBuilding());
  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Select V');

  await nexus.clickBoard(8, 8);
  let board = await nexus.draft();
  expect(board.structures[0].floors, 'starts on one floor').toBe(1);
  expect(board.structures[0].height, 'starting height').toBe(3);

  await page.getByRole('button', { name: 'Increase floors', exact: true }).click();

  board = await nexus.draft();
  expect(board.structures[0].floors, 'floor count increments').toBe(2);
  expect(board.structures[0].height, 'height tracks floors x 3').toBe(6);

  // Close the contextual panel and reselect — the workflow named in the brief.
  await page.getByRole('button', { name: 'Close Structure', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Close Structure', exact: true })).toHaveCount(0);

  await nexus.clickBoard(8, 8);
  await expect(page.getByRole('button', { name: 'Close Structure', exact: true }), 'panel reopens').toBeVisible();

  board = await nexus.draft();
  expect(board.structures[0].floors, 'floor count survives close and reopen').toBe(2);
  expect(board.structures[0].height, 'height survives close and reopen').toBe(6);

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  board = await nexus.draft();
  expect(board.structures[0].floors, 'floor count survives reload').toBe(2);
  expect(board.structures[0].height, 'height survives reload').toBe(6);

  // Third floor, then back down — the invariant must hold in both directions.
  await nexus.topDown();
  await nexus.clickBoard(8, 8);
  await page.getByRole('button', { name: 'Increase floors', exact: true }).click();
  board = await nexus.draft();
  expect([board.structures[0].floors, board.structures[0].height], 'three floors').toEqual([3, 9]);

  await page.getByRole('button', { name: 'Decrease floors', exact: true }).click();
  board = await nexus.draft();
  expect([board.structures[0].floors, board.structures[0].height], 'back to two floors').toEqual([2, 6]);

  nexus.expectNoPageErrors();
});

test('[STR-003] Join two touching buildings preserves the footprint and attached elements', async ({ nexus, page }) => {
  const board = emptyBoard(36, 36);
  const west = makeStructure(board, 'building', { x: 5, y: 5, w: 5, d: 5 });
  west.name = 'West wing';
  const east = makeStructure(board, 'building', { x: 10, y: 5, w: 5, d: 5 });
  east.name = 'East wing';
  board.structures.push(west, east);
  // A doorway on each, so the join has element re-parenting to get right.
  board.elements.push(snapElement(west, 2.5, 5, 'doorway'), snapElement(east, 2.5, 5, 'doorway'));
  await nexus.seedBoard(board);

  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Select V');

  const before = await nexus.draft();
  expect(before.structures, 'two buildings seeded').toHaveLength(2);
  expect(before.elements, 'one doorway each').toHaveLength(2);
  const areaBefore = before.structures.reduce((n, s) => n + s.parts.reduce((m, p) => m + p.w * p.d, 0), 0);
  const doorPositionsBefore = before.elements
    .map(e => {
      const parent = before.structures.find(s => s.id === e.parentId)!;
      return { x: parent.x + e.x, y: parent.y + e.y, type: e.type };
    })
    .sort((a, b) => a.x - b.x || a.y - b.y);

  await page.keyboard.press('Control+a');
  await page.getByRole('button', { name: 'Join buildings', exact: true }).click();

  const after = await nexus.draft();
  expect(after.structures, 'the two buildings become one').toHaveLength(1);

  const joined = after.structures[0];
  const areaAfter = joined.parts.reduce((m, p) => m + p.w * p.d, 0);
  expect(areaAfter, 'total footprint area is preserved by the join').toBe(areaBefore);

  expect(after.elements, 'no element is lost').toHaveLength(2);
  expect(after.elements.every(e => e.parentId === joined.id), 'both elements re-parent to the survivor').toBe(true);

  const doorPositionsAfter = after.elements
    .map(e => ({ x: joined.x + e.x, y: joined.y + e.y, type: e.type }))
    .sort((a, b) => a.x - b.x || a.y - b.y);
  expect(doorPositionsAfter, 'doorways keep their world positions through the join').toEqual(doorPositionsBefore);

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  const reloaded = await nexus.draft();
  expect(reloaded.structures, 'the joined structure passes validation on reload').toHaveLength(1);
  expect(reloaded.elements).toHaveLength(2);

  nexus.expectNoPageErrors();
});
