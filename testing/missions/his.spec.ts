import { test, expect } from '../support/nexus';
import { emptyBoard, makeStructure, snapElement, type Board } from '../../src/domain/model';

test('[HIS-001] Undo and redo across a mixed operation sequence return exact prior states', async ({ nexus, page }) => {
  await nexus.seedBoard(emptyBoard(36, 36));
  await nexus.open();
  await nexus.topDown();

  const snapshots: Board[] = [await nexus.draft()];

  await nexus.setMode('Build B');
  await nexus.dragBoard([5.5, 5.5], [9.5, 9.5]);
  snapshots.push(await nexus.draft());

  await page.getByRole('button', { name: /^Barrier .*default height/ }).click();
  await nexus.dragBoard([15.5, 5.5], [18.5, 5.5]);
  snapshots.push(await nexus.draft());

  await nexus.setMode('Select V');
  await nexus.clickBoard(7, 7);
  await nexus.setNumber('Position X', '20');
  snapshots.push(await nexus.draft());

  await page.getByRole('button', { name: 'Increase floors', exact: true }).click();
  snapshots.push(await nexus.draft());

  await nexus.setMode('Place P');
  await page.getByRole('button', { name: /^Objective 3 inch circle/ }).click();
  await nexus.clickBoard(28, 28);
  snapshots.push(await nexus.draft());

  await nexus.setMode('Select V');
  await nexus.clickBoard(16.5, 5.5);
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  snapshots.push(await nexus.draft());

  // Every recorded state must be distinct, or the sequence is not exercising history.
  const fingerprints = snapshots.map(s => JSON.stringify(s));
  expect(new Set(fingerprints).size, 'each operation produced a distinct board state').toBe(snapshots.length);

  // Undo all the way back, comparing against each recorded prior state.
  for (let i = snapshots.length - 2; i >= 0; i--) {
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    expect(await nexus.draft(), `undo returns to recorded state ${i}`).toEqual(snapshots[i]);
  }

  // Redo all the way forward.
  for (let i = 1; i < snapshots.length; i++) {
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    expect(await nexus.draft(), `redo returns to recorded state ${i}`).toEqual(snapshots[i]);
  }

  // Undo past the beginning must be inert, not destructive.
  for (let i = 0; i < snapshots.length + 3; i++) {
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    if (await undo.isDisabled()) break;
    await undo.click();
  }
  expect(await nexus.draft(), 'exhausting undo lands exactly on the initial state').toEqual(snapshots[0]);

  nexus.expectNoPageErrors();
});

test('[HIS-002] Copy, cut and paste round-trip preserves geometry and child elements', async ({ nexus, page }) => {
  const board = emptyBoard(36, 36);
  const s = makeStructure(board, 'building', { x: 5, y: 5, w: 5, d: 5 });
  s.name = 'Source building';
  board.structures.push(s);
  board.elements.push(snapElement(s, 2.5, 5, 'doorway'));
  await nexus.seedBoard(board);

  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Select V');
  await nexus.clickBoard(7.5, 7.5);
  await expect(page.getByRole('button', { name: 'Close Structure', exact: true })).toBeVisible();

  const before = await nexus.draft();
  const sourceId = before.structures[0].id;
  const sourceDoorId = before.elements[0].id;

  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');

  let after = await nexus.draft();
  expect(after.structures, 'paste adds one structure').toHaveLength(2);
  expect(after.elements, 'paste brings the child element with it').toHaveLength(2);

  const copy = after.structures.find(x => x.id !== sourceId)!;
  const copyDoor = after.elements.find(e => e.id !== sourceDoorId)!;

  expect(copy.id, 'the pasted structure has a new id').not.toBe(sourceId);
  expect(copy.parts, 'the pasted structure keeps the footprint').toEqual(before.structures[0].parts);
  expect(copyDoor.id, 'the pasted element has a new id').not.toBe(sourceDoorId);
  expect(copyDoor.parentId, 'the pasted element is parented to the copy').toBe(copy.id);
  expect(copyDoor.type).toBe('doorway');

  const ids = [...after.structures, ...after.elements, ...after.markers].map(o => o.id);
  expect(new Set(ids).size, 'no id is duplicated anywhere on the board').toBe(ids.length);

  // Cut removes the pasted copy and its element together.
  await page.keyboard.press('Control+x');
  after = await nexus.draft();
  expect(after.structures, 'cut removes the copy').toHaveLength(1);
  expect(after.elements, 'cut removes the copy element too — no orphan').toHaveLength(1);
  expect(after.structures[0].id, 'the original survives the cut').toBe(sourceId);
  expect(after.elements[0].parentId, 'the surviving element is still parented correctly').toBe(sourceId);

  // Paste again from the cut clipboard.
  await page.keyboard.press('Control+v');
  after = await nexus.draft();
  expect(after.structures, 'the cut selection can be pasted back').toHaveLength(2);
  expect(after.elements).toHaveLength(2);

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  const reloaded = await nexus.draft();
  expect(reloaded.structures, 'the pasted board passes validation on reload').toHaveLength(2);
  expect(reloaded.elements).toHaveLength(2);

  nexus.expectNoPageErrors();
});
