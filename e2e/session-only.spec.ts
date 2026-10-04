import {expect,test} from '@playwright/test';

test('guest workspace storage lasts through reload but not into a new browser tab',async({page,context})=>{
  await page.goto('/');
  await page.evaluate(()=>localStorage.setItem('nexus.session-check','temporary'));
  expect(await page.evaluate(()=>sessionStorage.getItem('nexus.session-check'))).toBe('temporary');
  expect(await page.evaluate(()=>localStorage.getItem('nexus.session-check'))).toBe('temporary');

  await page.reload();
  expect(await page.evaluate(()=>localStorage.getItem('nexus.session-check'))).toBe('temporary');

  const freshTab=await context.newPage();
  await freshTab.goto('/');
  expect(await freshTab.evaluate(()=>localStorage.getItem('nexus.session-check'))).toBeNull();
  await freshTab.close();
});
