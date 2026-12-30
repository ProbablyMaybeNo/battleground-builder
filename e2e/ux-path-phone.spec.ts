import { expect, test, type Page } from '@playwright/test';
import { openFieldGuide } from './panels';

// PR #78 design review: phone Board view (≤480px). Touch emulation on so the touch hints show.
const phones = [{ width: 320, height: 700 }, { width: 390, height: 844 }];
const FRESH = { cookies: [], origins: [] };

for (const viewport of phones) {
  test.describe(`phone Board ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });

    test('no control covers the board in its default view', async ({ page }) => {
      await page.goto('/#board');
      await expect(page.locator('canvas').first()).toBeVisible();
      await page.waitForTimeout(1200); // let the default camera settle
      const controls = '.board-information, .orientation-cube, .mode-strip, .canvas-quick-tools';
      // Screenshot the scene with every control hidden, then count lit board pixels under each control's box.
      await page.addStyleTag({ content: `${controls}{visibility:hidden!important}` });
      const shot = (await page.screenshot()).toString('base64');
      const result = await page.evaluate(async ([b64, selector]) => {
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const cv = document.createElement('canvas'); cv.width = bitmap.width; cv.height = bitmap.height;
        const ctx = cv.getContext('2d')!; ctx.drawImage(bitmap, 0, 0);
        const scale = bitmap.width / innerWidth;
        const area = document.querySelector('canvas')!.getBoundingClientRect();
        const boardPixels = (r: DOMRect) => {
          const x0 = Math.max(Math.floor(r.left * scale), Math.floor(area.left * scale)), x1 = Math.min(Math.ceil(r.right * scale), Math.floor(area.right * scale));
          const y0 = Math.max(Math.floor(r.top * scale), Math.floor(area.top * scale)), y1 = Math.min(Math.ceil(r.bottom * scale), Math.floor(area.bottom * scale));
          if (x1 <= x0 || y1 <= y0) return 0;
          const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
          let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) > 56) n++;
          return n;
        };
        const total = boardPixels(area);
        return {
          total,
          covered: [...document.querySelectorAll<HTMLElement>(selector)].map(el => ({ name: String(el.className).split(' ')[0], box: el.getBoundingClientRect(), lit: boardPixels(el.getBoundingClientRect()) })),
        };
      }, [shot, controls] as const);
      expect(result.total, 'the board is drawn').toBeGreaterThan(2000);
      expect(result.covered.length).toBe(4);
      for (const c of result.covered) expect(c.lit, `${c.name} covers ${c.lit} lit board pixels`).toBeLessThanOrEqual(10);
    });

    test('Home sits beside the orientation cube and controls stay on screen', async ({ page }) => {
      await page.goto('/#board');
      const cube = (await page.locator('.orientation-cube svg').boundingBox())!, home = (await page.getByRole('button', { name: 'Home isometric view' }).boundingBox())!;
      expect(home.x, 'Home is to the right of the cube').toBeGreaterThanOrEqual(cube.x + cube.width - 1);
      expect(Math.abs((home.y + home.height / 2) - (cube.y + cube.height / 2)), 'Home is level with the cube').toBeLessThanOrEqual(cube.height / 2);
      const rail = (await page.locator('.rail').boundingBox())!;
      for (const sel of ['.orientation-cube', '.mode-strip', '.canvas-quick-tools', '.board-information']) {
        const b = (await page.locator(sel).boundingBox())!;
        expect(b.x, `${sel} starts right of the rail`).toBeGreaterThanOrEqual(rail.x + rail.width - 1);
        expect(b.x + b.width, `${sel} ends inside the screen`).toBeLessThanOrEqual(viewport.width);
      }
    });

    test('rail keeps icons with 13px sentence-case Inter labels in a ~76px rail', async ({ page }) => {
      await page.goto('/#board');
      const rail = (await page.locator('.rail').boundingBox())!;
      expect(rail.width).toBeGreaterThanOrEqual(74); expect(rail.width).toBeLessThanOrEqual(78);
      for (const name of ['Canvas', 'Structures', 'Objects', 'Camera']) {
        const button = page.getByRole('button', { name: `Toggle ${name} panel`, exact: true });
        await expect(button.locator('svg')).toBeVisible();
        const label = button.locator('span');
        expect(await label.textContent()).toBe(name);
        const style = await label.evaluate(e => { const s = getComputedStyle(e); return { family: s.fontFamily, size: parseFloat(s.fontSize), weight: s.fontWeight, transform: s.textTransform }; });
        expect(style.family).toMatch(/^"?Inter/); expect(style.weight).toBe('600'); expect(style.size).toBeGreaterThanOrEqual(13); expect(style.transform).toBe('none');
        const box = (await label.boundingBox())!, own = (await button.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(rail.x); expect(box.x + box.width).toBeLessThanOrEqual(rail.x + rail.width);
        expect(own.height, `${name} touch target`).toBeGreaterThanOrEqual(44); expect(own.width, `${name} touch target`).toBeGreaterThanOrEqual(44);
      }
    });

    test('Backup, Help and Account share one row; Backup shows its word and keeps its full name', async ({ page }) => {
      await page.goto('/#board');
      const backup = page.getByRole('button', { name: /^Guest · Backup/ });
      await expect(backup).toHaveAttribute('aria-label', 'Guest · Backup: download a full backup');
      await expect(backup).toContainText('Backup');
      const text = (await backup.locator('.guest-chip-text').evaluate(e => { const s = getComputedStyle(e); return { size: parseFloat(s.fontSize), weight: s.fontWeight, visible: (e as HTMLElement).innerText }; }));
      expect(text.visible.trim()).toBe('Backup'); expect(text.size).toBeGreaterThanOrEqual(13);
      const gap = await backup.evaluate(e => { const icon = e.querySelector('svg')!.getBoundingClientRect(), label = e.querySelector('.guest-chip-text')!.getBoundingClientRect(), box = e.getBoundingClientRect(); return { gap: label.left - icon.right, left: icon.left - box.left, right: box.right - label.right }; });
      expect(gap.gap).toBeCloseTo(6, 0); expect(gap.left).toBeGreaterThanOrEqual(8); expect(gap.right).toBeGreaterThanOrEqual(8);
      const boxes = [];
      for (const b of [backup, page.getByRole('button', { name: 'Help', exact: true }), page.locator('.topbar .account-button')]) {
        const box = (await b.boundingBox())!; boxes.push(box);
        expect(box.height).toBeGreaterThanOrEqual(44); expect(box.width).toBeGreaterThanOrEqual(44);
      }
      const [a, h, c] = boxes;
      expect(Math.abs(a.y - h.y)).toBeLessThanOrEqual(2); expect(Math.abs(h.y - c.y)).toBeLessThanOrEqual(2);
      expect(c.x + c.width).toBeLessThanOrEqual(viewport.width);
      const header = (await page.locator('.topbar').boundingBox())!;
      expect(header.height, 'header is two rows: title row and tools row').toBeLessThanOrEqual(108);
    });

    test('status bar is one line when idle, grows for a message and stays clear of the bottom nav', async ({ page }) => {
      await page.goto('/#board');
      const status = page.locator('.statusbar'), nav = page.locator('.sim-bottom');
      await expect(status.locator('.status-notice')).toBeHidden();
      expect((await status.boundingBox())!.height, 'idle status is one line').toBeLessThanOrEqual(32);
      await page.getByRole('button', { name: 'Save board', exact: true }).click();
      await expect(status.locator('.status-notice')).toBeVisible();
      await expectStatusClear(page);
    });

    test('status text clears the bottom nav with the Field Guide open', async ({ page }) => {
      await page.goto('/#board');
      await openFieldGuide(page);
      await expectStatusClear(page);
      // The state that showed the bug: a message arriving while the guide is open.
      await page.evaluate(() => (window as unknown as { __notify?: (s: string) => void }).__notify?.('x'));
      await page.getByRole('button', { name: 'Save board', exact: true }).click({ force: true }).catch(() => undefined);
      await expectStatusClear(page);
    });
  });
}

async function expectStatusClear(page: Page) {
  const r = await page.evaluate(() => {
    const nav = document.querySelector('.sim-bottom')!.getBoundingClientRect(), bar = document.querySelector('.statusbar')!.getBoundingClientRect();
    const kids = [...document.querySelectorAll<HTMLElement>('.statusbar, .statusbar *')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect());
    return { navTop: nav.top, barBottom: bar.bottom, kidsBottom: Math.max(...kids.map(k => k.bottom)), kidsRight: Math.max(...kids.map(k => k.right)), width: innerWidth, spill: [...document.querySelectorAll<HTMLElement>('.statusbar *')].filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').length };
  });
  expect(r.barBottom, 'status bar ends above the bottom nav').toBeLessThanOrEqual(r.navTop + 0.5);
  expect(r.kidsBottom, 'status text ends above the bottom nav').toBeLessThanOrEqual(r.navTop + 0.5);
  expect(r.kidsRight).toBeLessThanOrEqual(r.width);
  expect(r.spill, 'no clipped status text').toBe(0);
}

for (const viewport of phones) {
  test.describe(`Welcome ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true, storageState: FRESH });
    test('heading is in view on open with the first button focused', async ({ page }) => {
      await page.goto('/');
      const heading = page.getByRole('heading', { name: 'Welcome to Battleground Builder' });
      await expect(heading).toBeVisible();
      await expect(page.getByRole('button', { name: 'Build a board', exact: true })).toBeFocused();
      const top = await heading.evaluate(e => { const r = e.getBoundingClientRect(), root = e.closest('.welcome')!.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, rootTop: root.top, scroll: e.closest('.welcome')!.scrollTop }; });
      expect(top.top, 'heading is not above the Welcome panel').toBeGreaterThanOrEqual(top.rootTop - 0.5);
      expect(top.bottom).toBeLessThanOrEqual(viewport.height);
      expect(top.scroll).toBe(0);
    });
  });
}
