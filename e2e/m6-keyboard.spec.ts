import { expect, test, type Locator, type Page } from '@playwright/test';
import { emptyBoard } from '../src/domain/model';
import { createDefaultLibrary } from '../src/simulation/content';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let i = 0; i < 150; i++) {
    if (await target.evaluate(node => node === document.activeElement)) {
      const visible = await target.evaluate(node => {
        const rect = node.getBoundingClientRect();
        const x = Math.max(0, rect.left) + Math.min(rect.width, innerWidth - Math.max(0, rect.left)) / 2;
        const y = Math.max(0, rect.top) + Math.min(rect.height, innerHeight - Math.max(0, rect.top)) / 2;
        const top = document.elementFromPoint(x, y);
        return top === node || node.contains(top);
      });
      expect(visible, `${target} must remain visible above the chrome`).toBe(true);
      return;
    }
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

async function activate(page: Page, target: Locator) {
  await tabTo(page, target);
  await page.keyboard.press('Enter');
}

async function type(page: Page, target: Locator, text: string) {
  await tabTo(page, target);
  await page.keyboard.press('Control+a');
  await page.keyboard.type(text);
}

test('keyboard reaches Board tools, edits a board, saves and opens Help', async ({ page }) => {
  await page.goto('/#board');
  await page.keyboard.press('b');
  await expect(page.locator('.status-mode')).toHaveText('INSERT');
  await page.keyboard.press('Escape');
  await expect(page.locator('.status-mode')).toHaveText('NORMAL');
  await activate(page, button(page, 'Toggle Board panel'));
  await type(page, page.getByRole('textbox', { name: 'Board name', exact: true }), 'Keyboard board');
  await page.keyboard.press('Tab');
  await expect(page.locator('.project-title')).toHaveText('Keyboard board');
  await activate(page, page.getByTitle('Build (B)', {exact:true}));
  await activate(page, button(page, 'Place structure at coordinates'));
  for (const [label, value] of [['Board X', '1'], ['Board Y', '1'], ['Width', '2'], ['Depth', '2']]) {
    await type(page, page.getByRole('spinbutton', { name: label, exact: true }), value);
  }
  await activate(page, button(page, 'Place on board'));
  await expect(page.locator('.status-notice')).toContainText(/placed/i);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+s');
  await activate(page, button(page, 'Help'));
  await expect(page.getByRole('dialog', { name: 'Build your first board' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Help')).toBeFocused();
});

test('keyboard creates and saves all five Library item types', async ({ page }) => {
  await page.goto('/#library');
  for (const { kind, category, label, name } of [
    { kind: 'stat', category: 'Stats', label: 'Stat name', name: 'Health' },
    { kind: 'faction', category: 'Factions', label: 'Faction name', name: 'Wardens' },
    { kind: 'equipment', category: 'Equipment', label: 'Item name', name: 'Pack' },
    { kind: 'unit', category: 'Units', label: 'Profile name', name: 'Scout' },
    { kind: 'team', category: 'Teams', label: 'Team name', name: 'Alpha' },
  ]) {
    const categories = page.getByRole('navigation', { name: 'Library categories' });
    await activate(page, categories.getByRole('button', { name: new RegExp(`^${category}\\b`) }));
    await activate(page, button(page, `New ${kind}`));
    await type(page, page.getByRole('textbox', { name: label, exact: true }), name);
    if (kind === 'team') await activate(page, button(page, /^Add unit profile/));
    await activate(page, button(page, `Save ${kind}`));
    await expect(button(page, `Edit ${name}`)).toBeVisible();
  }
});

test('keyboard tests Mechanics, keeps editing and saves', async ({ page }) => {
  await page.goto('/#mechanics');
  await activate(page, button(page, 'New mechanic'));
  await type(page, page.getByRole('textbox', { name: 'Mechanic name' }), 'Keyboard check');
  await activate(page, button(page, 'Try one roll'));
  await expect(page.getByRole('region', { name: 'Check result' })).toBeVisible();
  await tabTo(page, page.getByRole('textbox', { name: 'Mechanic name' }));
  await page.keyboard.press('Escape');
  const dialog = page.getByRole('dialog', { name: 'Save changes to Keyboard check?' });
  await expect(dialog).toBeVisible();
  await activate(page, dialog.getByRole('button', { name: 'Keep editing', exact: true }));
  await expect(dialog).toBeHidden();
  await activate(page, button(page, 'Save mechanic'));
  await expect(button(page, 'Keyboard check')).toBeVisible();
});

test('keyboard can place units, review a setup and play a turn under reduced motion', async ({ page }) => {
  const library = {
    ...createDefaultLibrary(),
    stats: [{ id: 'health', name: 'Health', min: 0, max: 10 }],
    profiles: [{ id: 'scout', name: 'Scout', stats: { health: 3 }, baseDiameter: 1, silhouette: 1.4, color: '#68e8ee' }],
    teams: ['Alpha', 'Bravo'].map(name => ({ id: name.toLowerCase(), name, units: [{ profileId: 'scout', quantity: 1 }] })),
  };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(board => sessionStorage.setItem('nexus.board.draft.v1', JSON.stringify(board)), emptyBoard(18, 18));
  await page.goto('/#board');
  await page.evaluate(async content => {
    const { saveContent } = await import('/src/simulation/contentStorage.ts');
    await saveContent(content);
  }, library);
  await page.keyboard.press('Control+4');
  await activate(page, button(page, /^New battle/));
  await expect(button(page, 'Next: Deploy')).toBeEnabled();
  await activate(page, button(page, 'Next: Deploy'));
  const roster = page.getByRole('group', { name: 'Alpha roster' });
  await activate(page, roster.getByRole('button', { name: /^Scout/ }));
  await activate(page, button(page, 'Enter coordinates'));
  for (const x of ['6.5', '10.5']) {
    await type(page, page.getByRole('spinbutton', { name: 'Board X', exact: true }), x);
    await type(page, page.getByRole('spinbutton', { name: 'Board Y', exact: true }), '7.5');
    await activate(page, button(page, 'Place unit'));
  }
  await expect(page.locator('.unit-chip[data-placed]')).toHaveCount(2);
  await activate(page, button(page, 'Next: Rules'));
  await activate(page, button(page, 'Next: Review'));
  await expect(button(page, 'Start battle')).toBeEnabled();
  await activate(page, button(page, 'Start battle'));
  const team = page.getByTestId('unit-card-team');
  await expect(team).toHaveText(/^(Alpha|Bravo)$/);
  const next = await team.textContent() === 'Alpha' ? 'Bravo' : 'Alpha';
  await activate(page, button(page, 'End turn'));
  await expect(team).toHaveText(next);
  await expect(page.getByTestId('active-team')).not.toHaveClass(/flash/);
  await expect(page.getByTestId('active-team')).toHaveCSS('animation-name', 'none');
});

test('960–1279 Library categories and the HUD side rail work by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1050, height: 800 });
  await page.goto('/#library');
  const dropdown = page.getByRole('combobox', { name: 'Library category' });
  await tabTo(page, dropdown);
  await page.keyboard.press('ArrowDown');
  await expect(dropdown).toHaveValue('factions');
  await expect(button(page, 'New faction')).toBeVisible();
  await page.keyboard.press('Control+4');
  await activate(page, button(page, /^Load or simulate/));
  await activate(page, button(page, 'Run demo battle'));
  const rail = page.getByRole('tablist', { name: 'Battle side tabs' });
  await expect(rail).toHaveAttribute('aria-orientation', 'vertical');
  await expect(button(page, 'Expand battle side panel')).toHaveAttribute('aria-expanded', 'false');
  const log = rail.getByRole('tab', { name: 'Log', exact: true });
  await tabTo(page, log);
  await page.keyboard.press('ArrowDown');
  const units = rail.getByRole('tab', { name: 'Units', exact: true });
  await expect(units).toBeFocused();
  await expect(page.getByLabel('Destination X', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Expand battle side panel')).toHaveAttribute('aria-expanded', 'false');
  await expect(units).toBeFocused();
});

test('keyboard shortcuts and browser history keep the selected workspace focused', async ({page}) => {
  await page.goto('/#board');
  const focused = async (name: string) => {
    const tab = page.getByRole('tab',{name,exact:true});
    await expect(tab).toHaveAttribute('aria-selected','true');
    await expect(tab).toBeFocused();
  };
  await page.keyboard.press('Control+2');
  await focused('Library');
  await page.keyboard.press('Control+4');
  await focused('Battle');
  await page.goBack();
  await focused('Library');
  await page.keyboard.press('Control+4');
  await focused('Battle');
  await page.keyboard.press('Control+2');
  await focused('Library');
  await page.goBack();
  await focused('Battle');
  await page.goForward();
  await focused('Library');
});

test('keyboard users can reach camera snaps for faces, edges and corners', async ({page}) => {
  await page.goto('/#board');
  const picker=page.getByRole('combobox',{name:'Snap camera view'});
  await tabTo(page,picker);
  await expect(picker.getByRole('option')).toHaveCount(27);
  await picker.selectOption('Top');
  await expect(page.getByLabel('Board readouts')).toContainText('CAMERA TOP');
});
