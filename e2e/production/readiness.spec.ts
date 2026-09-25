import {expect,test} from '@playwright/test';

/**
 * End-to-end cover for the readiness bypass, against the real container.
 *
 * The defect: concurrent `/readyz` requests each started a Python process, so
 * the endpoint could exceed SIMULATION_CONCURRENCY — eight interpreters were
 * observed with the limit set to one, while simulations were switched off.
 *
 * `peakActive` in the response counts slots taken from the simulation gate, so
 * it is the honest measure of whether probes obeyed the limit.
 */

test('concurrent readiness probes stay within the simulation concurrency limit',async({request})=>{
 const start=await request.get('/readyz').then(r=>r.json());
 const configured=Number(process.env.EXPECTED_CONCURRENCY ?? '2');

 const responses=await Promise.all(Array.from({length:24},()=>request.get('/readyz')));
 expect(responses.every(r=>r.ok())).toBe(true);

 const end=await request.get('/readyz').then(r=>r.json());
 expect(end.status).toBe('ready');
 expect(end.peakActive,`24 concurrent probes drove peak gate usage to ${end.peakActive}, limit is ${configured}`).toBeLessThanOrEqual(configured);
 expect(end.peakActive).toBeGreaterThanOrEqual(start.peakActive);
});

test('readiness does not queue work up behind itself',async({request})=>{
 await Promise.all(Array.from({length:16},()=>request.get('/readyz')));
 const state=await request.get('/readyz').then(r=>r.json());
 expect(state.queued).toBe(0);
 expect(state.active).toBe(0);
});

test('readiness reports whether it actually probed',async({request})=>{
 const body=await request.get('/readyz').then(r=>r.json());
 expect(typeof body.probed).toBe('boolean');
 expect(body.detail).toBeTruthy();
});

test('the served page and the API report the same release',async({page,request})=>{
 await page.goto('/');
 const version=await request.get('/api/version').then(r=>r.json());

 // The identifier the running tab carries, baked in at build time.
 await page.getByRole('button',{name:'Toggle Data panel',exact:true}).click();
 const shown=await page.locator('.side-panel dd code').first().innerText();

 expect(shown,'a stale-tab prompt would fire forever if these disagreed').toBe(version.buildId);
 expect(version.commit).not.toBe('unknown');
 expect(version.buildId).toContain(version.commit.slice(0,12));
});

test('the build carries a real commit, not a placeholder',async({request})=>{
 const version=await request.get('/api/version').then(r=>r.json());
 expect(version.commit,'a build without a commit cannot be identified in support').toMatch(/^[0-9a-f]{7,40}$/);
 expect(version.engineHash).toMatch(/^[0-9a-f]{64}$/);
 expect(version.builtAt).toBeTruthy();
});
