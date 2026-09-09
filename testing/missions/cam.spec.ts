import { test, expect } from '../support/nexus';
import { emptyBoard, makeStructure, markerColors, uid, type Board } from '../../src/domain/model';

function populated(): Board {
  const board = emptyBoard(36, 36);
  const a = makeStructure(board, 'building', { x: 5, y: 5, w: 6, d: 6 });
  a.floors = 2;
  a.height = 6;
  board.structures.push(a, makeStructure(board, 'platform', { x: 20, y: 20, w: 5, d: 5 }));
  board.markers.push({
    id: uid(), name: 'Uplink', type: 'objective',
    x: 14, y: 14, w: 3, d: 3, color: markerColors.objective, notes: '',
  });
  return board;
}

test('[CAM-001] Orbit, pan, zoom and reset never mutate board data', async ({ nexus, page }) => {
  await nexus.seedBoard(populated());
  await nexus.open();
  await nexus.setMode('Select V');

  const before = await nexus.draft();
  expect(before.structures, 'fixture loaded').toHaveLength(2);

  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  const drag = async (dx: number, dy: number, button: 'left' | 'middle') => {
    await page.mouse.move(cx, cy);
    await page.mouse.down({ button });
    await page.mouse.move(cx + dx, cy + dy, { steps: 15 });
    await page.mouse.up({ button });
  };

  await drag(140, 70, 'left');    // orbit
  await drag(-90, 40, 'middle');  // pan
  await page.mouse.move(cx, cy);
  await page.mouse.wheel(0, -220); // zoom in
  await page.mouse.wheel(0, 160);  // zoom out

  expect(await nexus.draft(), 'orbit, pan and zoom leave the board untouched').toEqual(before);

  // Every camera preset, then back to the default.
  await nexus.openPanel('Camera');
  for (const preset of ['Top down', 'Low angle', 'Isometric']) {
    await page.getByRole('button', { name: preset, exact: true }).click();
    expect(await nexus.draft(), `the ${preset} preset leaves the board untouched`).toEqual(before);
  }
  await page.getByRole('button', { name: 'Close Camera', exact: true }).click();

  await page.getByRole('button', { name: 'Reset to isometric view', exact: true }).click();
  expect(await nexus.draft(), 'resetting the view leaves the board untouched').toEqual(before);

  // The scene must still be alive and still selectable after all that.
  await expect(canvas, 'the canvas still renders').toBeVisible();
  await nexus.topDown();
  await nexus.clickBoard(8, 8);
  await expect(page.getByRole('button', { name: 'Close Structure', exact: true }), 'objects remain selectable after navigation')
    .toBeVisible();

  expect(await nexus.draft(), 'selection after navigation still does not mutate the board').toEqual(before);

  nexus.expectNoPageErrors();
});
