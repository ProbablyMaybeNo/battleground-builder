import {expect,type Page} from '@playwright/test';

/**
 * Shared helpers for the workspace panels.
 *
 * The Field Guide used to be a side panel and became a modal dialog in
 * `621a0ce`. Several suites still walked it as though it were a panel and
 * asserted `.side-panel .panel-content`, which a dialog is not, and then tried
 * to click the rail while a modal backdrop covered it.
 *
 * The modal is the intended design, so these helpers separate the two: the rail
 * panels are walked as panels, and the Guide is opened, asserted and dismissed
 * as the dialog it is.
 */

/** Panels that render inside the side rail. The Field Guide is deliberately not one. */
export const SIDE_PANELS = ['Board', 'Structures', 'Objects', 'Camera', 'Mechanics', 'Library', 'Battle'] as const;

export const GUIDE_DIALOG = '.field-guide-dialog';
export const GUIDE_BACKDROP = '.field-guide-modal';

export async function openSidePanel(page: Page, name: string) {
  await page.getByRole('button', {name: `Toggle ${name} panel`, exact: true}).click();
  await expect(page.locator('.side-panel .panel-content')).toBeVisible();
}

/** Open the Guide and return its dialog. */
export async function openFieldGuide(page: Page) {
  await page.getByRole('button', {name: 'Toggle Field guide', exact: true}).click();
  const dialog = page.locator(GUIDE_DIALOG);
  await expect(dialog).toBeVisible();
  return dialog;
}

/**
 * Dismiss the Guide. Necessary before touching the rail again: the backdrop
 * covers the viewport, which is what a modal is supposed to do.
 */
export async function closeFieldGuide(page: Page) {
  await page.keyboard.press('Escape');
  await expect(page.locator(GUIDE_DIALOG)).toHaveCount(0);
}
