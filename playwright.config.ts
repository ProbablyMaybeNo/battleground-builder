import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir:'./e2e', timeout:120000, use:{ baseURL:process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:5173', viewport:{width:1440,height:900}, channel:'chrome', headless:true, screenshot:'only-on-failure', trace:'retain-on-failure' }, workers:1 });



