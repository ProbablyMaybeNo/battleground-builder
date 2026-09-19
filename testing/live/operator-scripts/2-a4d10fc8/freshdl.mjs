import { chromium } from 'file:///D:/AI-Workstation/Battleground-builder-live-qa/node_modules/playwright/index.mjs';
import { mkdtempSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const profile = mkdtempSync(join(process.argv[2], 'fresh-profile-'));
const saveDir = mkdtempSync(join(process.argv[2], 'fresh-dl-'));
const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: false });
const page = context.pages()[0] ?? await context.newPage();
await page.goto('http://127.0.0.1:5231/');
const result = { profile };
try {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.evaluate(() => { const url = URL.createObjectURL(new Blob(['{"probe":true}'], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'fresh-probe.json'; document.body.append(a); a.click(); a.remove(); }),
  ]);
  await download.saveAs(join(saveDir, download.suggestedFilename()));
  await page.waitForTimeout(1500);
  result.alive = await page.evaluate(() => true).catch(e => String(e).slice(0, 100));
  result.saved = readdirSync(saveDir);
} catch (e) { result.error = String(e).slice(0, 300); }
await context.close().catch(() => {});
console.log(JSON.stringify(result));
