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
import { test as base, expect, type Page, type TestInfo } from '@playwright/test';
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
   * The Name field of whatever is selected. For structures it lives inside the
   * collapsed "Dimensions & appearance" section, so expand that first.
   */
  async nameField() {
    const field = this.page.getByRole('textbox', { name: 'Name', exact: true });
    if (!(await field.isVisible().catch(() => false))) {
      const section = this.page.getByText('Dimensions & appearance', { exact: true });
      if (await section.isVisible().catch(() => false)) await section.click();
    }
    return field;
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
    const field = this.page.getByRole('spinbutton', { name: label, exact: true });
    if (!(await field.isVisible())) {
      const section = this.page.getByText('Dimensions & appearance', { exact: true });
      if (await section.isVisible()) await section.click();
    }
    await field.fill(value);
    await field.press('Tab');
  }

  /** Assert no uncaught page errors so far. Console noise is reported separately. */
  expectNoPageErrors() {
    expect(this.evidence.pageErrors, 'uncaught page errors').toEqual([]);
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
