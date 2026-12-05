import {expect,type Page} from '@playwright/test';

/**
 * Shared helpers for the shell: board drawers open from the rail, the other workspaces from the top-bar
 * tabs, the Field guide from the Help button, and data tools from Account → Data & backups.
 */

/** Everything that shows a `.side-panel`: the four board drawers, then the other three workspaces. */
export const SIDE_PANELS = ['Board', 'Structures', 'Objects', 'Camera', 'Mechanics', 'Library', 'Battle'] as const;
const WORKSPACE_TABS: readonly string[] = ['Mechanics', 'Library', 'Battle'];

/** The control that opens a panel: a workspace tab or a rail button. Rail buttons exist only in Board. */
export function panelToggle(page: Page, name: string) {
  return WORKSPACE_TABS.includes(name)
    ? page.getByRole('tab', {name, exact: true})
    : page.getByRole('button', {name: `Toggle ${name} panel`, exact: true});
}

export async function openSidePanel(page: Page, name: string) {
  await panelToggle(page, name).click();
  await expect(page.locator('.side-panel .panel-content')).toBeVisible();
}

export const GUIDE_DIALOG = '.help-drawer';

/** Open the Help drawer and return it. */
export async function openFieldGuide(page: Page) {
  await page.getByRole('button', {name: 'Help', exact: true}).click();
  const dialog = page.locator(GUIDE_DIALOG);
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function closeFieldGuide(page: Page) {
  await page.keyboard.press('Escape');
  await expect(page.locator(GUIDE_DIALOG)).toHaveCount(0);
}

export const DATA_PAGE = '.account-dialog .account-data';

/** Account → Data & backups. It is a modal dialog: close it before using the workspace again. */
export async function openData(page: Page) {
  await page.locator('.account-button').click();
  await page.getByRole('tab', {name: 'Data & backups', exact: true}).click();
  await expect(page.locator(DATA_PAGE)).toBeVisible();
}

export async function closeData(page: Page) {
  await page.getByRole('button', {name: 'Close account', exact: true}).click();
  await expect(page.locator(DATA_PAGE)).toBeHidden();
}

/** Show the Board drawer, leaving the Data dialog first. The rail button toggles, so only click it when closed. */
export async function showBoardPanel(page: Page) {
  if (await page.locator(DATA_PAGE).isVisible()) await closeData(page);
  const toggle = page.getByRole('button', {name: 'Toggle Board panel', exact: true});
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
}
