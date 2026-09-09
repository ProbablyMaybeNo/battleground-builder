/**
 * QA-owned Playwright config. The application's own `playwright.config.ts` is
 * deliberately left untouched so the inherited `e2e/` suite keeps running
 * exactly as its authors configured it.
 *
 * The runner (`testing/scripts/run.mjs`) manages the dev server and reads the
 * JSON report; it does not rely on a custom reporter module.
 */
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './missions',
  outputDir: '../test-results/qa',
  timeout: 120_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  retries: 0, // QA reports what happened; a retry would hide flake instead of recording it.
  reporter: [
    ['list'],
    ['json', { outputFile: process.env.QA_JSON_REPORT ?? 'reports/.last-playwright.json' }],
  ],
  use: {
    baseURL: process.env.QA_BASE_URL ?? 'http://127.0.0.1:5173',
    viewport: { width: 1440, height: 900 },
    channel: 'chrome',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
  },
});
