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

// W-07: under a coarse pointer, Board panel controls are at least 44px tall and hints use touch wording.
test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('Board panel controls are 44px tall and hints describe touch', async ({ page }) => {
    await page.goto('/#board');
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    for (const name of ['Board', 'Structures', 'Objects', 'Camera']) {
      await page.getByRole('button', { name: `Toggle ${name === 'Board' ? 'Canvas' : name} panel`, exact: true }).tap();
      const short = await page.locator('.side-panel').evaluate(panel => [...panel.querySelectorAll<HTMLElement>('button, select, summary, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file])')]
        .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && el.offsetParent)
        .flatMap(el => { const h = el.getBoundingClientRect().height; return h < 43.5 ? [`${el.tagName.toLowerCase()} ${Math.round(h)}px "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)}"`] : []; }));
      expect.soft(short, name).toEqual([]);
      await page.keyboard.press('Escape');
    }
    // The inspector is a Board panel too: select a structure and measure it.
    await page.evaluate(() => { document.querySelector<HTMLButtonElement>('[aria-label="Toggle Structures panel"]')!.click(); });
    await page.getByRole('button', { name: 'On board 8' }).tap();
    await page.locator('.entity-list > button').first().tap();
    await page.keyboard.press('Escape');
    await expect(page.locator('.inspector')).toBeVisible();
    const inspectorShort = await page.locator('.inspector').evaluate(panel => [...panel.querySelectorAll<HTMLElement>('button, select, summary, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file])')]
      .filter(el => el.getClientRects().length && el.offsetParent)
      .flatMap(el => { const h = el.getBoundingClientRect().height; return h < 43.5 ? [`${el.tagName.toLowerCase()} ${Math.round(h)}px "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)}"`] : []; }));
    expect(inspectorShort, 'inspector').toEqual([]);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/Shift adds|right-click|right-drag|Right-drag|Right drag/i);
    if (!await page.locator('.side-panel').isVisible()) await page.getByRole('button', { name: 'Toggle Structures panel', exact: true }).tap();
    await page.getByRole('button', { name: 'Structure types' }).tap();
    await expect(page.locator('.side-panel .hint').first()).toContainText('Place structure at coordinates');
    await page.keyboard.press('Escape');
    await expect(page.locator('.mode-hint')).toHaveText('Tap to select · Drag to move or box-select');
  });
});

// W-11: no cut-off labels.
test('account button label fits at 768', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/#board');
  for (const name of ['.guest-chip', '.help-button', '.account-button']) {
    const button = page.locator(`.shell-utilities ${name}`);
    const clipped = await button.evaluate(el => {
      const owner = el.getBoundingClientRect(), walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const out: string[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const range = document.createRange(); range.selectNodeContents(node);
        if (node.textContent?.trim() && [...range.getClientRects()].some(r => r.left < owner.left - 1 || r.right > owner.right + 1)) out.push(node.textContent);
        const span = node.parentElement!; if (span.scrollWidth > span.clientWidth) out.push(`truncated "${node.textContent}"`);
      }
      return out;
    });
    expect(clipped, name).toEqual([]);
  }
});

for (const width of [320, 390]) {
  test(`status text is not cut off at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/#board');
    const bad = await page.locator('.statusbar').evaluate(bar => [...bar.querySelectorAll<HTMLElement>('*')]
      .filter(el => el.getClientRects().length && el.getBoundingClientRect().width)
      .flatMap(el => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth ? [`${el.className} ${el.scrollWidth}/${el.clientWidth} "${el.textContent}"`] : []));
    expect(bad).toEqual([]);
  });
}
