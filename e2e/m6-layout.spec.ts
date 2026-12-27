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
      const copy = node.cloneNode(true) as HTMLElement;
      copy.querySelector('.sim-tag')?.remove();
      return { label: copy.textContent?.trim() ?? '', splits };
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
    await page.getByRole('button', { name: 'Toggle Canvas panel', exact: true }).click();
    await inspectCopyAndWrapping(page, width);
    await page.keyboard.press('Control+2');
    await expect(page.getByRole('heading', { name: 'Simulation setup' })).toBeVisible();
    await inspectCopyAndWrapping(page, width);
    await page.getByRole('button', { name: /^Rulesets/ }).click();
    await expect(page.getByRole('dialog', { name: 'My Rulesets' })).toBeVisible();
    await inspectCopyAndWrapping(page, width);
  });
}
