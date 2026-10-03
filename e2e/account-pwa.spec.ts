import {test,expect} from '@playwright/test';

test('guest can explore while account controls explain that cloud saves need setup',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Sign in or create an account'})).toBeVisible();
  await expect(page.locator('.save-button')).toContainText('Save board');
  await page.getByRole('button',{name:'Sign in or create an account'}).click();
  await expect(page.getByRole('dialog',{name:'Sign in'})).toBeVisible();
  await expect(page.getByText(/Accounts are not configured yet/)).toBeVisible();
  await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeDisabled();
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
