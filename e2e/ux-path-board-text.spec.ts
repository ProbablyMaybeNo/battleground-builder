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
  test(`status text is not cut off and clears the bottom nav at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 700 : 844 });
    await page.goto('/#board');
    const check = async (label: string) => {
      const result = await page.locator('.statusbar').evaluate(bar => {
        const nav = document.querySelector('.sim-bottom')!.getBoundingClientRect();
        const bad: string[] = [];
        for (const el of [bar, ...bar.querySelectorAll<HTMLElement>('*')]) {
          const r = el.getBoundingClientRect();
          if (!el.getClientRects().length || !r.width) continue;
          if (r.bottom > nav.top + 0.5) bad.push(`${el.className} bottom ${Math.round(r.bottom)} > nav top ${Math.round(nav.top)}`);
          if (el !== bar && (el.scrollWidth > el.clientWidth + 1 || r.right > innerWidth)) bad.push(`${el.className} clipped "${el.textContent}"`);
          // Text must sit inside the bar itself, so a fixed-height bar cannot spill onto the nav.
          if (el !== bar && el.textContent?.trim() && (r.bottom > bar.getBoundingClientRect().bottom + 0.5)) bad.push(`${el.className} spills out of the bar`);
        }
        return bad;
      });
      expect(result, label).toEqual([]);
    };
    await check('board');
    for (const name of ['Structures', 'Objects']) { await openSidePanel(page, name); await check(name); await page.keyboard.press('Escape'); }
    await openFieldGuide(page); await check('field guide');
  });
}

// W-05: raised text must not crowd neighbouring navigation. Each rail label stays inside its rail and keeps a gap from the primary nav.
for (const viewport of [{ width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 700 }]) {
  test(`rail labels keep clear of each other at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/#board');
    const geometry = await page.evaluate(() => {
      const box = (el: Element) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; };
      const rail = document.querySelector('.rail')!.getBoundingClientRect();
      const nav = [...document.querySelectorAll('.primary-nav button')].map(button => box(button));
      return { rail, labels: [...document.querySelectorAll('.rail button span')].map(box), nav, fonts: [...document.querySelectorAll('.rail button span')].map(el => parseFloat(getComputedStyle(el).fontSize)) };
    });
    for (const label of geometry.labels) {
      expect(label.left).toBeGreaterThanOrEqual(geometry.rail.left + 4);
      expect(label.right).toBeLessThanOrEqual(geometry.rail.right - 4);
    }
    expect(Math.min(...geometry.fonts)).toBeGreaterThanOrEqual(13);
    if (viewport.width >= 700) {
      // Side-by-side rails: at least 8px between the widest primary label and the widest rail label.
      const navRight = Math.max(...geometry.nav.map(n => n.right)), railLeft = Math.min(...geometry.labels.map(l => l.left));
      expect(railLeft - navRight).toBeGreaterThanOrEqual(8);
    }
  });
}

// W-05: orientation cube lettering renders at 13px or more (smallest axis) in the default isometric view.
for (const viewport of [{ width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 700 }]) {
  test(`orientation cube labels are 13px at ${viewport.width} and stay on their faces`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/#board');
    await page.waitForTimeout(800);
    const result = await page.evaluate(() => [...document.querySelectorAll<SVGTextElement>('.orientation-cube text')]
      .filter(t => (t.parentElement as unknown as HTMLElement).style.display !== 'none').map(t => {
        const m = t.getScreenCTM()!, size = parseFloat(t.style.fontSize) * Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
        const boxes = [...t.parentElement!.querySelectorAll('polygon')].map(p => p.getBoundingClientRect());
        const face = { width: Math.max(...boxes.map(b => b.right)) - Math.min(...boxes.map(b => b.left)), height: Math.max(...boxes.map(b => b.bottom)) - Math.min(...boxes.map(b => b.top)) }, text = t.getBoundingClientRect();
        return { word: t.textContent, size, fits: text.width <= face.width + 1 && text.height <= face.height + 1 };
      }));
    expect(result.length).toBeGreaterThan(0);
    for (const label of result) {
      expect(label.size, label.word ?? '').toBeGreaterThanOrEqual(12.9);
      expect(label.fits, `${label.word} stays on its face`).toBe(true);
    }
  });
}

// The wider rail must not push canvas controls under it or off the canvas.
for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 700 }]) {
  test(`canvas controls stay inside the canvas at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/#board');
    const railRight = (await page.locator('.rail').boundingBox())!.x + (await page.locator('.rail').boundingBox())!.width;
    for (const selector of ['.canvas-quick-tools', '.mode-strip', '.mode-hint']) {
      const box = (await page.locator(selector).first().boundingBox())!;
      expect(box.x, selector).toBeGreaterThanOrEqual(railRight - 0.5);
      expect(box.x + box.width, selector).toBeLessThanOrEqual(viewport.width + 0.5);
    }
  });
}
