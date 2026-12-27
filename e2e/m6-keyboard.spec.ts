import { expect, test, type Locator, type Page } from '@playwright/test';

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
  await activate(page, button(page, 'Toggle Canvas panel'));
  await type(page, page.getByRole('textbox', { name: 'Board name', exact: true }), 'Keyboard board');
  await page.keyboard.press('Tab');
  await expect(page.locator('.project-title')).toHaveText('Keyboard board');
  await page.keyboard.press('b');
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

test('keyboard shortcuts and browser history keep the selected workspace focused', async ({page}) => {
  await page.goto('/#board');
  const focused = async (name: string) => {
    const tab = page.getByRole('tab',{name,exact:true});
    await expect(tab).toHaveAttribute('aria-selected','true');
    await expect(tab).toBeFocused();
  };
  await page.keyboard.press('Control+2');
  await focused('Simulations');
  await page.keyboard.press('Control+1');
  await focused('Board');
  await page.goBack();
  await focused('Simulations');
  await page.keyboard.press('Control+1');
  await focused('Board');
  await page.keyboard.press('Control+2');
  await focused('Simulations');
  await page.goBack();
  await focused('Board');
  await page.goForward();
  await focused('Simulations');
});

test('keyboard users can reach camera snaps for faces, edges and corners', async ({page}) => {
  await page.goto('/#board');
  const picker=page.getByRole('combobox',{name:'Snap camera view'});
  await tabTo(page,picker);
  await expect(picker.getByRole('option')).toHaveCount(27);
  await picker.selectOption('Top');
  await expect(page.getByLabel('Board readouts')).toContainText('CAMERA TOP');
});
