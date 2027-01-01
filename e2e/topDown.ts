import { expect, type Page } from '@playwright/test';

// Return a board-inches to mouse-pixels transform for this orthographic view.
// Recompute after a camera reset, reload or resize.
export async function topDown(page: Page) {
  await page.getByRole('button', { name: 'Toggle Camera panel', exact: true }).click();
  await page.getByRole('button', { name: 'Top down', exact: true }).click();
  await page.getByRole('button', { name: 'Close Camera', exact: true }).click();
  await expect(page.getByLabel('Board readouts')).toContainText('CAMERA TOP');
  const { left, top, scale } = await page.locator('canvas').evaluate(async canvas => {
    const { _roots } = await import('/node_modules/.vite/deps/@react-three_fiber.js');
    const { camera } = _roots.get(canvas).store.getState();
    const rect = canvas.getBoundingClientRect();
    const origin = camera.position.clone().set(0, 0, 0).project(camera);
    const unit = camera.position.clone().set(1, 0, 0).project(camera);
    return {
      left: rect.left + (1 + origin.x) * rect.width / 2,
      top: rect.top + (1 - origin.y) * rect.height / 2,
      scale: (unit.x - origin.x) * rect.width / 2,
    };
  });
  return (x: number, y: number): [number, number] =>
    [Math.round(left + x * scale), Math.round(top + y * scale)];
}
