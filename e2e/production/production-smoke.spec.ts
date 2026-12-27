import {expect,test} from '@playwright/test';

/**
 * Checks that only make sense against the deployed artifact: the security
 * policy, the cache and compression headers, and the API behind the same
 * origin. Run with PLAYWRIGHT_BASE_URL pointed at the container.
 */

test('the app loads under the production security policy with no console errors',async({page})=>{
 const problems:string[]=[];
 page.on('console',message=>{if(message.type()==='error')problems.push(message.text());});
 page.on('pageerror',error=>problems.push(`pageerror: ${error.message}`));

 await page.goto('/');
 await expect(page.locator('canvas')).toBeVisible();
 await page.waitForTimeout(2500);

 // A CSP that blocks a script, worker or font shows up here first.
 const csp=problems.filter(text=>/content security policy|refused to/i.test(text));
 expect(csp,`content security policy blocked something: ${csp.join(' | ')}`).toHaveLength(0);
 expect(problems,`console errors: ${problems.join(' | ')}`).toHaveLength(0);
});

test('WebGL initialises and the board renders',async({page})=>{
 await page.goto('/');
 await expect(page.locator('canvas')).toBeVisible();
 const renderer=await page.evaluate(()=>{
  const canvas=document.querySelector('canvas');
  const gl=canvas?.getContext('webgl2')??canvas?.getContext('webgl');
  return gl?'ok':'missing';
 });
 expect(renderer).toBe('ok');
 await expect(page.locator('.canvas-error')).toHaveCount(0);
});

test('the bundled font loads under the policy',async({page})=>{
 const failed:string[]=[];
 page.on('requestfailed',request=>{if(/\.woff2?$/.test(request.url()))failed.push(request.url());});
 await page.goto('/');
 await page.waitForTimeout(1500);
 const loaded=await page.evaluate(()=>document.fonts.check('12px "JetBrains Mono"'));
 await page.getByRole('tab',{name:'Simulations'}).click();
 await expect(page.getByRole('heading',{name:'Simulation setup'})).toBeVisible();
 const weights=await page.evaluate(async()=>Promise.all([400,500,600,700].map(async weight=>
   (await document.fonts.load(weight+' 16px Inter')).some(font=>font.status==='loaded'))));
 expect(weights).toEqual([true,true,true,true]);
 expect(failed,`font requests failed: ${failed.join(', ')}`).toHaveLength(0);
 expect(loaded).toBe(true);
});

test('security headers and caching are set as deployed',async({page})=>{
 const response=await page.goto('/');
 const headers=response!.headers();
 expect(headers['content-security-policy']).toContain("default-src 'self'");
 expect(headers['content-security-policy']).toContain("object-src 'none'");
 expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
 expect(headers['x-content-type-options']).toBe('nosniff');
 expect(headers['referrer-policy']).toBe('no-referrer');
 expect(headers['x-frame-options']).toBe('DENY');
 // The HTML entry point must revalidate so a deploy actually reaches people.
 expect(headers['cache-control']).toBe('no-cache');
});

test('hashed assets are served immutable and compressed',async({page})=>{
 await page.goto('/');
 const asset=await page.evaluate(()=>[...document.querySelectorAll('script[src]')].map(s=>(s as HTMLScriptElement).src).find(src=>src.includes('/assets/')));
 expect(asset).toBeTruthy();
 const response=await page.request.get(asset!,{headers:{'Accept-Encoding':'br, gzip'}});
 expect(response.headers()['cache-control']).toContain('immutable');
 expect(['br','gzip']).toContain(response.headers()['content-encoding']);
});

test('the simulation API answers through the same origin',async({page})=>{
 await page.goto('/');
 const version=await page.request.get('/api/version').then(r=>r.json());
 expect(version.buildId).toBeTruthy();
 expect(version.engineHash).toMatch(/^[0-9a-f]{64}$/);

 const wrongMethod=await page.request.get('/api/simulation/check');
 expect(wrongMethod.status()).toBe(405);

 const unknown=await page.request.get('/api/not-a-route');
 expect(unknown.status()).toBe(404);
 expect(unknown.headers()['content-type']).toContain('application/json');
});

test('a deep link returns the app, a missing asset returns 404',async({page})=>{
 const deep=await page.request.get('/some/deep/link');
 expect(deep.status()).toBe(200);
 expect(deep.headers()['content-type']).toContain('text/html');

 const missing=await page.request.get('/assets/does-not-exist.js');
 expect(missing.status()).toBe(404);
 expect(missing.headers()['content-type']).not.toContain('text/html');
});

test('health and readiness report honestly',async({page})=>{
 const health=await page.request.get('/healthz');
 expect(health.status()).toBe(200);
 expect((await health.json()).status).toBe('ok');

 const ready=await page.request.get('/readyz');
 expect(ready.status()).toBe(200);
 const body=await ready.json();
 expect(body.status).toBe('ready');
 expect(body.detail).toContain('python');
});
