import { expect, test, type Page } from '@playwright/test';
import { openFieldGuide, openSidePanel } from './panels';

// W-05: all Board Builder text is at least 13px (HUD, status strip, panels, readouts).
async function small(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('body *')].flatMap(el => {
    if (el.closest('canvas, svg, script, style')) return [];
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim());
    const style = getComputedStyle(el), box = el.getBoundingClientRect();
    if (!own || style.visibility === 'hidden' || style.display === 'none' || !box.width || !box.height) return [];
    const size = parseFloat(style.fontSize);
    return size < 13 ? [`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} ${size}px "${el.textContent!.trim().slice(0, 24)}"`] : [];
  }));
}

for (const viewport of [{ width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 700 }]) {
  test(`Board text is at least 13px at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/#board');
    await expect(page.locator('.board-canvas, canvas').first()).toBeVisible();
    expect.soft(await small(page), 'board').toEqual([]);
    for (const name of ['Board', 'Structures', 'Objects', 'Camera']) {
      await openSidePanel(page, name);
      expect.soft(await small(page), name).toEqual([]);
      await page.keyboard.press('Escape');
    }
    await openFieldGuide(page);
    expect.soft(await small(page), 'Field Guide').toEqual([]);
    await page.keyboard.press('Escape');
    for (const mode of ['Build', 'Place']) {
      await page.getByRole('button', { name: new RegExp(`^${mode}`) }).first().click().catch(() => undefined);
      expect.soft(await small(page), mode).toEqual([]);
    }
  });
}
