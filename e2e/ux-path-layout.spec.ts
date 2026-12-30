import { expect, test, type Page } from '@playwright/test';
import { openFieldGuide, openSidePanel } from './panels';

// W-01: pinned Run bar and bottom nav never cover setup or sheet content.
const sizes = [{ width: 320, height: 700 }, { width: 390, height: 844 }, { width: 768, height: 1024 }];

// Every focusable control, once focused, must sit fully inside its scroll area with
// breathing room, so the pinned Run bar and bottom nav can never hide it.
async function expectFocusClear(page: Page, scope: string) {
  const selector = `${scope} :is(button,input,select,summary):visible`;
  const count = await page.locator(selector).count();
  for (let i = 0; i < count; i++) {
    const el = page.locator(selector).nth(i);
    await el.focus();
    const result = await el.evaluate(e => {
      let node: HTMLElement | null = e.parentElement;
      while (node && !(node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY))) node = node.parentElement;
      const rect = e.getBoundingClientRect();
      const sheet = e.closest('.sk-drawer');
      const bounds = (sheet ?? node)?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight };
      const bars = ['.sim-run', '.sim-bottom'].flatMap(s => {
        const bar = document.querySelector(s)?.getBoundingClientRect();
        return bar && bar.top > innerHeight / 2 && bar.top < innerHeight ? [bar.top] : [];
      });
      const limit = Math.min(bounds.bottom, ...bars.filter(top => top >= bounds.top && !sheet));
      return { label: e.getAttribute('aria-label') || e.textContent || e.tagName, bottom: rect.bottom, limit, scrolled: !!node };
    });
    expect(result.bottom, `${result.label} sits flush against or under a pinned bar`).toBeLessThanOrEqual(result.limit - 8);
  }
}

for (const viewport of sizes) {
  test.describe(`W-01 ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('Mechanic Test setup content clears the pinned bars', async ({ page }) => {
      await page.goto('/#simulate');
      await expect(page.getByRole('heading', { name: 'Simulation setup' })).toBeVisible();
      await page.getByRole('button', { name: '+ Add Next Step' }).click();
      await page.getByRole('button', { name: '+ Add Next Step' }).click().catch(() => undefined);
      await expectFocusClear(page, '.sim-setup-content');
      const scroller = page.locator('.sim-setup-content');
      await scroller.evaluate(el => { el.scrollTop = el.scrollHeight; });
      const limit = await scroller.evaluate(el => el.getBoundingClientRect().bottom);
      const last = await scroller.evaluate(el => {
        const items = [...el.querySelectorAll('button,summary,li,p,h2')].filter(n => (n as HTMLElement).offsetParent);
        return items[items.length - 1].getBoundingClientRect().bottom;
      });
      expect(last).toBeLessThanOrEqual(limit - 8);
    });

    test('Full Skirmish roster sheet shows Spawn Edge and the last row', async ({ page }) => {
      await page.goto('/#simulate');
      await page.getByRole('button', { name: 'Full Skirmish', exact: true }).click();
      await page.getByRole('button', { name: /^Team B/ }).click();
      const sheet = page.getByRole('dialog', { name: 'Team B · Set Up Roster' });
      await expect(sheet).toBeVisible();
      await sheet.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
      await expectFocusClear(page, '.sk-drawer');
      await page.keyboard.press('Escape');
      await expectFocusClear(page, '.sim-setup-content');
      const scroller = page.locator('.sim-setup-content');
      await scroller.evaluate(el => { el.scrollTop = el.scrollHeight; });
      const gap = await page.evaluate(() => {
        const end = document.querySelector('.sim-setup-content')!;
        const rows = [...end.querySelectorAll('.sim-rail :is(button,summary,input,select,li)')].filter(n => (n as HTMLElement).offsetParent);
        return end.getBoundingClientRect().bottom - rows[rows.length - 1].getBoundingClientRect().bottom;
      });
      expect(gap).toBeGreaterThanOrEqual(8);
    });
  });
}

// W-02: Board info steps aside while a panel or the Field Guide is open (under 1024px).
for (const viewport of [{ width: 320, height: 700 }, { width: 390, height: 844 }, { width: 768, height: 1024 }]) {
  test(`W-02 Board info hides behind panels at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/#board');
    const info = page.locator('.board-information summary');
    await expect(info).toBeVisible();
    await openSidePanel(page, 'Structures');
    await expect(info).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(info).toBeVisible();
    await openFieldGuide(page);
    await expect(info).toBeHidden();
    // Closing the guide brings the button back and focus is never left on the hidden control.
    await page.keyboard.press('Escape');
    await expect(info).toBeVisible();
    await info.focus();
    await page.keyboard.press('Enter');
    await openSidePanel(page, 'Objects');
    await expect(info).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.closest('.board-information'))).toBeNull();
  });
}
