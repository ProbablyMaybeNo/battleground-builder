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
  await expect(page.locator('.side-panel :is(.panel-content, .lib-body)')).toBeVisible();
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

/** The Library's own save button: "Save stat", "Save unit" and so on. */
export const librarySave = (page: Page) => page.getByRole('button', {name: /^Save (stat|faction|equipment|unit|team)$/});

/** Select a row in the current Library category, then open its inline editor. */
export async function libraryEdit(page: Page, name: string) {
  await page.getByRole('group', {name: / in this library$/}).getByRole('button', {name, exact: true}).click();
  await page.getByRole('button', {name: `Edit ${name}`, exact: true}).click();
}

/** Library uses a native category picker when the sidebar would squeeze the editor. */
export async function openLibraryCategory(page: Page, name: string) {
  const category = new RegExp(`^${name}\\b`);
  if ((page.viewportSize()?.width ?? 1440) < 1280) {
    const picker = page.getByRole('combobox', { name: 'Library category' });
    const value = await picker.getByRole('option', { name: category }).getAttribute('value');
    await picker.selectOption(value!);
  } else {
    await page.getByRole('navigation', { name: 'Library categories' }).getByRole('button', { name: category }).click();
  }
}

export async function libraryMenu(page: Page, item: string) {
  await page.getByRole('button', {name: 'Library ⋯', exact: true}).click();
  await page.getByRole('group', {name: 'Library menu'}).getByRole('button', {name: item, exact: true}).click();
}

/** Library → Game system. Pass a setup's content when the rules must offer that setup's stats. */
export async function openGameSystem(page: Page, content?: unknown) {
  await page.getByRole('tab', {name: 'Library', exact: true}).click();
  if (content) {
    await page.getByLabel('Import library file').setInputFiles({name: 'content.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(content))});
    await expect(page.getByText('Library file checked and imported.')).toBeVisible();
  }
  await openLibraryCategory(page, 'Game system');
}

const battleTab = (page: Page) => page.getByRole('tab', {name: 'Battle', exact: true});

/** Battle home → New battle, which opens the Teams step. */
export async function newBattle(page: Page) {
  await battleTab(page).click();
  await page.getByRole('button', {name: /^New battle/}).click();
}

/** A step in the open setup's step list. */
export const setupStep = (page: Page, name: 'Teams' | 'Deploy' | 'Rules' | 'Review & start') =>
  page.getByRole('navigation', {name: 'Setup steps'}).getByRole('button', {name: new RegExp(`^${name}`)});

/** Back to the open setup's Rules step, which reads the game system afresh. */
export async function returnToBattleRules(page: Page) {
  await battleTab(page).click();
  await setupStep(page, 'Rules').click();
}

/** Back to the open setup's Review & start step, where Start battle lives. */
export async function returnToBattleReview(page: Page) {
  await battleTab(page).click();
  await setupStep(page, 'Review & start').click();
}

export type LoadTab = 'demos' | 'saved' | 'files' | 'batches' | 'experiments';

/** Battle → Load or simulate, on one of its tabs. */
export async function openLoad(page: Page, tab: LoadTab) {
  await battleTab(page).click();
  await page.evaluate(value => { location.hash = `battle/load/${value}`; }, tab);
  await expect(page.locator(`#load-tab-${tab}`)).toHaveAttribute('aria-selected', 'true');
}

/** A battle or setup file input: the live battle's own file list has one, otherwise the Load page. */
export async function battleInput(page: Page, label: 'Import battle' | 'Import battle setup') {
  const input = page.getByLabel(label, {exact: true});
  if (!await input.count()) await openLoad(page, 'files');
  return input;
}

export async function loadSavedBattle(page: Page) {
  await openLoad(page, 'saved');
  await page.getByRole('button', {name: 'Load saved battle', exact: true}).click();
}

/** Leave an open setup for the board editor. The setup stays resumable. */
export async function leaveSetup(page: Page) {
  const exit = page.getByRole('button', {name: 'Back to board editor', exact: true});
  if (!await exit.isVisible()) await page.getByText('Setup files', {exact: true}).click();
  await exit.click();
}

export async function openRulesPacks(page: Page) {
  await openGameSystem(page);
  await page.getByText('Game systems', {exact: true}).click();
}

/** Raw JSON fields in the game system editors show only with Advanced on. */
export const turnAdvancedOn = (page: Page) => page.addInitScript(() => localStorage.setItem('bgb.ui.advanced.v1', 'true'));

/** Mechanics: the sticky footer's save button, the list rows and the two panes. */
export const mechanicSave = (page: Page) => page.getByRole('button', {name: /^Save mechanic( to account)?$/});
export const mechanicRow = (page: Page, name: string) => page.getByRole('group', {name: 'Mechanics in this browser'}).getByRole('button', {name, exact: true});
export const liveResult = (page: Page) => page.getByRole('region', {name: 'Live result'});
export const checkResult = (page: Page) => page.getByRole('region', {name: 'Check result'});
export const SAVED_MECHANIC = 'Mechanic saved in this browser only.';

export async function newMechanic(page: Page) {
  await page.getByRole('tab', {name: 'Mechanics', exact: true}).click();
  await page.getByRole('button', {name: 'New mechanic', exact: true}).click();
}

export async function saveMechanic(page: Page) {
  await mechanicSave(page).click();
  await expect(page.getByText(SAVED_MECHANIC, {exact: true})).toBeVisible();
}
