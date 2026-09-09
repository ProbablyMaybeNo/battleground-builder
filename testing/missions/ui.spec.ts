import { test, expect } from '../support/nexus';
import { emptyBoard } from '../../src/domain/model';

/**
 * Workspace chrome missions.
 *
 * These test what the user can actually read on screen. The DOM text can be
 * perfectly correct while the element is painted off the edge of the viewport
 * or underneath fixed chrome — a class of defect no data assertion can reach.
 */

const DESKTOP_WIDTHS = [
  { width: 1440, height: 900, label: '1440x900' },
  { width: 1024, height: 800, label: '1024x800' },
];

test('[UI-001] Workspace mode indicator and hint are fully readable at desktop widths', async ({ nexus, page }) => {
  await nexus.seedBoard(emptyBoard(36, 36));
  await nexus.open();

  for (const size of DESKTOP_WIDTHS) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await expect(page.locator('.mode-strip')).toBeVisible();

    // The badge tells the user which mode they are in; the hint tells them
    // what the mouse will do. Both are load-bearing for "do not make the user
    // guess what clicking or dragging will do".
    await nexus.expectFullyVisible('.mode-badge', `mode badge at ${size.label}`);
    await nexus.expectFullyVisible('.mode-hint', `mode hint at ${size.label}`);
    await nexus.expectFullyVisible('.mode-strip', `mode strip at ${size.label}`);
  }

  nexus.expectNoPageErrors();
});

test('[UI-002] Board readouts, status bar and quick tools stay on screen at desktop widths', async ({ nexus, page }) => {
  await nexus.seedBoard(emptyBoard(36, 36));
  await nexus.open();

  for (const size of DESKTOP_WIDTHS) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await expect(page.locator('canvas')).toBeVisible();

    await nexus.expectFullyVisible('.terminal-readouts', `board readouts at ${size.label}`);
    await nexus.expectFullyVisible('.canvas-quick-tools', `canvas quick tools at ${size.label}`);
    await nexus.expectFullyVisible('.statusbar', `status bar at ${size.label}`);
    await nexus.expectFullyVisible('.topbar', `top toolbar at ${size.label}`);

    // The page itself must never scroll horizontally on a desktop viewport.
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `the page does not scroll horizontally at ${size.label}`).toBeLessThanOrEqual(1);
  }

  nexus.expectNoPageErrors();
});
