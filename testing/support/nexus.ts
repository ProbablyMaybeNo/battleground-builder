/**
 * QA support fixture.
 *
 * Owned by the QA agent. Nothing here imports from `e2e/` and nothing in
 * `e2e/` imports from here — the two suites stay independent on purpose.
 *
 * Every mission gets automatic evidence capture (console errors, page errors,
 * failed requests, a screenshot) attached to the Playwright JSON report when
 * it fails, which is what the runner turns into Phase 5 failure evidence.
 */
import { test as base, expect, type Page, type TestInfo, type Locator } from '@playwright/test';
import type { Board } from '../../src/domain/model';

export const DRAFT_KEY = 'nexus.board.draft.v1';
export const SAVE_KEY = 'nexus.board.saved.v1';
export const BATTLE_SETUP_KEY = 'nexus.battle.setup.v1';
export const BATTLE_RUNTIME_KEY = 'nexus.battle.runtime.v1';

export interface Evidence {
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: { url: string; failure: string }[];
  httpErrors: { url: string; status: number }[];
}

export class Nexus {
  constructor(readonly page: Page, readonly evidence: Evidence) {}

  /** The live board, straight from the store's own persistence. */
  draft(): Promise<Board> {
    return this.page.evaluate(k => JSON.parse(localStorage.getItem(k)!), DRAFT_KEY);
  }

  saved(): Promise<Board> {
    return this.page.evaluate(k => JSON.parse(localStorage.getItem(k)!), SAVE_KEY);
  }

  storage<T>(key: string): Promise<T> {
    return this.page.evaluate(k => JSON.parse(localStorage.getItem(k)!), key);
  }

  /**
   * Seed a deterministic board before first paint. Call before `open()`.
   *
   * The guard matters: addInitScript re-runs on every navigation, so seeding
   * unconditionally would overwrite the board on `page.reload()` and
   * manufacture a false persistence failure. Seed only when storage is empty.
   */
  async seedBoard(board: Board) {
    await this.page.addInitScript(
      ([k, value]) => { if (!localStorage.getItem(k as string)) localStorage.setItem(k as string, value as string); },
      [DRAFT_KEY, JSON.stringify(board)] as const,
    );
  }

  /**
   * Several structure fields — Name, Structure color, Position, Footprint —
   * live inside a collapsed "Dimensions & appearance" section. Expand it if
   * the target is not already on screen, then hand back the locator.
   */
  async reveal(locator: Locator) {
    if (!(await locator.isVisible().catch(() => false))) {
      for(const label of ['New board · dimensions','Dimensions & appearance']){const section=this.page.getByText(label,{exact:true});if(await section.isVisible()&&(await section.locator('..').getAttribute('open'))===null)await section.click();if(await locator.isVisible())break;}
    }
    return locator;
  }

  /** The Name field of whatever is currently selected. */
  nameField() {
    return this.reveal(this.page.getByRole('textbox', { name: 'Name', exact: true }));
  }

  /** The colour picker for the selected structure. */
  colorField() {
    return this.reveal(this.page.getByLabel('Structure color', { exact: true }));
  }

  async open() {
    await this.page.goto('/');
    await expect(this.page.locator('canvas')).toBeVisible();
  }

  async setMode(mode: 'Select V' | 'Build B' | 'Place P') {
    await this.page.getByRole('button', { name: mode, exact: true }).click();
  }

  async openPanel(name: string) {
    const toggle = this.page.getByRole('button', { name: `Toggle ${name} panel`, exact: true });
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  }

  async topDown() {
    await this.openPanel('Camera');
    await this.page.getByRole('button', { name: 'Top down', exact: true }).click();
    await this.page.getByRole('button', { name: 'Close Camera', exact: true }).click();
  }

  /**
   * Board inches -> screen pixels.
   *
   * The scene uses an orthographic camera, so the ground plane projects
   * affinely and three known points fully determine the mapping. The ruler
   * labels are those points: x labels sit at world (10,20,30…, depth+0.85),
   * y labels at world (-0.85, 10,20,30…).
   *
   * Requires a board at least 21" wide and 11" deep so that two x labels and
   * one y label exist. Anything smaller throws rather than silently clicking
   * the wrong cell.
   */
  async boardPoint(x: number, y: number): Promise<{ x: number; y: number }> {
    const board = await this.draft();
    const xLabels = Math.floor((board.width - 1) / 10);
    const yLabels = Math.floor((board.depth - 1) / 10);
    if (xLabels < 2 || yLabels < 1) {
      throw new Error(
        `boardPoint needs a board of at least 21 x 11 inches to locate ruler labels; got ${board.width} x ${board.depth}.`,
      );
    }
    return this.page.locator('.ruler-label').evaluateAll(
      (nodes, { xLabels, depth, x, y }) => {
        if (nodes.length < xLabels + 1) throw new Error(`Expected ruler labels, found ${nodes.length}.`);
        const at = (i: number) => {
          const r = nodes[i].getBoundingClientRect();
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
        };
        const a = at(0), b = at(1), c = at(xLabels);
        const v = (y - depth - 0.85) / (10 - depth - 0.85);
        const u = (x - 10 + 10.85 * v) / 10;
        return { x: a.x + u * (b.x - a.x) + v * (c.x - a.x), y: a.y + u * (b.y - a.y) + v * (c.y - a.y) };
      },
      { xLabels, depth: board.depth, x, y },
    );
  }

  async clickBoard(x: number, y: number) {
    const p = await this.boardPoint(x, y);
    await this.page.mouse.click(p.x, p.y);
  }

  /** Drag between two board coordinates. Right button draws; left selects/moves. */
  async dragBoard(from: [number, number], to: [number, number], button: 'left' | 'right' | 'middle' = 'right') {
    const a = await this.boardPoint(...from);
    const b = await this.boardPoint(...to);
    await this.page.mouse.move(a.x, a.y);
    await this.page.mouse.down({ button });
    await this.page.mouse.move(b.x, b.y, { steps: 12 });
    await this.page.mouse.up({ button });
  }

  /** Numeric field in a panel, opening the collapsed dimensions section if needed. */
  async setNumber(label: string, value: string) {
    const field = await this.reveal(this.page.getByRole('spinbutton', { name: label, exact: true }));
    await field.fill(value);
    await field.press('Tab');
  }

  /** Assert no uncaught page errors so far. Console noise is reported separately. */
  expectNoPageErrors() {
    expect(this.evidence.pageErrors, 'uncaught page errors').toEqual([]);
  }

  // ---------------------------------------------------------------- rendering
  //
  // Asserting on persisted data proves the app recorded the right thing. It
  // does NOT prove anything was drawn. A structure stored correctly at 6x8"
  // but rendered nowhere passes every data assertion. These helpers close that
  // gap by reading the pixels actually painted at a known board coordinate.

  /**
   * Mean colour of a small patch of the rendered canvas centred on a board
   * coordinate. The screenshot is a normal PNG, decoded by the browser itself,
   * so this needs no image library and no `preserveDrawingBuffer`.
   */
  async samplePatch(boardX: number, boardY: number, size = 12): Promise<{ r: number; g: number; b: number }> {
    const centre = await this.boardPoint(boardX, boardY);
    const view = this.page.viewportSize() ?? { width: 1440, height: 900 };
    const half = size / 2;
    const clip = {
      x: Math.max(0, Math.min(view.width - size, Math.round(centre.x - half))),
      y: Math.max(0, Math.min(view.height - size, Math.round(centre.y - half))),
      width: size,
      height: size,
    };
    const png = await this.page.screenshot({ clip, scale: 'css' });
    return this.page.evaluate(async (data: string) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const { data: px } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let r = 0, g = 0, b = 0;
      const n = px.length / 4;
      for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
      return { r: r / n, g: g / n, b: b / n };
    }, png.toString('base64'));
  }

  /** Perceptual-ish distance between two sampled patches. */
  static patchDelta(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) {
    return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
  }

  /**
   * Assert that what is painted at a board coordinate changed materially
   * between two samples — i.e. something was actually drawn there.
   *
   * The threshold is deliberately generous: this asks "did the render change
   * here", not "does it match a reference image". That keeps it immune to the
   * GPU bloom variance that makes whole-canvas pixel diffing flaky.
   */
  static expectRenderChanged(
    before: { r: number; g: number; b: number },
    after: { r: number; g: number; b: number },
    message: string,
    threshold = 12,
  ) {
    expect(Nexus.patchDelta(before, after), `${message} (rgb ${JSON.stringify(before)} -> ${JSON.stringify(after)})`)
      .toBeGreaterThan(threshold);
  }

  static expectRenderUnchanged(
    before: { r: number; g: number; b: number },
    after: { r: number; g: number; b: number },
    message: string,
    threshold = 12,
  ) {
    expect(Nexus.patchDelta(before, after), `${message} (rgb ${JSON.stringify(before)} -> ${JSON.stringify(after)})`)
      .toBeLessThanOrEqual(threshold);
  }

  /**
   * Geometry of an element relative to the viewport and to the fixed chrome
   * that overlays the workspace. Catches content rendered off-screen or
   * underneath the rail — which no data assertion can see, because the DOM
   * text is perfectly correct.
   */
  async visibility(selector: string) {
    return this.page.evaluate((sel: string) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const rail = document.querySelector('.rail')?.getBoundingClientRect();
      const railRight = rail ? rail.right : 0;
      return {
        text: (el.textContent || '').trim(),
        left: Math.round(r.left), right: Math.round(r.right),
        top: Math.round(r.top), bottom: Math.round(r.bottom),
        width: Math.round(r.width), height: Math.round(r.height),
        offScreenLeftPx: r.left < 0 ? Math.round(-r.left) : 0,
        offScreenRightPx: r.right > window.innerWidth ? Math.round(r.right - window.innerWidth) : 0,
        offScreenTopPx: r.top < 0 ? Math.round(-r.top) : 0,
        offScreenBottomPx: r.bottom > window.innerHeight ? Math.round(r.bottom - window.innerHeight) : 0,
        // True 2D intersection. Measuring horizontal overlap alone would
        // report the full-width status bar as obscured by a rail that sits
        // entirely above it.
        underRailPx: (() => {
          if (!rail) return 0;
          const vertical = Math.min(rail.bottom, r.bottom) - Math.max(rail.top, r.top);
          if (vertical <= 0) return 0;
          return Math.max(0, Math.round(Math.min(railRight, r.right) - Math.max(rail.left, r.left)));
        })(),
        viewport: { width: window.innerWidth, height: window.innerHeight },
      };
    }, selector);
  }

  /** Assert an element is wholly inside the viewport and not hidden by the rail. */
  async expectFullyVisible(selector: string, label = selector) {
    const v = await this.visibility(selector);
    expect(v, `${label} exists in the DOM`).not.toBeNull();
    expect(v!.offScreenLeftPx, `${label} is cut off the left edge of the viewport`).toBe(0);
    expect(v!.offScreenRightPx, `${label} is cut off the right edge of the viewport`).toBe(0);
    expect(v!.offScreenTopPx, `${label} is cut off the top of the viewport`).toBe(0);
    expect(v!.offScreenBottomPx, `${label} is cut off the bottom of the viewport`).toBe(0);
    expect(v!.underRailPx, `${label} is obscured by the navigation rail`).toBe(0);
    return v!;
  }
}

export const test = base.extend<{ nexus: Nexus }>({
  nexus: async ({ page }, use, testInfo: TestInfo) => {
    const evidence: Evidence = { consoleErrors: [], pageErrors: [], failedRequests: [], httpErrors: [] };
    page.on('console', m => { if (m.type() === 'error') evidence.consoleErrors.push(m.text()); });
    page.on('pageerror', e => evidence.pageErrors.push(e.message));
    page.on('requestfailed', r => evidence.failedRequests.push({ url: r.url(), failure: r.failure()?.errorText ?? 'unknown' }));
    page.on('response', r => { if (r.status() >= 400) evidence.httpErrors.push({ url: r.url(), status: r.status() }); });

    const nexus = new Nexus(page, evidence);
    await use(nexus);

    // A screenshot is attached for every mission, not only failures, so each
    // run leaves a human-reviewable visual record. Advisory, never scored.
    try {
      await testInfo.attach('qa-final-view.png', { body: await page.screenshot({ scale: 'css' }), contentType: 'image/png' });
    } catch {
      // A closed or crashed page cannot be screenshotted.
    }

    if (testInfo.status !== testInfo.expectedStatus) {
      await testInfo.attach('qa-evidence.json', {
        body: JSON.stringify(evidence, null, 2),
        contentType: 'application/json',
      });
      try {
        await testInfo.attach('qa-failure.png', { body: await page.screenshot({ fullPage: false }), contentType: 'image/png' });
      } catch {
        // A closed or crashed page cannot be screenshotted; the rest of the evidence still stands.
      }
      try {
        await testInfo.attach('qa-board-state.json', {
          body: JSON.stringify(await nexus.draft(), null, 2),
          contentType: 'application/json',
        });
      } catch {
        // No board in storage (or storage blocked) — not itself a failure signal.
      }
    }
  },
});

export { expect };
