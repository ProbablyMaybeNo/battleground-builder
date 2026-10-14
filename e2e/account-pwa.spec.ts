import {test,expect} from '@playwright/test';

test('guest can explore while account controls explain that cloud saves need setup',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Sign in or create an account'})).toBeVisible();
  await expect(page.locator('.save-button')).toContainText('Save board');
  await page.getByRole('button',{name:'Sign in or create an account'}).click();
  await expect(page.getByRole('dialog',{name:'Sign in'})).toBeVisible();
  if(process.env.VITE_SUPABASE_URL){
    await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeEnabled();
  }else{
    await expect(page.getByText(/Online account access is not available yet/)).toBeVisible();
    await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeDisabled();
    await expect(page.getByText(/Google sign-in is not set up yet/)).toBeVisible();
  }
});

test('guest downloads are stopped and explain the subscription save gate',async({page})=>{
  test.skip(!process.env.VITE_SUPABASE_URL,'The save gate is active when online accounts are configured.');
  await page.goto('/');
  const download=page.waitForEvent('download',{timeout:1200}).then(()=>true,()=>false);
  await page.evaluate(()=>{const link=document.createElement('a');link.href='data:application/json,%7B%7D';link.download='temporary-export.json';document.body.append(link);link.click();link.remove();});
  expect(await download).toBe(false);
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('heading',{name:'Support Battleground Builder and keep your work'})).toBeVisible();
  await expect(page.getByText(/Subscribe to save your work online and support Battleground Builder/)).toBeVisible();
  await expect(page.getByRole('button',{name:/Create an account to subscribe/})).toBeEnabled();
});

test('an item save attempt opens a subscription warning with a save CTA',async({page})=>{
  test.skip(!process.env.VITE_SUPABASE_URL,'The save gate is active when online accounts are configured.');
  await page.goto('/');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('bgb:open-account',{detail:'An active subscription is required to save or restore persistent work.'})));
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('heading',{name:'Support Battleground Builder and keep your work'})).toBeVisible();
  await expect(page.getByText(/Free work is temporary; it will not be available in a new session/i)).toBeVisible();
  await expect(page.getByRole('button',{name:/Create an account to subscribe/})).toBeEnabled();
});

test('board and complete-workspace save attempts show the subscription offer to a free user',async({page})=>{
  test.skip(!process.env.VITE_SUPABASE_URL,'The save gate is active when online accounts are configured.');
  await page.goto('/');
  await page.getByRole('button',{name:'Save board',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Support Battleground Builder and keep your work'})).toBeVisible();
  await page.getByRole('button',{name:'Close account'}).click();
  await page.getByRole('button',{name:'Toggle Data panel'}).click();
  await page.getByRole('button',{name:'Save Everything to account'}).click();
  await expect(page.getByRole('heading',{name:'Support Battleground Builder and keep your work'})).toBeVisible();
});

test('PWA manifest declares the installable app shell and required icon sizes',async({request})=>{
  const response=await request.get('/site.webmanifest');
  expect(response.ok()).toBeTruthy();
  const manifest=await response.json();
  expect(manifest.name).toBe('Battleground Builder');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons).toContainEqual(expect.objectContaining({src:'/icons/app.svg',sizes:'192x192 512x512'}));
  const icon=await request.get('/icons/app.svg');
  expect(icon.ok()).toBeTruthy();
  const worker=await request.get('/sw.js');
  expect(worker.ok()).toBeTruthy();
  expect(await worker.text()).toContain("url.pathname.startsWith('/api/')");
});

test('account deletion API fails closed when server-only credentials are absent',async({request})=>{
  const response=await request.post('/api/account/delete',{headers:{authorization:`Bearer ${'t'.repeat(24)}`}});
  expect(response.status()).toBe(503);
  expect(await response.json()).toEqual({error:'Account deletion is not configured. Contact support.'});
});
