import { expect, test, type Page } from '@playwright/test';

const banned = /\b(session|phase 2|json|authored|executable|template)\b/i;

async function inspectCopyAndWrapping(page: Page, width: number) {
  const controls = await page.locator('.app :is(button, [role="tab"], summary, label)').evaluateAll(nodes => nodes
    .filter(node => node.checkVisibility() && !node.closest('[aria-hidden="true"], [hidden], [inert]'))
    .map(node => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const splits: string[] = [];
      const range = document.createRange();
      for (let current = walker.nextNode(); current; current = walker.nextNode()) {
        const value = current.nodeValue ?? '';
        const parent = current.parentElement;
        if (!parent || parseFloat(getComputedStyle(parent).fontSize) === 0) continue;
        let previousLine = 0;
        for (const word of value.matchAll(/[^\s-]{5,}/g)) {
          for (let i = 0; i < word[0].length; i++) {
            range.setStart(current, word.index + i);
            range.setEnd(current, word.index + i + 1);
            const { top } = range.getBoundingClientRect();
            if (i && Math.abs(top - previousLine) > 2) { splits.push(word[0]); break; }
            previousLine = top;
          }
        }
      }
      return { label: ((node as HTMLElement).innerText ?? '').trim(), splits };
    }));
  expect(controls.filter(({ label }) => banned.test(label)), `default controls at ${width}px`).toEqual([]);
  expect(controls.filter(({ splits }) => splits.length), `word breaks at ${width}px`).toEqual([]);
  const overflow = await page.locator('.app').evaluate(node => node.scrollWidth - node.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

for (const width of [760, 960, 1279]) {
  test(`default workspace copy and control wrapping at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/#board');
    await page.getByRole('button', { name: 'Toggle Board panel', exact: true }).click();
    await inspectCopyAndWrapping(page, width);
    await page.keyboard.press('Control+2');
    await expect(page.getByRole('combobox', { name: 'Library category' })).toBeVisible();
    await page.getByRole('button', { name: 'New stat', exact: true }).click();
    await inspectCopyAndWrapping(page, width);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.keyboard.press('Control+3');
    await page.getByRole('button', { name: 'New mechanic', exact: true }).click();
    await inspectCopyAndWrapping(page, width);
    await page.keyboard.press('Control+4');
    await page.getByRole('button', { name: 'Discard', exact: true }).click();
    await page.getByRole('button', { name: /^New battle/ }).click();
    await inspectCopyAndWrapping(page, width);
    await page.getByRole('button', { name: 'Battle home', exact: true }).click();
    await page.getByRole('button', { name: /^Load or simulate/ }).click();
    await page.getByRole('button', { name: 'Run demo battle', exact: true }).click();
    await expect(page.getByRole('button', { name: 'End turn', exact: true })).toBeInViewport();
    await inspectCopyAndWrapping(page, width);
  });
}
