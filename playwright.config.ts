import { defineConfig } from '@playwright/test';

/**
 * Two suites, because they need different targets.
 *
 * `app` is the existing regression suite. Much of it reaches into the app's
 * internals with `await import('/src/…')`, which only the Vite dev server can
 * serve, so it must run against `npm run dev`.
 *
 * `production` is black-box: it drives the built container over HTTP and is the
 * only suite that says anything about the deployed artifact. Point it at the
 * container with PLAYWRIGHT_BASE_URL.
 */
const devURL = 'http://127.0.0.1:4173';
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? (process.env.PLAYWRIGHT_DEV_SERVER ? devURL : 'http://127.0.0.1:5173');

export default defineConfig({
  testDir: './e2e',
  timeout: 120000,
  use: {
    baseURL,
    // Existing regression specs start after onboarding. The Welcome specs use a fresh profile explicitly.
    storageState: { cookies: [], origins: [{ origin: new URL(baseURL).origin, localStorage: [{ name: 'bgb.ui.welcome-dismissed.v1', value: 'true' }] }] },
    viewport: { width: 1440, height: 900 },
    channel: 'chrome',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  workers: 1,
  // CI has no dev server running, so it asks Playwright to start one.
  ...(process.env.PLAYWRIGHT_DEV_SERVER ? { webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort', url: devURL, reuseExistingServer: false } } : {}),
  // Without this, adding projects would rename every stored screenshot to
  // include the project and silently orphan the existing visual baseline.
  snapshotPathTemplate: '{testDir}/{testFileDir}/{testFileName}-snapshots/{arg}{-snapshotSuffix}{ext}',
  projects: [
    { name: 'app', testIgnore: ['**/production/**', '**/retired/**'] },
    { name: 'production', testMatch: '**/production/**' },
  ],
});
