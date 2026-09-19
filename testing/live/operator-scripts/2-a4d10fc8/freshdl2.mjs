import { chromium } from 'file:///D:/AI-Workstation/Battleground-builder-live-qa/node_modules/playwright/index.mjs';
import { mkdtempSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const profile = process.argv[2], saveDir = mkdtempSync(join(process.argv[3], 'fresh-dl2-'));
const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: false });
const page = context.pages()[0] ?? await context.newPage();
await page.goto('http://127.0.0.1:5231/');
const result = { relaunch: profile };
let closed = false; context.on('close', () => { closed = true; });
try {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.evaluate(() => { const url = URL.createObjectURL(new Blob(['{"probe":2}'], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'fresh-probe-2.json'; document.body.append(a); a.click(); a.remove(); }),
  ]);
  await download.saveAs(join(saveDir, download.suggestedFilename()));
  await page.waitForTimeout(2000);
  result.alive = await page.evaluate(() => true).catch(e => String(e).slice(0, 100));
  result.saved = readdirSync(saveDir);
} catch (e) { result.error = String(e).slice(0, 300); }
result.contextClosed = closed;
result.crashDumps = existsSync(join(profile, 'Crashpad', 'reports')) ? readdirSync(join(profile, 'Crashpad', 'reports')) : [];
await context.close().catch(() => {});
console.log(JSON.stringify(result));
