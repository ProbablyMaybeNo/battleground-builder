import { expect, test, type Locator } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

async function checkLabels(preview: Locator, state: string) {
  const errors = await preview.evaluate(async board => {
    // Wait for the dock resize or animated camera turn to settle.
    const tokens = [...board.querySelectorAll('.sim-position b')];
    let previous = '', stable = 0;
    while (stable < 3) {
      await new Promise(requestAnimationFrame);
      const positions = JSON.stringify(tokens.map(token => token.getBoundingClientRect()));
      stable = positions === previous ? stable + 1 : 0;
      previous = positions;
    }
    const bounds = board.getBoundingClientRect();
    const labels = [...board.querySelectorAll('.sim-position span')];
    const errors: string[] = [];
    for (const label of labels) {
      const rect = label.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right || rect.top < bounds.top || rect.bottom > bounds.bottom) {
        errors.push(label.textContent + ' outside preview');
      }
      for (const other of [...tokens, ...labels]) {
        if (other === label) continue;
        const box = other.getBoundingClientRect();
        if (rect.left < box.right && rect.right > box.left && rect.top < box.bottom && rect.bottom > box.top) {
          errors.push(label.textContent + ' overlaps ' + (other.getAttribute('aria-label') ?? other.textContent));
        }
      }
    }
    return errors;
  });
  expect.soft(errors, state).toEqual([]);
}

for (const edge of ['north', 'south']) {
  test('spawn labels stay clear of units deploying ' + edge, async ({ page }) => {
    await page.goto('/#simulate');
    const button = (name: RegExp) => page.getByRole('button', { name });
    await button(/^Full Skirmish$/).click();
    const preview = page.getByTestId('board-preview');
    const dialog = page.getByRole('dialog');
    const spawn = dialog.getByLabel('Spawn Edge');
    await button(/^Team A/).click();
    await button(/^Balanced Patrol/).click();
    await spawn.selectOption(edge);
    for (const opponent of ['auto', 'east', 'west']) {
      await button(/^Team B/).click();
      await spawn.selectOption(opponent);
      for (const count of [5, 8]) {
        await button(/^Team A/).click();
        await dialog.getByLabel('Rifleman', { exact: true }).fill(String(count - 1));
        await expect(preview.locator('.sim-position[data-team=A] b')).toHaveCount(count);
        await expect(preview.locator('.sim-position[data-team=B] b')).toHaveCount(3);
        for (const docked of [true, false]) {
          if (!docked) await page.keyboard.press('Escape');
          await expect(dialog).toHaveCount(docked ? 1 : 0);
          for (const team of ['A', 'B']) await expect(preview.getByText('SPAWN ' + team)).toBeVisible();
          const state = edge + '/' + opponent + ' ' + count + ' units, docked=' + docked;
          await checkLabels(preview, state);
          if (opponent === 'auto' && count === 8) {
            for (let turn = 1; turn <= 7; turn++) {
              await button(/^Rotate right$/).click();
              await checkLabels(preview, state + ' rotation ' + turn * 45);
            }
            await button(/^Reset camera view$/).click();
          }
        }
      }
    }
  });
}
